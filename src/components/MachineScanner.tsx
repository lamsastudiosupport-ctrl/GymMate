import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Dumbbell,
  Loader2,
  Plus,
  RotateCcw,
  ScanLine,
  ShieldAlert,
  Upload,
  Video,
  Wrench,
  X,
} from 'lucide-react';
import { getExercisePhotoUrl } from '../data/exercises';
import { useI18n } from '../lib/i18n';
import type { ExerciseDefinition, MuscleGroup } from '../types/gymmate';
import { ExercisePhoto } from './BrandMark';
import type { VideoModalItem } from './ExerciseVideoModal';

interface ScanResult {
  isGymMachine: boolean;
  machineName: string;
  confidence: 'High' | 'Medium' | 'Low';
  matchedExerciseId: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  setupSteps: string[];
  howToUse: string[];
  safetyTips: string[];
  videoSearchQuery: string;
}

interface MachineScannerProps {
  allExercises: ExerciseDefinition[];
  isOnline: boolean;
  onOpenVideoModal: (payload: { title?: string; items: VideoModalItem[]; initialIndex?: number }) => void;
  onAddExerciseToWorkout: (exercise: {
    exerciseId: string;
    exerciseName: string;
    muscleGroup: MuscleGroup;
  }) => void;
  onViewExerciseDetails: (ex: ExerciseDefinition) => void;
}

const MAX_DIMENSION = 1280;
const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

async function compressDataUrl(
  dataUrl: string
): Promise<{ base64: string; mimeType: 'image/jpeg'; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        const scale = MAX_DIMENSION / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not process image.'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const previewUrl = canvas.toDataURL('image/jpeg', 0.82);
      const base64 = previewUrl.split(',')[1] || '';
      resolve({ base64, mimeType: 'image/jpeg', previewUrl });
    };
    img.onerror = () => reject(new Error('Could not read the selected image.'));
    img.src = dataUrl;
  });
}

export function MachineScanner({
  allExercises,
  isOnline,
  onOpenVideoModal,
  onAddExerciseToWorkout,
  onViewExerciseDetails,
}: MachineScannerProps) {
  const { t, tm, td, tx, lang } = useI18n();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [scanError, setScanError] = useState('');
  const [result, setResult] = useState<ScanResult | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const startCamera = async () => {
    setCameraError('');
    setScanError('');
    setResult(null);
    setPreviewUrl('');

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(t('cameraUnavailable'));
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {
            // Autoplay fallback handled by muted playsInline
          });
        }
      });
    } catch {
      setCameraError(t('cameraDenied'));
      stopCamera();
    }
  };

  const analyzeImage = async (rawDataUrl: string) => {
    if (!isOnline) {
      setScanError(t('scannerOfflineError'));
      return;
    }

    setAnalyzing(true);
    setScanError('');
    setResult(null);

    try {
      const compressed = await compressDataUrl(rawDataUrl);
      setPreviewUrl(compressed.previewUrl);

      const knownExercises = allExercises.slice(0, 120).map((ex) => ({
        id: ex.id,
        name: ex.name,
        muscleGroup: ex.muscleGroup,
      }));

      const response = await fetch('/api/scan-machine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: compressed.base64,
          mimeType: compressed.mimeType,
          language: lang,
          knownExercises,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as Partial<ScanResult> & { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || t('scanFailedError'));
      }

      setResult({
        isGymMachine: Boolean(payload.isGymMachine),
        machineName: payload.machineName || 'Gym Machine',
        confidence:
          payload.confidence === 'High' || payload.confidence === 'Low' ? payload.confidence : 'Medium',
        matchedExerciseId: payload.matchedExerciseId || '',
        primaryMuscle: payload.primaryMuscle || 'Full Body',
        secondaryMuscles: Array.isArray(payload.secondaryMuscles) ? payload.secondaryMuscles : [],
        difficulty:
          payload.difficulty === 'Beginner' || payload.difficulty === 'Advanced'
            ? payload.difficulty
            : 'Intermediate',
        setupSteps: Array.isArray(payload.setupSteps) ? payload.setupSteps : [],
        howToUse: Array.isArray(payload.howToUse) ? payload.howToUse : [],
        safetyTips: Array.isArray(payload.safetyTips) ? payload.safetyTips : [],
        videoSearchQuery:
          payload.videoSearchQuery || `${payload.machineName || 'gym machine'} how to use tutorial`,
      });
    } catch (err) {
      setScanError(err instanceof Error ? err.message : t('scanFailedError'));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    stopCamera();
    void analyzeImage(dataUrl);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ACCEPTED_TYPES.has(file.type)) {
      setScanError(t('invalidImageType'));
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setScanError(t('imageTooLarge'));
      return;
    }

    stopCamera();
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void analyzeImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleReset = () => {
    stopCamera();
    setPreviewUrl('');
    setResult(null);
    setScanError('');
    setCameraError('');
  };

  const matchedExercise = result?.matchedExerciseId
    ? allExercises.find((e) => e.id === result.matchedExerciseId)
    : undefined;

  const openTutorialVideo = () => {
    if (!result) return;
    if (matchedExercise) {
      onOpenVideoModal({
        title: t('videoTutorial'),
        items: [
          {
            exerciseId: matchedExercise.id,
            exerciseName: matchedExercise.name,
            muscleGroup: matchedExercise.muscleGroup,
          },
        ],
      });
      return;
    }

    onOpenVideoModal({
      title: result.machineName,
      items: [
        {
          exerciseId: `scanned_${Date.now()}`,
          exerciseName: result.machineName,
          muscleGroup: result.primaryMuscle,
          videoSearchQuery: result.videoSearchQuery,
          customPhotoUrl: previewUrl || undefined,
          instructions: [...result.setupSteps, ...result.howToUse],
          tips: result.safetyTips[0] || '',
        },
      ],
    });
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white flex items-center gap-2.5">
            <ScanLine className="w-6 h-6 text-[#8CE62E]" />
            {t('scanMachineTitle')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t('scanMachineSubtitle')}</p>
        </div>

        {(previewUrl || result || cameraActive) && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl liquid-glass-subtle hover:bg-white/60 dark:hover:bg-white/12 transition-colors text-xs font-semibold text-slate-800 dark:text-white self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t('scanAnother')}
          </button>
        )}
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Capture / Upload Stage */}
      {!cameraActive && !previewUrl && !analyzing && (
        <section className="rounded-3xl liquid-glass border-dashed border-[#8CE62E]/50 p-8 sm:p-12 text-center space-y-6">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-[#8CE62E]/12 border border-[#8CE62E]/35 flex items-center justify-center text-[#8CE62E]">
            <Camera className="w-9 h-9" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
              {t('pointCameraPrompt')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {t('pointCameraHint')}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void startCamera()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl liquid-cta text-[#060A08] text-sm font-bold shadow-lg shadow-[#8CE62E]/20 transition-colors"
            >
              <Camera className="w-4 h-4" />
              {t('openCamera')}
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl liquid-glass-subtle hover:bg-white/60 dark:hover:bg-white/12 transition-colors text-slate-900 dark:text-white text-sm font-bold transition-colors"
            >
              <Upload className="w-4 h-4 text-[#8CE62E]" />
              {t('uploadPhoto')}
            </button>
          </div>
          {!isOnline && (
            <p className="text-xs text-amber-300 bg-amber-950/40 border border-amber-700/60 rounded-xl px-4 py-2.5 max-w-md mx-auto">
              {t('scannerOfflineError')}
            </p>
          )}
        </section>
      )}

      {/* Live Camera Viewfinder */}
      {cameraActive && (
        <section className="rounded-3xl bg-black border border-[#8CE62E]/40 overflow-hidden relative">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full max-h-[62vh] object-cover bg-black"
          />
          <div className="pointer-events-none absolute inset-6 sm:inset-10 border-2 border-[#8CE62E]/60 rounded-2xl">
            <span className="absolute -top-3 start-4 px-2.5 py-0.5 rounded-md bg-black/80 text-[10px] font-bold text-[#8CE62E] tracking-wide uppercase">
              {t('frameMachineLabel')}
            </span>
          </div>
          <div className="p-4 bg-[#060A08]/95 border-t border-white/12 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl liquid-glass-subtle text-slate-200 hover:text-white hover:bg-white/12 text-xs font-semibold"
            >
              <X className="w-4 h-4" />
              {t('cancel')}
            </button>
            <button
              type="button"
              onClick={handleCaptureFrame}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl liquid-cta text-[#060A08] text-sm font-bold shadow-lg shadow-[#8CE62E]/25"
            >
              <Camera className="w-4 h-4" />
              {t('capturePhoto')}
            </button>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                fileInputRef.current?.click();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl liquid-glass-subtle text-slate-200 hover:text-white hover:bg-white/12 text-xs font-semibold"
            >
              <Upload className="w-4 h-4 text-[#8CE62E]" />
              <span className="hidden sm:inline">{t('uploadPhoto')}</span>
            </button>
          </div>
        </section>
      )}

      {/* Camera / Scan Error Banners */}
      {cameraError && (
        <div className="rounded-2xl bg-amber-950/40 border border-amber-700/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-200">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{cameraError}</span>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 text-[#060A08] font-bold shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            {t('uploadPhoto')}
          </button>
        </div>
      )}

      {scanError && (
        <div className="rounded-2xl bg-rose-950/40 border border-rose-800/60 p-4 flex items-start gap-2.5 text-xs text-rose-200">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{scanError}</span>
        </div>
      )}

      {/* Analyzing State */}
      {analyzing && (
        <section className="rounded-3xl liquid-glass border-[#8CE62E]/45 p-6 sm:p-8 flex flex-col items-center text-center gap-4">
          {previewUrl && (
            <div className="relative w-full max-w-sm h-52 rounded-2xl overflow-hidden border border-white/12">
              <img src={previewUrl} alt="Scanned machine" className="w-full h-full object-cover opacity-70" />
              <div className="absolute inset-0 bg-[#8CE62E]/10 animate-pulse" />
            </div>
          )}
          <div className="flex items-center gap-2.5 text-sm font-bold text-[#8CE62E]">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>{t('analyzingMachine')}</span>
          </div>
          <p className="text-xs text-slate-400">{t('analyzingMachineDesc')}</p>
        </section>
      )}

      {/* Result Card */}
      {result && !analyzing && (
        <div className="space-y-5">
          {!result.isGymMachine ? (
            <section className="rounded-3xl liquid-glass border-amber-500/45 p-6 space-y-4">
              <div className="flex flex-col sm:flex-row gap-5 items-start">
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Uploaded photo"
                    className="w-full sm:w-44 h-44 rounded-2xl object-cover border border-white/12 shrink-0"
                  />
                )}
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-950/60 border border-amber-700/60 text-xs font-bold text-amber-300">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {t('notAMachine')}
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200">{result.machineName}</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void startCamera()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8CE62E] text-[#060A08] text-xs font-bold"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      {t('openCamera')}
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl liquid-glass-subtle text-slate-900 dark:text-white text-xs font-semibold"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {t('uploadPhoto')}
                    </button>
                  </div>
                </div>
              </div>
            </section>
          ) : (
            <section className="rounded-3xl liquid-glass border-[#8CE62E]/50 overflow-hidden">
              {/* Hero summary */}
              <div className="p-5 sm:p-6 flex flex-col md:flex-row gap-5 border-b border-slate-200 dark:border-white/12">
                <div className="w-full md:w-56 h-48 md:h-44 rounded-2xl overflow-hidden border border-slate-200 dark:border-white/12 bg-black shrink-0 relative">
                  {previewUrl ? (
                    <img src={previewUrl} alt={result.machineName} className="w-full h-full object-cover" />
                  ) : matchedExercise ? (
                    <ExercisePhoto
                      src={getExercisePhotoUrl(matchedExercise.id, matchedExercise.muscleGroup, allExercises)}
                      alt={result.machineName}
                      className="w-full h-full"
                    />
                  ) : null}
                  <span className="absolute top-2.5 start-2.5 px-2.5 py-0.5 rounded-full bg-black/75 border border-[#8CE62E]/60 text-[10px] font-bold text-[#8CE62E]">
                    {t('scanConfidence')}: {result.confidence}
                  </span>
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      <span className="text-[#66B814] dark:text-[#8CE62E]">{tm(result.primaryMuscle)}</span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-600 dark:text-slate-300">{td(result.difficulty)}</span>
                    </div>
                    <h2 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
                      {matchedExercise ? tx(matchedExercise.id, matchedExercise.name) : result.machineName}
                    </h2>
                    {result.secondaryMuscles.length > 0 && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t('secondaryMuscles')}: {result.secondaryMuscles.join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={openTutorialVideo}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl liquid-cta text-[#060A08] text-xs font-bold shadow-lg shadow-[#8CE62E]/20 transition-colors"
                    >
                      <Video className="w-4 h-4" />
                      {t('watchVideo')}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAddExerciseToWorkout({
                          exerciseId: matchedExercise?.id || `machine_${result.machineName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
                          exerciseName: matchedExercise?.name || result.machineName,
                          muscleGroup: matchedExercise?.muscleGroup || result.primaryMuscle,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl liquid-glass-subtle hover:bg-white/60 dark:hover:bg-white/12 transition-colors text-slate-900 dark:text-white text-xs font-bold transition-colors"
                    >
                      <Plus className="w-4 h-4 text-[#8CE62E]" />
                      {t('addToWorkout')}
                    </button>
                    {matchedExercise && (
                      <button
                        type="button"
                        onClick={() => onViewExerciseDetails(matchedExercise)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl liquid-glass-subtle hover:bg-white/60 dark:hover:bg-white/12 transition-colors text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
                      >
                        <Dumbbell className="w-3.5 h-3.5 text-[#8CE62E]" />
                        {t('formAndMuscles')}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Instructions Grid */}
              <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
                {result.setupSteps.length > 0 && (
                  <div className="rounded-2xl liquid-glass-subtle p-4 space-y-3">
                    <h3 className="text-sm font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-[#8CE62E]" />
                      {t('setupGuide')}
                    </h3>
                    <ol className="space-y-2">
                      {result.setupSteps.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          <span className="w-5 h-5 rounded-md bg-[#8CE62E]/15 text-[#66B814] dark:text-[#8CE62E] font-mono-tabular font-bold flex items-center justify-center shrink-0 text-[10px]">
                            {idx + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {result.howToUse.length > 0 && (
                  <div className="rounded-2xl liquid-glass-subtle p-4 space-y-3">
                    <h3 className="text-sm font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#8CE62E]" />
                      {t('howToUse')}
                    </h3>
                    <ol className="space-y-2">
                      {result.howToUse.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          <span className="w-5 h-5 rounded-md bg-[#8CE62E]/15 text-[#66B814] dark:text-[#8CE62E] font-mono-tabular font-bold flex items-center justify-center shrink-0 text-[10px]">
                            {idx + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {result.safetyTips.length > 0 && (
                  <div className="rounded-2xl bg-amber-950/15 dark:bg-amber-950/20 border border-amber-700/40 p-4 space-y-3">
                    <h3 className="text-sm font-bold font-display text-amber-700 dark:text-amber-300 flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4" />
                      {t('safetyTips')}
                    </h3>
                    <ul className="space-y-2">
                      {result.safetyTips.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
