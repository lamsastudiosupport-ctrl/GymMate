import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_LANGUAGES: Record<string, string> = {
  en: 'English',
  ar: 'Arabic',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
};
const MAX_BASE64_CHARS = 8_000_000; // ~6MB binary image
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 25;

const ipHits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (ipHits.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX) {
    ipHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return false;
}

const MACHINE_SCAN_SCHEMA = {
  type: 'object',
  properties: {
    isGymMachine: {
      type: 'boolean',
      description: 'True if the photo clearly depicts gym fitness equipment or a workout machine.',
    },
    machineName: {
      type: 'string',
      description: 'Concise, common name of the gym machine in the requested language.',
    },
    confidence: {
      type: 'string',
      description: 'Confidence level: High, Medium, or Low.',
    },
    matchedExerciseId: {
      type: 'string',
      description:
        'Exact exercise id from the provided catalog that best matches this machine, or empty string if none matches.',
    },
    primaryMuscle: {
      type: 'string',
      description: 'One of: Chest, Back, Shoulders, Biceps, Triceps, Legs, Abs, Full Body.',
    },
    secondaryMuscles: {
      type: 'array',
      items: { type: 'string' },
      description: 'Up to 4 secondary muscles engaged, in the requested language.',
    },
    difficulty: {
      type: 'string',
      description: 'One of: Beginner, Intermediate, Advanced.',
    },
    setupSteps: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 4 concise machine setup steps (seat, pins, pads, grip) in the requested language.',
    },
    howToUse: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 5 clear step-by-step execution instructions in the requested language.',
    },
    safetyTips: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 4 concise safety and common-mistake cues in the requested language.',
    },
    videoSearchQuery: {
      type: 'string',
      description: 'Short English YouTube search query to find a proper form tutorial for this exact machine.',
    },
  },
  required: [
    'isGymMachine',
    'machineName',
    'confidence',
    'matchedExerciseId',
    'primaryMuscle',
    'secondaryMuscles',
    'difficulty',
    'setupSteps',
    'howToUse',
    'safetyTips',
    'videoSearchQuery',
  ],
};

function cleanStringArray(val: unknown, maxItems = 6, maxLen = 220): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .slice(0, maxItems)
    .map((item) => item.trim().slice(0, maxLen));
}

function cleanString(val: unknown, maxLen = 120): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

function extractBase64Payload(raw: string): { data: string; detectedMime?: string } {
  const trimmed = raw.trim();
  const dataUrlMatch = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/s.exec(trimmed);
  if (dataUrlMatch) {
    return { detectedMime: dataUrlMatch[1], data: dataUrlMatch[2].replace(/\s+/g, '') };
  }
  return { data: trimmed.replace(/\s+/g, '') };
}

function extractUpstreamStatus(err: unknown): number {
  if (err && typeof err === 'object') {
    const rec = err as Record<string, unknown>;
    if (typeof rec.status === 'number' && rec.status >= 400 && rec.status < 600) {
      return rec.status;
    }
  }
  return 502;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/scan-machine', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        error: 'Too many scan requests. Please wait a few minutes and try again.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'Machine scanner is not configured on the server yet (missing GEMINI_API_KEY).',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request body.' });
      return;
    }

    const rawImage = typeof body.imageBase64 === 'string' ? body.imageBase64 : '';
    const requestedMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
    const rawLang = typeof body.language === 'string' ? body.language.trim().toLowerCase() : 'en';
    const langCode = rawLang in ALLOWED_LANGUAGES ? rawLang : 'en';
    const languageName = ALLOWED_LANGUAGES[langCode];

    if (!rawImage) {
      res.status(400).json({ error: 'No image data provided.' });
      return;
    }

    const { data: base64Data, detectedMime } = extractBase64Payload(rawImage);
    const mimeType = detectedMime || requestedMime || 'image/jpeg';

    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      res.status(400).json({ error: 'Unsupported image type. Please use JPEG, PNG, or WebP.' });
      return;
    }

    if (base64Data.length < 100 || base64Data.length > MAX_BASE64_CHARS) {
      res.status(400).json({ error: 'Image size is invalid or exceeds the 6 MB limit.' });
      return;
    }

    if (!/^[A-Za-z0-9+/=]+$/.test(base64Data)) {
      res.status(400).json({ error: 'Image encoding is invalid.' });
      return;
    }

    const knownExercisesRaw = Array.isArray(body.knownExercises) ? body.knownExercises : [];
    const safeCatalog = knownExercisesRaw
      .slice(0, 120)
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        id: cleanString(item.id, 64),
        name: cleanString(item.name, 80),
        muscleGroup: cleanString(item.muscleGroup, 24),
      }))
      .filter((item) => item.id && item.name);

    const allowedIds = new Set(safeCatalog.map((c) => c.id));
    const catalogLines = safeCatalog
      .map((c) => `- ${c.id}: ${c.name} (${c.muscleGroup})`)
      .join('\n');

    const promptText = [
      `Analyze this photo of a gym machine or fitness equipment.`,
      `Respond in ${languageName} for all descriptive fields (machineName, secondaryMuscles, setupSteps, howToUse, safetyTips).`,
      `Keep primaryMuscle as one of the exact English values: Chest, Back, Shoulders, Biceps, Triceps, Legs, Abs, Full Body.`,
      `Keep difficulty as one of the exact English values: Beginner, Intermediate, Advanced.`,
      `Keep confidence as one of: High, Medium, Low.`,
      `Keep videoSearchQuery as a concise English YouTube search query for a proper form tutorial.`,
      catalogLines
        ? `If this machine matches an exercise in the GymMate catalog below, set matchedExerciseId to its exact id; otherwise set matchedExerciseId to "".\nCatalog:\n${catalogLines}`
        : `Set matchedExerciseId to "".`,
      `If the photo does NOT show a gym machine or exercise equipment, set isGymMachine to false and leave matchedExerciseId empty with a brief helpful explanation in machineName.`,
    ].join('\n\n');

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are an expert certified personal trainer and gym equipment specialist. Identify gym machines accurately from photos and provide concise, safe setup and execution instructions.',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: base64Data,
          },
          {
            type: 'text',
            text: promptText,
          },
        ],
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: MACHINE_SCAN_SCHEMA,
        },
        store: false,
      });

      const rawText = typeof interaction.output_text === 'string' ? interaction.output_text.trim() : '';
      if (!rawText) {
        res.status(502).json({ error: 'The scanner returned an empty response. Please try another photo.' });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        res.status(502).json({ error: 'Could not parse the machine analysis response. Please try again.' });
        return;
      }

      const rawMatchId = cleanString(parsed.matchedExerciseId, 64);
      const validMatchId = allowedIds.has(rawMatchId) ? rawMatchId : '';
      const rawMuscle = cleanString(parsed.primaryMuscle, 24);
      const allowedMuscles = new Set([
        'Chest',
        'Back',
        'Shoulders',
        'Biceps',
        'Triceps',
        'Legs',
        'Abs',
        'Full Body',
      ]);
      const rawDiff = cleanString(parsed.difficulty, 20);
      const allowedDiffs = new Set(['Beginner', 'Intermediate', 'Advanced']);
      const rawConf = cleanString(parsed.confidence, 16);
      const allowedConfs = new Set(['High', 'Medium', 'Low']);

      const result = {
        isGymMachine: Boolean(parsed.isGymMachine),
        machineName: cleanString(parsed.machineName, 120) || 'Unknown Equipment',
        confidence: allowedConfs.has(rawConf) ? rawConf : 'Medium',
        matchedExerciseId: validMatchId,
        primaryMuscle: allowedMuscles.has(rawMuscle) ? rawMuscle : 'Full Body',
        secondaryMuscles: cleanStringArray(parsed.secondaryMuscles, 5, 60),
        difficulty: allowedDiffs.has(rawDiff) ? rawDiff : 'Intermediate',
        setupSteps: cleanStringArray(parsed.setupSteps, 5, 220),
        howToUse: cleanStringArray(parsed.howToUse, 6, 240),
        safetyTips: cleanStringArray(parsed.safetyTips, 5, 220),
        videoSearchQuery:
          cleanString(parsed.videoSearchQuery, 120) ||
          `${cleanString(parsed.machineName, 80)} gym machine how to use tutorial`,
      };

      res.json(result);
    } catch (err) {
      const status = extractUpstreamStatus(err);
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to analyze the machine photo. Please try again.';
      console.error('[/api/scan-machine] error:', status, message);
      res.status(status).json({
        error:
          status === 429
            ? 'Scanner is temporarily busy. Please wait a moment and try again.'
            : 'Could not analyze this photo right now. Please try again with a clearer image.',
      });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GymMate server running on http://0.0.0.0:${PORT} (${IS_PROD ? 'prod' : 'dev'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
