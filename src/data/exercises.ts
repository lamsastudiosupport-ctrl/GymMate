import type {
  AchievementDefinition,
  ExerciseDefinition,
  ExperienceLevel,
  FeaturedWorkoutProgram,
  FitnessGoal,
  MuscleGroup,
} from '../types/gymmate';

export const HERO_ARENA_IMAGE = '/src/assets/images/gymmate_hero_arena_1797585717990.jpg';
export const COMPETITION_BANNER_IMAGE = '/src/assets/images/competition_challenge_banner_1797585719401.jpg';
export const BENCH_PRESS_IMAGE = '/src/assets/images/exercise_bench_press_1797585718436.jpg';
export const CABLE_CHEST_FLY_IMAGE = '/src/assets/images/exercise_cable_chest_fly_1797591073311.jpg';
export const BARBELL_ROW_IMAGE = '/src/assets/images/exercise_barbell_row_1797585717898.jpg';
export const SHOULDER_PRESS_IMAGE = '/src/assets/images/exercise_shoulder_press_1797591073058.jpg';
export const BICEP_CURL_IMAGE = '/src/assets/images/exercise_bicep_curl_1797591072283.jpg';
export const TRICEP_PUSHDOWN_IMAGE = '/src/assets/images/exercise_tricep_pushdown_1797591073587.jpg';
export const BACK_SQUAT_IMAGE = '/src/assets/images/exercise_back_squat_1797585719271.jpg';
export const CORE_ABS_IMAGE = '/src/assets/images/exercise_core_abs_1797591074445.jpg';
export const KETTLEBELL_FULLBODY_IMAGE = '/src/assets/images/exercise_kettlebell_deadlift_1797591073273.jpg';
export const PULL_UP_IMAGE = '/src/assets/images/exercise_pull_up_1797675014723.jpg';
export const LATERAL_RAISE_IMAGE = '/src/assets/images/exercise_lateral_raise_1797675015348.jpg';
export const LEG_PRESS_IMAGE = '/src/assets/images/exercise_leg_press_1797675018424.jpg';
export const CHEST_DIP_IMAGE = '/src/assets/images/exercise_chest_dip_1797675015875.jpg';
export const SKULL_CRUSHER_IMAGE = '/src/assets/images/exercise_skull_crusher_1797675016603.jpg';
export const BOX_JUMP_IMAGE = '/src/assets/images/exercise_box_jump_1797675015933.jpg';

// Machine exercise photos
export const MACHINE_CHEST_PRESS_IMAGE = '/src/assets/images/machine_chest_press_1797678079724.jpg';
export const MACHINE_PEC_DECK_IMAGE = '/src/assets/images/machine_pec_deck_1797678080041.jpg';
export const MACHINE_SMITH_SQUAT_IMAGE = '/src/assets/images/machine_smith_squat_1797678080052.jpg';
export const MACHINE_LEG_EXTENSION_IMAGE = '/src/assets/images/machine_leg_extension_1797678080721.jpg';
export const MACHINE_LEG_CURL_IMAGE = '/src/assets/images/machine_leg_curl_1797678081205.jpg';
export const MACHINE_HACK_SQUAT_IMAGE = '/src/assets/images/machine_hack_squat_1797678081238.jpg';
export const MACHINE_SEATED_ROW_IMAGE = '/src/assets/images/machine_seated_row_1797678102043.jpg';
export const MACHINE_SHOULDER_PRESS_IMAGE = '/src/assets/images/machine_shoulder_press_1797678102594.jpg';
export const MACHINE_AB_CRUNCH_IMAGE = '/src/assets/images/machine_ab_crunch_1797678102763.jpg';
export const MACHINE_ROWING_ERG_IMAGE = '/src/assets/images/machine_rowing_erg_1797678103171.jpg';

export type EquipmentCategory = 'all' | 'machine' | 'cable' | 'free_weight' | 'bodyweight';

export function getEquipmentCategory(equipment: string): Exclude<EquipmentCategory, 'all'> {
  const e = equipment.toLowerCase();
  if (
    e.includes('machine') ||
    e.includes('smith') ||
    e.includes('pec deck') ||
    e.includes('sled') ||
    e.includes('ergometer') ||
    e.includes('stairmill') ||
    e.includes('treadmill') ||
    e.includes("captain's chair")
  ) {
    return 'machine';
  }
  if (e.includes('cable') || e.includes('pulley')) {
    return 'cable';
  }
  if (
    e.includes('barbell') ||
    e.includes('dumbbell') ||
    e.includes('kettlebell') ||
    e.includes('ez bar') ||
    e.includes('ez-curl') ||
    e.includes('plate') ||
    e.includes('landmine') ||
    e.includes('ab wheel')
  ) {
    return 'free_weight';
  }
  return 'bodyweight';
}

export function isMachineEquipment(equipment: string): boolean {
  return getEquipmentCategory(equipment) === 'machine';
}

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Legs',
  'Abs',
  'Full Body',
];

export const MUSCLE_DEFAULT_IMAGE: Record<MuscleGroup, string> = {
  Chest: BENCH_PRESS_IMAGE,
  Back: BARBELL_ROW_IMAGE,
  Shoulders: SHOULDER_PRESS_IMAGE,
  Biceps: BICEP_CURL_IMAGE,
  Triceps: TRICEP_PUSHDOWN_IMAGE,
  Legs: BACK_SQUAT_IMAGE,
  Abs: CORE_ABS_IMAGE,
  'Full Body': KETTLEBELL_FULLBODY_IMAGE,
};

export const FITNESS_GOAL_LABELS: Record<FitnessGoal, string> = {
  build_muscle: 'Build Muscle',
  lose_fat: 'Lose Fat & Conditioning',
  increase_strength: 'Increase Strength',
  improve_endurance: 'Improve Endurance',
  general_fitness: 'General Fitness',
};

export const EXPERIENCE_LEVEL_LABELS: Record<ExperienceLevel, string> = {
  beginner: 'Beginner (0–1 yr)',
  intermediate: 'Intermediate (1–3 yrs)',
  advanced: 'Advanced (3+ yrs)',
  athlete: 'Competitive Athlete',
};

const RAW_EXERCISES_LIBRARY: ExerciseDefinition[] = [
  // CHEST (6)
  {
    id: 'barbell_bench_press',
    name: 'Barbell Bench Press',
    muscleGroup: 'Chest',
    secondaryMuscles: ['Anterior Deltoids', 'Triceps'],
    equipment: 'Barbell & Flat Bench',
    difficulty: 'Intermediate',
    imageUrl: BENCH_PRESS_IMAGE,
    highlightRegions: ['chest', 'shoulders', 'triceps'],
    instructions: [
      'Lie flat on the bench with your eyes directly beneath the barbell and feet planted firmly on the floor.',
      'Grip the bar slightly wider than shoulder-width, retract your shoulder blades, and maintain a natural arch.',
      'Unrack the bar and lower it under control to your mid-chest with elbows tucked roughly 45 degrees.',
      'Press forcefully back up to lockout while driving your heels into the floor.',
    ],
    tips: 'Keep your glutes and upper back glued to the bench throughout every rep.',
  },
  {
    id: 'incline_dumbbell_press',
    name: 'Incline Dumbbell Press',
    muscleGroup: 'Chest',
    secondaryMuscles: ['Front Delts', 'Triceps'],
    equipment: 'Dumbbells & Incline Bench',
    difficulty: 'Beginner',
    imageUrl: BENCH_PRESS_IMAGE,
    highlightRegions: ['chest', 'shoulders'],
    instructions: [
      'Set an adjustable bench to a 30-degree incline and sit back with dumbbells resting on your thighs.',
      'Kick the weights up to shoulder level with palms facing forward.',
      'Lower the dumbbells smoothly until your upper arms are parallel to the floor.',
      'Press up along a slight arc without clanking the weights together at the top.',
    ],
    tips: 'A 30-degree angle targets upper pec fibers while minimizing excess shoulder strain.',
  },
  {
    id: 'cable_chest_fly',
    name: 'Cable Chest Fly',
    muscleGroup: 'Chest',
    secondaryMuscles: ['Anterior Deltoids'],
    equipment: 'Dual Cable Pulley',
    difficulty: 'Beginner',
    imageUrl: CABLE_CHEST_FLY_IMAGE,
    highlightRegions: ['chest'],
    instructions: [
      'Set both pulleys at chest height, grab the handles, and step forward into a staggered stance.',
      'Keep a slight, fixed bend in your elbows and open your arms wide until you feel a chest stretch.',
      'Squeeze your pecs to bring your hands together in front of your sternum.',
      'Return slowly to the stretched position under full control.',
    ],
    tips: 'Think about hugging a wide barrel rather than pressing the handles.',
  },
  {
    id: 'weighted_chest_dip',
    name: 'Chest Dip',
    muscleGroup: 'Chest',
    secondaryMuscles: ['Triceps', 'Front Delts'],
    equipment: 'Parallel Dip Bars',
    difficulty: 'Intermediate',
    imageUrl: CHEST_DIP_IMAGE,
    highlightRegions: ['chest', 'triceps'],
    instructions: [
      'Support yourself on parallel bars with straight arms and lean your torso forward ~20 degrees.',
      'Flare elbows slightly outward and lower until your shoulders dip just below elbow level.',
      'Press back up cleanly without swinging your legs.',
    ],
    tips: 'Control the bottom stretch and avoid bouncing out of the hole.',
  },
  {
    id: 'dumbbell_chest_fly',
    name: 'Flat Dumbbell Fly',
    muscleGroup: 'Chest',
    secondaryMuscles: ['Front Delts'],
    equipment: 'Dumbbells & Flat Bench',
    difficulty: 'Beginner',
    imageUrl: CABLE_CHEST_FLY_IMAGE,
    highlightRegions: ['chest'],
    instructions: [
      'Lie flat on a bench holding dumbbells above your chest with palms facing each other.',
      'With a slight bend in your elbows, open your arms wide in a smooth arc.',
      'Squeeze your chest to bring the weights back together over your sternum.',
    ],
    tips: 'Keep the elbow angle constant like wrapping your arms around a tree.',
  },
  {
    id: 'decline_push_up',
    name: 'Decline Push-Up',
    muscleGroup: 'Chest',
    secondaryMuscles: ['Shoulders', 'Triceps', 'Core'],
    equipment: 'Bench & Bodyweight',
    difficulty: 'Beginner',
    imageUrl: BENCH_PRESS_IMAGE,
    highlightRegions: ['chest', 'shoulders'],
    instructions: [
      'Place your feet elevated on a bench and hands slightly wider than shoulder width on the floor.',
      'Brace your core in a straight plank and lower your chest toward the floor.',
      'Drive through your palms to full arm extension.',
    ],
    tips: 'Do not let your hips sag; keep ribs tucked throughout.',
  },

  // BACK (6)
  {
    id: 'barbell_bent_over_row',
    name: 'Barbell Bent-Over Row',
    muscleGroup: 'Back',
    secondaryMuscles: ['Lats', 'Rhomboids', 'Biceps', 'Rear Delts'],
    equipment: 'Barbell',
    difficulty: 'Intermediate',
    imageUrl: BARBELL_ROW_IMAGE,
    highlightRegions: ['back', 'biceps'],
    instructions: [
      'Stand with feet hip-width apart, grip the barbell just outside your knees, and hinge at the hips to ~45 degrees.',
      'Brace your core and keep your spine neutral.',
      'Pull the barbell toward your lower ribcage by driving your elbows back.',
      'Lower the bar smoothly to full arm extension without rounding your lower back.',
    ],
    tips: 'Lead with your elbows and pause briefly at the top contraction.',
  },
  {
    id: 'pull_up',
    name: 'Pull-Up',
    muscleGroup: 'Back',
    secondaryMuscles: ['Biceps', 'Forearms', 'Rear Delts'],
    equipment: 'Pull-Up Bar',
    difficulty: 'Intermediate',
    imageUrl: PULL_UP_IMAGE,
    highlightRegions: ['back', 'biceps'],
    instructions: [
      'Hang from the bar with an overhand grip slightly wider than shoulder-width.',
      'Depress your shoulder blades and pull your chest up toward the bar.',
      'Lower yourself smoothly all the way to a dead hang before starting the next rep.',
    ],
    tips: 'Avoid kipping or swinging; keep ribs tucked and core engaged.',
  },
  {
    id: 'lat_pulldown',
    name: 'Wide-Grip Lat Pulldown',
    muscleGroup: 'Back',
    secondaryMuscles: ['Biceps', 'Teres Major'],
    equipment: 'Cable Machine',
    difficulty: 'Beginner',
    imageUrl: PULL_UP_IMAGE,
    highlightRegions: ['back', 'biceps'],
    instructions: [
      'Secure your thighs under the pad and grip the wide bar outside shoulder width.',
      'Lean back slightly and pull the bar smoothly down to your upper collarbone.',
      'Control the ascent until your lats reach a full overhead stretch.',
    ],
    tips: 'Pull through your elbows rather than curling with your wrists.',
  },
  {
    id: 'seated_cable_row',
    name: 'Seated Cable Row',
    muscleGroup: 'Back',
    secondaryMuscles: ['Rhomboids', 'Mid Traps', 'Biceps'],
    equipment: 'Cable Row Station',
    difficulty: 'Beginner',
    imageUrl: BARBELL_ROW_IMAGE,
    highlightRegions: ['back'],
    instructions: [
      'Sit tall with knees slightly bent and feet braced against the platform.',
      'Pull the V-bar handle cleanly into your lower abdomen while squeezing your shoulder blades together.',
      'Extend arms forward slowly without collapsing your torso.',
    ],
    tips: 'Keep your torso steady rather than rocking backward for momentum.',
  },
  {
    id: 'single_arm_dumbbell_row',
    name: 'Single-Arm Dumbbell Row',
    muscleGroup: 'Back',
    secondaryMuscles: ['Lats', 'Rhomboids', 'Biceps'],
    equipment: 'Dumbbell & Bench',
    difficulty: 'Beginner',
    imageUrl: BARBELL_ROW_IMAGE,
    highlightRegions: ['back', 'biceps'],
    instructions: [
      'Brace one hand and knee on a flat bench with your torso flat and neutral.',
      'Drive the dumbbell toward your hip pocket by sweeping your elbow back.',
      'Lower to a full lat stretch on every repetition.',
    ],
    tips: 'Avoid twisting your torso upward at the top of the pull.',
  },
  {
    id: 't_bar_row',
    name: 'Landmine T-Bar Row',
    muscleGroup: 'Back',
    secondaryMuscles: ['Mid Back', 'Traps', 'Biceps'],
    equipment: 'T-Bar / Landmine Barbell',
    difficulty: 'Intermediate',
    imageUrl: KETTLEBELL_FULLBODY_IMAGE,
    highlightRegions: ['back'],
    instructions: [
      'Straddle the barbell in a hinged athletic stance with a neutral spine.',
      'Grip the V-handle tightly and row the plates toward your lower chest.',
      'Squeeze your upper back cleanly before lowering under control.',
    ],
    tips: 'Keep your chest proud and knees softly bent for stability.',
  },

  // SHOULDERS (6)
  {
    id: 'overhead_barbell_press',
    name: 'Overhead Barbell Press',
    muscleGroup: 'Shoulders',
    secondaryMuscles: ['Triceps', 'Upper Chest', 'Core'],
    equipment: 'Barbell & Rack',
    difficulty: 'Intermediate',
    imageUrl: SHOULDER_PRESS_IMAGE,
    highlightRegions: ['shoulders', 'triceps'],
    instructions: [
      'Unrack the barbell at collarbone height with hands just outside shoulder width.',
      'Squeeze your glutes and brace your abs firmly.',
      'Press the bar straight overhead, shifting your head slightly back then through once the bar clears.',
      'Lower under control back to the front rack position.',
    ],
    tips: 'Keep wrists stacked directly over your forearms.',
  },
  {
    id: 'dumbbell_lateral_raise',
    name: 'Dumbbell Lateral Raise',
    muscleGroup: 'Shoulders',
    secondaryMuscles: ['Upper Traps'],
    equipment: 'Dumbbells',
    difficulty: 'Beginner',
    imageUrl: LATERAL_RAISE_IMAGE,
    highlightRegions: ['shoulders'],
    instructions: [
      'Stand holding dumbbells at your sides with a soft bend in the elbows.',
      'Raise your arms out to the sides in a slight forward scapular plane until shoulder height.',
      'Pause briefly and lower with a slow 2-second eccentric.',
    ],
    tips: 'Lead with your elbows and avoid shrugging your traps upward.',
  },
  {
    id: 'face_pull',
    name: 'Rope Face Pull',
    muscleGroup: 'Shoulders',
    secondaryMuscles: ['Rear Delts', 'Rotator Cuff', 'Mid Traps'],
    equipment: 'Cable Rope Attachment',
    difficulty: 'Beginner',
    imageUrl: CABLE_CHEST_FLY_IMAGE,
    highlightRegions: ['shoulders', 'back'],
    instructions: [
      'Set the cable pulley to eye level and attach a double rope.',
      'Pull the rope toward your forehead while externally rotating your hands back.',
      'Hold the end position for one beat, then return smoothly.',
    ],
    tips: 'Essential for shoulder posture and pressing longevity.',
  },
  {
    id: 'arnold_press',
    name: 'Seated Arnold Press',
    muscleGroup: 'Shoulders',
    secondaryMuscles: ['Triceps'],
    equipment: 'Dumbbells & Bench',
    difficulty: 'Intermediate',
    imageUrl: SHOULDER_PRESS_IMAGE,
    highlightRegions: ['shoulders', 'triceps'],
    instructions: [
      'Start with dumbbells held in front of your shoulders, palms facing you.',
      'Rotate your palms outward as you press overhead to lockout.',
      'Reverse the rotation smoothly as you lower back to the starting position.',
    ],
    tips: 'Keep your lower back supported against the upright bench.',
  },
  {
    id: 'cable_rear_delt_fly',
    name: 'Cable Rear Delt Fly',
    muscleGroup: 'Shoulders',
    secondaryMuscles: ['Rhomboids', 'Mid Traps'],
    equipment: 'Dual Cable Pulley',
    difficulty: 'Beginner',
    imageUrl: LATERAL_RAISE_IMAGE,
    highlightRegions: ['shoulders', 'back'],
    instructions: [
      'Set pulleys to upper chest height and grip opposite handles with crossed arms.',
      'Sweep both arms outward and backward in a wide horizontal arc.',
      'Pause at full rear-delt contraction, then control back to center.',
    ],
    tips: 'Keep shoulders down away from your ears to isolate the posterior delts.',
  },
  {
    id: 'dumbbell_front_raise',
    name: 'Alternating Front Raise',
    muscleGroup: 'Shoulders',
    secondaryMuscles: ['Upper Chest', 'Core'],
    equipment: 'Dumbbells',
    difficulty: 'Beginner',
    imageUrl: LATERAL_RAISE_IMAGE,
    highlightRegions: ['shoulders'],
    instructions: [
      'Stand tall holding dumbbells across the front of your thighs.',
      'Raise one dumbbell smoothly forward until arm is parallel with the floor.',
      'Lower under control and repeat smoothly on the opposite arm.',
    ],
    tips: 'Keep your torso locked; avoid leaning back to lift heavier weights.',
  },

  // BICEPS (6)
  {
    id: 'ez_bar_curl',
    name: 'EZ-Bar Bicep Curl',
    muscleGroup: 'Biceps',
    secondaryMuscles: ['Brachialis', 'Forearms'],
    equipment: 'EZ-Curl Bar',
    difficulty: 'Beginner',
    imageUrl: BICEP_CURL_IMAGE,
    highlightRegions: ['biceps'],
    instructions: [
      'Stand upright gripping the angled inner bends of the EZ bar.',
      'Keep your elbows pinned by your ribs and curl the bar smoothly up to shoulder level.',
      'Squeeze your biceps at the top and lower slowly to full extension.',
    ],
    tips: 'Keep shoulders still—no back swing.',
  },
  {
    id: 'incline_dumbbell_curl',
    name: 'Incline Dumbbell Curl',
    muscleGroup: 'Biceps',
    secondaryMuscles: ['Brachialis'],
    equipment: 'Dumbbells & 45° Bench',
    difficulty: 'Intermediate',
    imageUrl: BICEP_CURL_IMAGE,
    highlightRegions: ['biceps'],
    instructions: [
      'Sit on a 45-degree incline bench letting your arms hang straight down behind your torso.',
      'Curl both dumbbells upward while keeping your upper arms vertical.',
      'Lower slowly back into the deep stretch.',
    ],
    tips: 'Maximize the bottom stretch without letting elbows drift forward.',
  },
  {
    id: 'hammer_curl',
    name: 'Dumbbell Hammer Curl',
    muscleGroup: 'Biceps',
    secondaryMuscles: ['Brachioradialis', 'Forearms'],
    equipment: 'Dumbbells',
    difficulty: 'Beginner',
    imageUrl: BICEP_CURL_IMAGE,
    highlightRegions: ['biceps'],
    instructions: [
      'Hold dumbbells at your sides with a neutral palms-facing-in grip.',
      'Curl the weights up toward your shoulders while maintaining the neutral grip.',
      'Lower slowly back to full arm extension.',
    ],
    tips: 'Builds arm thickness and forearm strength.',
  },
  {
    id: 'preacher_curl',
    name: 'Preacher Curl',
    muscleGroup: 'Biceps',
    secondaryMuscles: ['Brachialis'],
    equipment: 'Preacher Bench & EZ Bar',
    difficulty: 'Beginner',
    imageUrl: BICEP_CURL_IMAGE,
    highlightRegions: ['biceps'],
    instructions: [
      'Rest the backs of your upper arms firmly on the angled preacher pad.',
      'Curl the bar upward with strict tension.',
      'Lower with control until just short of hyperextension.',
    ],
    tips: 'Use a controlled tempo on the lowering phase.',
  },
  {
    id: 'concentration_curl',
    name: 'Seated Concentration Curl',
    muscleGroup: 'Biceps',
    secondaryMuscles: ['Brachialis'],
    equipment: 'Dumbbell & Bench',
    difficulty: 'Beginner',
    imageUrl: BICEP_CURL_IMAGE,
    highlightRegions: ['biceps'],
    instructions: [
      'Sit on the edge of a bench and brace the back of your working upper arm against your inner thigh.',
      'Curl the dumbbell slowly toward your shoulder while supinating your pinky up.',
      'Lower smoothly to full arm extension.',
    ],
    tips: 'Eliminates body momentum for an intense bicep peak contraction.',
  },
  {
    id: 'cable_rope_hammer_curl',
    name: 'Cable Rope Hammer Curl',
    muscleGroup: 'Biceps',
    secondaryMuscles: ['Brachioradialis', 'Forearms'],
    equipment: 'Low Cable Pulley & Rope',
    difficulty: 'Beginner',
    imageUrl: TRICEP_PUSHDOWN_IMAGE,
    highlightRegions: ['biceps'],
    instructions: [
      'Attach a rope to a low pulley and stand upright with elbows pinned at your sides.',
      'Curl the rope upward with thumbs pointing toward the ceiling.',
      'Control the descent back down keeping steady cable tension.',
    ],
    tips: 'Constant cable tension challenges both the bottom and top of the curl.',
  },

  // TRICEPS (6)
  {
    id: 'rope_tricep_pushdown',
    name: 'Cable Rope Pushdown',
    muscleGroup: 'Triceps',
    secondaryMuscles: ['Forearms'],
    equipment: 'High Cable Pulley',
    difficulty: 'Beginner',
    imageUrl: TRICEP_PUSHDOWN_IMAGE,
    highlightRegions: ['triceps'],
    instructions: [
      'Stand facing a high pulley with elbows tucked tightly to your sides.',
      'Press the rope downward and pull the ends apart at full elbow extension.',
      'Control the return until your forearms pass parallel.',
    ],
    tips: 'Keep upper arms stationary as a hinge.',
  },
  {
    id: 'skull_crusher',
    name: 'EZ-Bar Skull Crusher',
    muscleGroup: 'Triceps',
    secondaryMuscles: ['Anconeus'],
    equipment: 'EZ Bar & Flat Bench',
    difficulty: 'Intermediate',
    imageUrl: SKULL_CRUSHER_IMAGE,
    highlightRegions: ['triceps'],
    instructions: [
      'Lie flat holding an EZ bar over your shoulders.',
      'Angle your upper arms slightly back and bend at the elbows to lower the bar just behind your crown.',
      'Extend cleanly back to lockout.',
    ],
    tips: 'Angling upper arms slightly back keeps constant tension on the long head.',
  },
  {
    id: 'overhead_tricep_extension',
    name: 'Overhead Cable Extension',
    muscleGroup: 'Triceps',
    secondaryMuscles: ['Core'],
    equipment: 'Cable Rope',
    difficulty: 'Beginner',
    imageUrl: TRICEP_PUSHDOWN_IMAGE,
    highlightRegions: ['triceps'],
    instructions: [
      'Face away from the cable stack with the rope held behind your head.',
      'Brace your core and extend your elbows forward and upward until straight.',
      'Bend smoothly back into a deep overhead tricep stretch.',
    ],
    tips: 'Keep ribs down to avoid arching your lower back.',
  },
  {
    id: 'close_grip_bench',
    name: 'Close-Grip Bench Press',
    muscleGroup: 'Triceps',
    secondaryMuscles: ['Chest', 'Front Delts'],
    equipment: 'Barbell & Bench',
    difficulty: 'Intermediate',
    imageUrl: SKULL_CRUSHER_IMAGE,
    highlightRegions: ['triceps', 'chest'],
    instructions: [
      'Grip the barbell roughly shoulder-width apart.',
      'Lower the bar to your lower sternum with elbows tucked close to your torso.',
      'Drive up forcefully to full tricep lockout.',
    ],
    tips: 'Avoid gripping narrower than shoulder width to protect your wrists.',
  },
  {
    id: 'dumbbell_tricep_kickback',
    name: 'Single-Arm Tricep Kickback',
    muscleGroup: 'Triceps',
    secondaryMuscles: ['Rear Delts'],
    equipment: 'Dumbbell & Bench',
    difficulty: 'Beginner',
    imageUrl: TRICEP_PUSHDOWN_IMAGE,
    highlightRegions: ['triceps'],
    instructions: [
      'Hinge forward supporting one hand on a bench and raise your working upper arm parallel to your torso.',
      'Extend your forearm backward until your elbow locks out straight.',
      'Hold the squeeze for a beat, then bend smoothly to 90 degrees.',
    ],
    tips: 'Keep your elbow high and fixed in space throughout the set.',
  },
  {
    id: 'weighted_bench_dip',
    name: 'Weighted Bench Dip',
    muscleGroup: 'Triceps',
    secondaryMuscles: ['Front Delts', 'Chest'],
    equipment: 'Flat Bench & Plate',
    difficulty: 'Beginner',
    imageUrl: CHEST_DIP_IMAGE,
    highlightRegions: ['triceps'],
    instructions: [
      'Place hands behind you on the bench edge with heels planted forward.',
      'Lower your hips vertically close to the bench until upper arms hit parallel.',
      'Press powerfully through your palms back to straight arms.',
    ],
    tips: 'Keep elbows tracking backward rather than flaring wide.',
  },

  // LEGS (6)
  {
    id: 'barbell_back_squat',
    name: 'Barbell Back Squat',
    muscleGroup: 'Legs',
    secondaryMuscles: ['Glutes', 'Core', 'Lower Back'],
    equipment: 'Barbell & Power Rack',
    difficulty: 'Intermediate',
    imageUrl: BACK_SQUAT_IMAGE,
    highlightRegions: ['legs', 'abs'],
    instructions: [
      'Position the bar evenly across your upper traps, unrack, and step back into a shoulder-width stance.',
      'Inhale deeply to brace your core, then sit your hips back and down until thighs reach at least parallel.',
      'Drive evenly through your mid-foot back to standing.',
    ],
    tips: 'Keep knees tracking smoothly in line with your toes.',
  },
  {
    id: 'romanian_deadlift',
    name: 'Romanian Deadlift',
    muscleGroup: 'Legs',
    secondaryMuscles: ['Hamstrings', 'Glutes', 'Spinal Erectors'],
    equipment: 'Barbell or Dumbbells',
    difficulty: 'Intermediate',
    imageUrl: KETTLEBELL_FULLBODY_IMAGE,
    highlightRegions: ['legs', 'back'],
    instructions: [
      'Stand holding the barbell at hip height with a soft knee bend.',
      'Push your hips straight backward while keeping the bar gliding down your thighs.',
      'Stop just below knee height when hamstring tension peaks, then drive hips forward to stand tall.',
    ],
    tips: 'Maintain a flat spine throughout the entire hinge.',
  },
  {
    id: 'leg_press',
    name: '45° Leg Press',
    muscleGroup: 'Legs',
    secondaryMuscles: ['Quadriceps', 'Glutes'],
    equipment: 'Leg Press Sled',
    difficulty: 'Beginner',
    imageUrl: LEG_PRESS_IMAGE,
    highlightRegions: ['legs'],
    instructions: [
      'Plant feet shoulder-width apart on the sled platform and keep your lower back pressed against the pad.',
      'Unlock the safeties and lower the sled until knees reach 90+ degrees without your hips curling up.',
      'Press smoothly back up without snapping knees into hyperextension.',
    ],
    tips: 'Keep heels flat on the platform throughout every rep.',
  },
  {
    id: 'bulgarian_split_squat',
    name: 'Bulgarian Split Squat',
    muscleGroup: 'Legs',
    secondaryMuscles: ['Glutes', 'Quadriceps', 'Core'],
    equipment: 'Dumbbells & Bench',
    difficulty: 'Intermediate',
    imageUrl: BACK_SQUAT_IMAGE,
    highlightRegions: ['legs'],
    instructions: [
      'Place your rear laces on a bench behind you and step your front foot into a stable lunge stance.',
      'Lower your back knee toward the floor while keeping a slight forward torso lean.',
      'Drive through your front heel back to the start position.',
    ],
    tips: 'Focus on controlled balance and full depth.',
  },
  {
    id: 'standing_calf_raise',
    name: 'Standing Calf Raise',
    muscleGroup: 'Legs',
    secondaryMuscles: ['Soleus'],
    equipment: 'Calf Machine or Step',
    difficulty: 'Beginner',
    imageUrl: LEG_PRESS_IMAGE,
    highlightRegions: ['legs'],
    instructions: [
      'Stand with the balls of your feet on the platform edge.',
      'Lower your heels into a full stretch and pause for 1 second.',
      'Drive up onto your toes cleanly and hold the peak contraction.',
    ],
    tips: 'Avoid bouncing at the bottom; full range of motion builds calves.',
  },
  {
    id: 'barbell_hip_thrust',
    name: 'Barbell Hip Thrust',
    muscleGroup: 'Legs',
    secondaryMuscles: ['Glutes', 'Hamstrings', 'Core'],
    equipment: 'Barbell & Bench',
    difficulty: 'Intermediate',
    imageUrl: BACK_SQUAT_IMAGE,
    highlightRegions: ['legs', 'abs'],
    instructions: [
      'Rest your upper back against a bench with a padded barbell across your hip crease.',
      'Drive through your heels to lift your hips until your shins are vertical and torso is horizontal.',
      'Squeeze glutes firmly at the top, then lower under control.',
    ],
    tips: 'Keep your chin tucked slightly and ribs down at lockout.',
  },

  // ABS (6)
  {
    id: 'hanging_leg_raise',
    name: 'Hanging Leg Raise',
    muscleGroup: 'Abs',
    secondaryMuscles: ['Hip Flexors', 'Obliques'],
    equipment: 'Pull-Up Bar',
    difficulty: 'Intermediate',
    imageUrl: CORE_ABS_IMAGE,
    highlightRegions: ['abs'],
    instructions: [
      'Hang from a pull-up bar with straight arms and engaged shoulders.',
      'Curl your pelvis upward to raise your legs toward horizontal or higher.',
      'Lower slowly without swinging your torso.',
    ],
    tips: 'Focus on curling your lower spine rather than just lifting with hip flexors.',
  },
  {
    id: 'cable_woodchopper',
    name: 'Cable Woodchopper',
    muscleGroup: 'Abs',
    secondaryMuscles: ['Obliques', 'Shoulders'],
    equipment: 'Adjustable Cable Pulley',
    difficulty: 'Beginner',
    imageUrl: CABLE_CHEST_FLY_IMAGE,
    highlightRegions: ['abs'],
    instructions: [
      'Set the pulley at shoulder height, stand sideways, and grip the handle with both hands.',
      'Rotate your torso smoothly across your body while pivoting your back foot.',
      'Return slowly against the cable resistance.',
    ],
    tips: 'Keep arms extended and generate rotation from your core.',
  },
  {
    id: 'ab_wheel_rollout',
    name: 'Ab Wheel Rollout',
    muscleGroup: 'Abs',
    secondaryMuscles: ['Lats', 'Shoulders'],
    equipment: 'Ab Wheel',
    difficulty: 'Advanced',
    imageUrl: CORE_ABS_IMAGE,
    highlightRegions: ['abs'],
    instructions: [
      'Kneel holding the ab wheel directly beneath your shoulders.',
      'Tuck your pelvis under and roll forward as far as you can maintain a braced neutral spine.',
      'Pull yourself back using your abs and lats.',
    ],
    tips: 'Never let your lower back sag toward the floor.',
  },
  {
    id: 'weighted_cable_crunch',
    name: 'Kneeling Cable Crunch',
    muscleGroup: 'Abs',
    secondaryMuscles: ['Obliques'],
    equipment: 'High Pulley & Rope',
    difficulty: 'Beginner',
    imageUrl: TRICEP_PUSHDOWN_IMAGE,
    highlightRegions: ['abs'],
    instructions: [
      'Kneel beneath a high rope pulley holding the handles beside your temples.',
      'Flex your spine downward by curling your ribs toward your pelvis.',
      'Return under control while keeping hips stationary.',
    ],
    tips: 'Hips stay locked; only your torso flexes.',
  },
  {
    id: 'decline_weighted_crunch',
    name: 'Decline Sit-Up',
    muscleGroup: 'Abs',
    secondaryMuscles: ['Hip Flexors', 'Obliques'],
    equipment: 'Decline Bench',
    difficulty: 'Beginner',
    imageUrl: CORE_ABS_IMAGE,
    highlightRegions: ['abs'],
    instructions: [
      'Hook your feet securely at the top of a decline bench.',
      'Brace your core and curl your torso up smoothly without yanking your neck.',
      'Lower back smoothly under continuous abdominal tension.',
    ],
    tips: 'Control the eccentric descent for maximum core stimulus.',
  },
  {
    id: 'forearm_plank_hold',
    name: 'Weighted Forearm Plank',
    muscleGroup: 'Abs',
    secondaryMuscles: ['Lower Back', 'Shoulders'],
    equipment: 'Bodyweight or Weight Plate',
    difficulty: 'Beginner',
    imageUrl: CORE_ABS_IMAGE,
    highlightRegions: ['abs'],
    instructions: [
      'Align elbows beneath shoulders and press forearms firmly into the floor.',
      'Squeeze glutes and brace abs so your body forms a rigid straight line.',
      'Hold steady breathing evenly for the target duration.',
    ],
    tips: 'Pull elbows slightly toward your toes mentally to light up your abs.',
  },

  // FULL BODY (6)
  {
    id: 'conventional_deadlift',
    name: 'Conventional Deadlift',
    muscleGroup: 'Full Body',
    secondaryMuscles: ['Hamstrings', 'Glutes', 'Back', 'Traps', 'Core'],
    equipment: 'Barbell & Plates',
    difficulty: 'Advanced',
    imageUrl: KETTLEBELL_FULLBODY_IMAGE,
    highlightRegions: ['back', 'legs', 'abs'],
    instructions: [
      'Stand with feet hip-width apart and the barbell over the middle of your shoelaces.',
      'Hinge down, grip just outside your shins, pull slack out of the bar, and flatten your back.',
      'Push the floor away with your legs and lock your hips cleanly at the top.',
      'Hinge back down smoothly to return the bar to the floor.',
    ],
    tips: 'Keep the bar grazing your shins and thighs for optimal leverage.',
  },
  {
    id: 'kettlebell_swing',
    name: 'Kettlebell Swing',
    muscleGroup: 'Full Body',
    secondaryMuscles: ['Glutes', 'Hamstrings', 'Core', 'Shoulders'],
    equipment: 'Kettlebell',
    difficulty: 'Intermediate',
    imageUrl: KETTLEBELL_FULLBODY_IMAGE,
    highlightRegions: ['legs', 'back', 'abs'],
    instructions: [
      'Hinge at the hips and hike the kettlebell back between your legs.',
      'Snap your hips forward explosively to float the bell to chest height.',
      'Let gravity guide the bell back into the hip hinge.',
    ],
    tips: 'Power comes from the hips, not your arms.',
  },
  {
    id: 'farmers_walk',
    name: 'Heavy Farmer’s Walk',
    muscleGroup: 'Full Body',
    secondaryMuscles: ['Forearms', 'Traps', 'Core', 'Legs'],
    equipment: 'Dumbbells or Farmer Handles',
    difficulty: 'Beginner',
    imageUrl: KETTLEBELL_FULLBODY_IMAGE,
    highlightRegions: ['shoulders', 'back', 'abs', 'legs'],
    instructions: [
      'Deadlift heavy weights cleanly to your sides with proud posture.',
      'Walk briskly with short, controlled steps while keeping shoulders packed down.',
      'Set the weights down safely by bending at the knees and hips.',
    ],
    tips: 'Keep your gaze forward and torso completely upright.',
  },
  {
    id: 'barbell_clean_and_press',
    name: 'Barbell Clean & Press',
    muscleGroup: 'Full Body',
    secondaryMuscles: ['Shoulders', 'Glutes', 'Upper Back', 'Core'],
    equipment: 'Barbell & Plates',
    difficulty: 'Advanced',
    imageUrl: SHOULDER_PRESS_IMAGE,
    highlightRegions: ['shoulders', 'legs', 'back'],
    instructions: [
      'Pull the barbell smoothly off the floor and drive explosively through your hips to rack it at your shoulders.',
      'Re-brace your core and press the bar overhead to full arm lockout.',
      'Lower back to the front rack and then smoothly to the hip/floor.',
    ],
    tips: 'Keep the bar close to your torso during the clean.',
  },
  {
    id: 'dumbbell_thruster',
    name: 'Dumbbell Thruster',
    muscleGroup: 'Full Body',
    secondaryMuscles: ['Quadriceps', 'Shoulders', 'Core'],
    equipment: 'Dumbbells',
    difficulty: 'Intermediate',
    imageUrl: BACK_SQUAT_IMAGE,
    highlightRegions: ['legs', 'shoulders', 'abs'],
    instructions: [
      'Hold dumbbells at shoulder height and drop into a deep front squat.',
      'Drive powerfully upward out of the squat and use leg momentum to press both dumbbells overhead.',
      'Lower smoothly back to shoulders as you descend into the next squat.',
    ],
    tips: 'One fluid motion—let your legs initiate the overhead drive.',
  },
  {
    id: 'burpee_box_jump',
    name: 'Burpee Box Jump',
    muscleGroup: 'Full Body',
    secondaryMuscles: ['Legs', 'Chest', 'Core', 'Conditioning'],
    equipment: 'Plyo Box',
    difficulty: 'Intermediate',
    imageUrl: BOX_JUMP_IMAGE,
    highlightRegions: ['legs', 'chest', 'abs'],
    instructions: [
      'Perform a crisp burpee facing the plyometric box and jump your feet forward.',
      'Swing your arms and explode softly onto the center of the box with both feet.',
      'Stand tall at the top before stepping safely back down.',
    ],
    tips: 'Step down rather than rebounding off the box to protect your Achilles.',
  },

  // -------------------------------------------------------------------------
  // GYM MACHINES (22 across all 8 muscle groups)
  // -------------------------------------------------------------------------

  // Chest Machines (3)
  {
    id: 'machine_chest_press',
    name: 'Seated Chest Press Machine',
    muscleGroup: 'Chest',
    secondaryMuscles: ['Anterior Deltoids', 'Triceps'],
    equipment: 'Chest Press Machine',
    difficulty: 'Beginner',
    imageUrl: MACHINE_CHEST_PRESS_IMAGE,
    highlightRegions: ['chest', 'shoulders', 'triceps'],
    instructions: [
      'Adjust the seat so the handles align with your mid-chest and plant your feet flat on the floor.',
      'Keep your shoulder blades retracted against the backrest and grip the handles comfortably.',
      'Press smoothly forward until arms are extended without harshly locking your elbows.',
      'Return slowly until your chest feels a controlled stretch before the stack touches.',
    ],
    tips: 'Keep elbows angled roughly 45 degrees below shoulder level to protect your joints.',
  },
  {
    id: 'incline_chest_press_machine',
    name: 'Incline Chest Press Machine',
    muscleGroup: 'Chest',
    secondaryMuscles: ['Upper Chest', 'Front Delts', 'Triceps'],
    equipment: 'Plate-Loaded Incline Press Machine',
    difficulty: 'Beginner',
    imageUrl: MACHINE_CHEST_PRESS_IMAGE,
    highlightRegions: ['chest', 'shoulders'],
    instructions: [
      'Load even plates on both horns and adjust the seat so handles sit slightly above your collarbone.',
      'Brace your back firmly into the pad and drive both handles upward along the converging arc.',
      'Pause briefly at full upper-chest contraction, then lower under a 2–3 second count.',
    ],
    tips: 'Converging levers let you squeeze the inner upper pecs hard without stabilizer fatigue.',
  },
  {
    id: 'pec_deck_fly',
    name: 'Pec Deck Fly Machine',
    muscleGroup: 'Chest',
    secondaryMuscles: ['Anterior Deltoids'],
    equipment: 'Pec Deck Machine',
    difficulty: 'Beginner',
    imageUrl: MACHINE_PEC_DECK_IMAGE,
    highlightRegions: ['chest'],
    instructions: [
      'Set seat height so your hands and shoulders sit on the same horizontal plane.',
      'Grip the handles with a soft, fixed bend in your elbows and keep your chest lifted.',
      'Bring the arms smoothly together in front of your sternum and squeeze for one full beat.',
      'Open slowly to a deep chest stretch without letting the shoulders roll forward.',
    ],
    tips: 'Focus on bringing your biceps toward each other rather than pressing with your hands.',
  },

  // Back Machines (3)
  {
    id: 'chest_supported_machine_row',
    name: 'Chest-Supported Machine Row',
    muscleGroup: 'Back',
    secondaryMuscles: ['Rhomboids', 'Lats', 'Rear Delts', 'Biceps'],
    equipment: 'Plate-Loaded Row Machine',
    difficulty: 'Beginner',
    imageUrl: MACHINE_SEATED_ROW_IMAGE,
    highlightRegions: ['back', 'biceps'],
    instructions: [
      'Adjust the seat and chest pad so you can comfortably reach the handles with full arm extension.',
      'Keep your sternum glued to the pad and pull your elbows backward past your ribs.',
      'Hold the mid-back squeeze briefly, then extend smoothly back to a full lat stretch.',
    ],
    tips: 'Chest support eliminates lower-back fatigue so you can push upper-back sets closer to failure.',
  },
  {
    id: 'assisted_pull_up_machine',
    name: 'Assisted Pull-Up Machine',
    muscleGroup: 'Back',
    secondaryMuscles: ['Lats', 'Biceps', 'Rear Delts'],
    equipment: 'Assisted Pull-Up Machine',
    difficulty: 'Beginner',
    imageUrl: PULL_UP_IMAGE,
    highlightRegions: ['back', 'biceps'],
    instructions: [
      'Select counterweight assistance (more weight makes reps easier) and step onto the knee pad.',
      'Grip the overhead handles wider than shoulder width and hang with shoulders depressed.',
      'Pull your chest smoothly up toward the bar until your chin clears the handles.',
      'Lower with full control to a complete stretch before starting the next rep.',
    ],
    tips: 'Gradually reduce the pin counterweight over weeks to build strict bodyweight pull-ups.',
  },
  {
    id: 'iso_lateral_high_row',
    name: 'Iso-Lateral High Row Machine',
    muscleGroup: 'Back',
    secondaryMuscles: ['Lats', 'Teres Major', 'Biceps'],
    equipment: 'Plate-Loaded High Row Machine',
    difficulty: 'Intermediate',
    imageUrl: MACHINE_SEATED_ROW_IMAGE,
    highlightRegions: ['back', 'biceps'],
    instructions: [
      'Secure thighs beneath the pad and reach up to grip the independent overhead handles.',
      'Lean slightly upright and pull elbows down and in toward your hips.',
      'Allow both shoulder blades to protract gently at the top stretch between reps.',
    ],
    tips: 'Train one arm at a time if you want to correct left-to-right lat strength imbalances.',
  },

  // Shoulder Machines (3)
  {
    id: 'machine_shoulder_press',
    name: 'Seated Machine Shoulder Press',
    muscleGroup: 'Shoulders',
    secondaryMuscles: ['Triceps', 'Upper Chest'],
    equipment: 'Shoulder Press Machine',
    difficulty: 'Beginner',
    imageUrl: MACHINE_SHOULDER_PRESS_IMAGE,
    highlightRegions: ['shoulders', 'triceps'],
    instructions: [
      'Set seat height so the handles start level with your ears or jaw.',
      'Brace your core, keep your back flush against the pad, and drive both handles overhead.',
      'Stop just before hard elbow lockout, then lower slowly to ear level.',
    ],
    tips: 'Use neutral grips if you have sensitive shoulders for a smoother joint path.',
  },
  {
    id: 'machine_lateral_raise',
    name: 'Machine Lateral Raise',
    muscleGroup: 'Shoulders',
    secondaryMuscles: ['Upper Traps'],
    equipment: 'Lateral Raise Machine',
    difficulty: 'Beginner',
    imageUrl: LATERAL_RAISE_IMAGE,
    highlightRegions: ['shoulders'],
    instructions: [
      'Align your shoulder joints with the machine pivot points and rest forearms against the pads.',
      'Push outward smoothly through your elbows until your upper arms reach parallel.',
      'Lower with a slow 2-second negative keeping constant tension on the side delts.',
    ],
    tips: 'Avoid shrugging your neck—keep shoulder blades down throughout every rep.',
  },
  {
    id: 'reverse_pec_deck',
    name: 'Reverse Pec Deck Fly',
    muscleGroup: 'Shoulders',
    secondaryMuscles: ['Rear Delts', 'Rhomboids', 'Mid Traps'],
    equipment: 'Pec Deck / Rear Delt Machine',
    difficulty: 'Beginner',
    imageUrl: MACHINE_PEC_DECK_IMAGE,
    highlightRegions: ['shoulders', 'back'],
    instructions: [
      'Set the arms all the way back, sit facing the chest pad, and grab the horizontal handles.',
      'Keep arms nearly straight with a soft elbow bend and sweep outward behind your torso.',
      'Pause briefly when arms align with your shoulders, then return smoothly to center.',
    ],
    tips: 'Think about pushing the handles away from each other toward the side walls.',
  },

  // Bicep Machines (2)
  {
    id: 'machine_preacher_curl',
    name: 'Machine Preacher Curl',
    muscleGroup: 'Biceps',
    secondaryMuscles: ['Brachialis', 'Forearms'],
    equipment: 'Bicep Curl Machine',
    difficulty: 'Beginner',
    imageUrl: BICEP_CURL_IMAGE,
    highlightRegions: ['biceps'],
    instructions: [
      'Adjust the seat so your armpits rest comfortably over the top edge of the angled pad.',
      'Align your elbows with the machine cam axis and grip the handles.',
      'Curl smoothly upward without lifting your elbows off the pad, then lower under control.',
    ],
    tips: 'Stop just short of locking out at the bottom to keep continuous tension on the biceps.',
  },
  {
    id: 'cable_bicep_curl',
    name: 'Cable Straight-Bar Curl',
    muscleGroup: 'Biceps',
    secondaryMuscles: ['Forearms'],
    equipment: 'Low Cable Pulley Machine',
    difficulty: 'Beginner',
    imageUrl: BICEP_CURL_IMAGE,
    highlightRegions: ['biceps'],
    instructions: [
      'Attach a straight bar to a low pulley and stand one step back with elbows pinned to your sides.',
      'Curl the bar up toward your upper chest while squeezing the biceps firmly at the top.',
      'Lower cleanly back down while keeping your torso completely still.',
    ],
    tips: 'Unlike free weights, cable tension stays strong even at the top contraction.',
  },

  // Tricep Machines (2)
  {
    id: 'machine_tricep_dip',
    name: 'Seated Tricep Dip Machine',
    muscleGroup: 'Triceps',
    secondaryMuscles: ['Chest', 'Anterior Deltoids'],
    equipment: 'Seated Dip Machine',
    difficulty: 'Beginner',
    imageUrl: CHEST_DIP_IMAGE,
    highlightRegions: ['triceps', 'chest'],
    instructions: [
      'Fasten the lap belt if available, stay upright, and grip the handles closely beside your hips.',
      'Drive the handles downward until your arms straighten cleanly.',
      'Allow elbows to bend smoothly back up to ~90 degrees under strict control.',
    ],
    tips: 'Staying upright keeps the focus on your triceps instead of shifting load to your chest.',
  },
  {
    id: 'machine_tricep_extension',
    name: 'Machine Tricep Extension',
    muscleGroup: 'Triceps',
    secondaryMuscles: ['Anconeus'],
    equipment: 'Tricep Extension Machine',
    difficulty: 'Beginner',
    imageUrl: TRICEP_PUSHDOWN_IMAGE,
    highlightRegions: ['triceps'],
    instructions: [
      'Seat yourself so the backs of your upper arms sit firmly against the angled armrest pad.',
      'Align your elbows with the machine hinge and press the handles forward and down.',
      'Squeeze at full extension, then bend slowly back under continuous tension.',
    ],
    tips: 'Keep shoulders relaxed and pinned so only your elbows hinge.',
  },

  // Leg Machines (5)
  {
    id: 'leg_extension_machine',
    name: 'Leg Extension Machine',
    muscleGroup: 'Legs',
    secondaryMuscles: ['Quadriceps'],
    equipment: 'Leg Extension Machine',
    difficulty: 'Beginner',
    imageUrl: MACHINE_LEG_EXTENSION_IMAGE,
    highlightRegions: ['legs'],
    instructions: [
      'Sit firmly back against the pad and align your knee joint with the machine pivot axis.',
      'Set the lower shin pad right above your ankles and grip the side handles tightly.',
      'Extend your legs smoothly upward, squeeze your quads hard for 1 second, and lower slowly.',
    ],
    tips: 'Keep your hips glued to the seat so momentum does not take over the rep.',
  },
  {
    id: 'lying_leg_curl_machine',
    name: 'Lying Leg Curl Machine',
    muscleGroup: 'Legs',
    secondaryMuscles: ['Hamstrings', 'Calves'],
    equipment: 'Lying Hamstring Curl Machine',
    difficulty: 'Beginner',
    imageUrl: MACHINE_LEG_CURL_IMAGE,
    highlightRegions: ['legs'],
    instructions: [
      'Lie face down with knees just off the edge of the bench pad and roller above your heels.',
      'Grip the support handles firmly and keep your hips pressed down flat into the pad.',
      'Curl both heels smoothly toward your glutes, pause briefly, and lower with control.',
    ],
    tips: 'Avoid lifting your hips up off the bench as the weight gets heavier.',
  },
  {
    id: 'hack_squat_machine',
    name: 'Hack Squat Machine',
    muscleGroup: 'Legs',
    secondaryMuscles: ['Quadriceps', 'Glutes'],
    equipment: '45° Hack Squat Machine',
    difficulty: 'Intermediate',
    imageUrl: MACHINE_HACK_SQUAT_IMAGE,
    highlightRegions: ['legs'],
    instructions: [
      'Rest your back and shoulders securely against the pads and place feet shoulder-width on the plate.',
      'Disengage the safety handles, brace your core, and lower smoothly until thighs hit parallel or deeper.',
      'Drive powerfully through your mid-foot back up, stopping just short of hard knee lockout.',
    ],
    tips: 'Place feet slightly lower on the platform for extra quad emphasis.',
  },
  {
    id: 'smith_machine_squat',
    name: 'Smith Machine Squat',
    muscleGroup: 'Legs',
    secondaryMuscles: ['Glutes', 'Quadriceps', 'Core'],
    equipment: 'Smith Machine',
    difficulty: 'Beginner',
    imageUrl: MACHINE_SMITH_SQUAT_IMAGE,
    highlightRegions: ['legs', 'abs'],
    instructions: [
      'Set the safety catches just below your bottom squat depth and position the bar across your upper back.',
      'Step your feet slightly forward of the bar path, rotate to unhook, and brace your core.',
      'Squat down smoothly keeping your torso upright, then drive straight back up and re-rack securely.',
    ],
    tips: 'Always set the mechanical safety stoppers before loading heavy plates.',
  },
  {
    id: 'hip_abduction_machine',
    name: 'Hip Abduction Machine',
    muscleGroup: 'Legs',
    secondaryMuscles: ['Glute Medius', 'Outer Thighs'],
    equipment: 'Seated Hip Abduction Machine',
    difficulty: 'Beginner',
    imageUrl: MACHINE_LEG_EXTENSION_IMAGE,
    highlightRegions: ['legs'],
    instructions: [
      'Sit tall with outer knees resting comfortably against the inner side pads.',
      'Push both knees smoothly outward against the resistance until you feel a strong outer-glute squeeze.',
      'Return slowly under control without letting the weight stack slam shut.',
    ],
    tips: 'Slight forward torso lean shifts even more engagement into the glute fibers.',
  },

  // Ab Machines (2)
  {
    id: 'ab_crunch_machine',
    name: 'Seated Ab Crunch Machine',
    muscleGroup: 'Abs',
    secondaryMuscles: ['Obliques'],
    equipment: 'Ab Crunch Machine',
    difficulty: 'Beginner',
    imageUrl: MACHINE_AB_CRUNCH_IMAGE,
    highlightRegions: ['abs'],
    instructions: [
      'Sit tall with feet secured under the lower rollers and grip the chest pad handles.',
      'Exhale as you curl your ribcage down toward your pelvis using your abdominals.',
      'Pause at peak contraction, then return slowly while keeping core tension active.',
    ],
    tips: 'Avoid pulling down with your arms—think about rounding your upper spine.',
  },
  {
    id: 'captains_chair_leg_raise',
    name: 'Captain’s Chair Knee Raise',
    muscleGroup: 'Abs',
    secondaryMuscles: ['Hip Flexors', 'Obliques'],
    equipment: "Captain's Chair Machine",
    difficulty: 'Beginner',
    imageUrl: CORE_ABS_IMAGE,
    highlightRegions: ['abs'],
    instructions: [
      'Press your back firmly into the upright pad and brace forearms on the armrests.',
      'Exhale and curl your knees upward past hip height by tucking your pelvis under.',
      'Lower slowly back down without swinging your legs.',
    ],
    tips: 'Progress to straight-leg raises once 15 clean bent-knee reps feel easy.',
  },

  // Full Body / Cardio Machines (2)
  {
    id: 'rowing_machine',
    name: 'Indoor Rowing Machine',
    muscleGroup: 'Full Body',
    secondaryMuscles: ['Legs', 'Back', 'Core', 'Conditioning'],
    equipment: 'Rowing Machine Ergometer',
    difficulty: 'Beginner',
    imageUrl: MACHINE_ROWING_ERG_IMAGE,
    highlightRegions: ['legs', 'back', 'abs'],
    instructions: [
      'Strap feet securely, sit tall with shins vertical, and grab the handle with straight arms.',
      'Initiate the drive by pushing powerfully with your legs, then lean back slightly and pull the handle to your lower ribs.',
      'Reverse smoothly: arms out, hinge forward, then bend knees back to the catch.',
    ],
    tips: 'Generate roughly 60% of each stroke’s power from your legs, not your arms.',
  },
  {
    id: 'stair_climber_machine',
    name: 'Stair Climber Machine',
    muscleGroup: 'Full Body',
    secondaryMuscles: ['Glutes', 'Quadriceps', 'Calves', 'Conditioning'],
    equipment: 'StairMill Cardio Machine',
    difficulty: 'Beginner',
    imageUrl: MACHINE_HACK_SQUAT_IMAGE,
    highlightRegions: ['legs', 'abs'],
    instructions: [
      'Step onto the revolving stairs, choose a steady pace, and keep your posture tall.',
      'Rest fingertips lightly on the rails for balance without leaning your body weight onto them.',
      'Take full, deliberate heel-to-toe steps for consistent glute and quad activation.',
    ],
    tips: 'Skip every other step at a slower speed to increase glute recruitment.',
  },
];

export const FEATURED_WORKOUT_PROGRAMS: FeaturedWorkoutProgram[] = [
  {
    id: 'prog_push_power',
    title: 'Push Day Power',
    subtitle: 'Chest, shoulders & triceps strength hypertrophy',
    focusMuscle: 'Chest',
    estimatedMinutes: 50,
    difficulty: 'Intermediate',
    imageUrl: BENCH_PRESS_IMAGE,
    exercises: [
      { exerciseId: 'barbell_bench_press', exerciseName: 'Barbell Bench Press', muscleGroup: 'Chest', targetSets: 4, targetReps: 8, restSeconds: 120 },
      { exerciseId: 'incline_dumbbell_press', exerciseName: 'Incline Dumbbell Press', muscleGroup: 'Chest', targetSets: 3, targetReps: 10, restSeconds: 90 },
      { exerciseId: 'overhead_barbell_press', exerciseName: 'Overhead Barbell Press', muscleGroup: 'Shoulders', targetSets: 3, targetReps: 8, restSeconds: 90 },
      { exerciseId: 'dumbbell_lateral_raise', exerciseName: 'Dumbbell Lateral Raise', muscleGroup: 'Shoulders', targetSets: 3, targetReps: 15, restSeconds: 60 },
      { exerciseId: 'rope_tricep_pushdown', exerciseName: 'Cable Rope Pushdown', muscleGroup: 'Triceps', targetSets: 3, targetReps: 12, restSeconds: 60 },
    ],
  },
  {
    id: 'prog_pull_hypertrophy',
    title: 'Pull Day Hypertrophy',
    subtitle: 'Thick back, rear delts & bicep peak builders',
    focusMuscle: 'Back',
    estimatedMinutes: 55,
    difficulty: 'Intermediate',
    imageUrl: BARBELL_ROW_IMAGE,
    exercises: [
      { exerciseId: 'barbell_bent_over_row', exerciseName: 'Barbell Bent-Over Row', muscleGroup: 'Back', targetSets: 4, targetReps: 8, restSeconds: 120 },
      { exerciseId: 'lat_pulldown', exerciseName: 'Wide-Grip Lat Pulldown', muscleGroup: 'Back', targetSets: 3, targetReps: 10, restSeconds: 90 },
      { exerciseId: 'seated_cable_row', exerciseName: 'Seated Cable Row', muscleGroup: 'Back', targetSets: 3, targetReps: 12, restSeconds: 75 },
      { exerciseId: 'face_pull', exerciseName: 'Rope Face Pull', muscleGroup: 'Shoulders', targetSets: 3, targetReps: 15, restSeconds: 60 },
      { exerciseId: 'ez_bar_curl', exerciseName: 'EZ-Bar Bicep Curl', muscleGroup: 'Biceps', targetSets: 3, targetReps: 10, restSeconds: 60 },
    ],
  },
  {
    id: 'prog_leg_foundation',
    title: 'Leg Day Foundation',
    subtitle: 'Quads, posterior chain, glutes & calf power',
    focusMuscle: 'Legs',
    estimatedMinutes: 60,
    difficulty: 'Intermediate',
    imageUrl: BACK_SQUAT_IMAGE,
    exercises: [
      { exerciseId: 'barbell_back_squat', exerciseName: 'Barbell Back Squat', muscleGroup: 'Legs', targetSets: 4, targetReps: 6, restSeconds: 150 },
      { exerciseId: 'romanian_deadlift', exerciseName: 'Romanian Deadlift', muscleGroup: 'Legs', targetSets: 3, targetReps: 8, restSeconds: 120 },
      { exerciseId: 'bulgarian_split_squat', exerciseName: 'Bulgarian Split Squat', muscleGroup: 'Legs', targetSets: 3, targetReps: 10, restSeconds: 90 },
      { exerciseId: 'barbell_hip_thrust', exerciseName: 'Barbell Hip Thrust', muscleGroup: 'Legs', targetSets: 3, targetReps: 10, restSeconds: 90 },
      { exerciseId: 'standing_calf_raise', exerciseName: 'Standing Calf Raise', muscleGroup: 'Legs', targetSets: 4, targetReps: 15, restSeconds: 60 },
    ],
  },
  {
    id: 'prog_arms_sculpt',
    title: 'Shoulders & Arms Sculpt',
    subtitle: 'High-volume upper-arm & capped shoulder pump',
    focusMuscle: 'Biceps',
    estimatedMinutes: 45,
    difficulty: 'Beginner',
    imageUrl: BICEP_CURL_IMAGE,
    exercises: [
      { exerciseId: 'arnold_press', exerciseName: 'Seated Arnold Press', muscleGroup: 'Shoulders', targetSets: 3, targetReps: 10, restSeconds: 90 },
      { exerciseId: 'dumbbell_lateral_raise', exerciseName: 'Dumbbell Lateral Raise', muscleGroup: 'Shoulders', targetSets: 4, targetReps: 15, restSeconds: 60 },
      { exerciseId: 'incline_dumbbell_curl', exerciseName: 'Incline Dumbbell Curl', muscleGroup: 'Biceps', targetSets: 3, targetReps: 12, restSeconds: 60 },
      { exerciseId: 'hammer_curl', exerciseName: 'Dumbbell Hammer Curl', muscleGroup: 'Biceps', targetSets: 3, targetReps: 12, restSeconds: 60 },
      { exerciseId: 'skull_crusher', exerciseName: 'EZ-Bar Skull Crusher', muscleGroup: 'Triceps', targetSets: 3, targetReps: 10, restSeconds: 75 },
      { exerciseId: 'overhead_tricep_extension', exerciseName: 'Overhead Cable Extension', muscleGroup: 'Triceps', targetSets: 3, targetReps: 12, restSeconds: 60 },
    ],
  },
  {
    id: 'prog_core_shred',
    title: 'Core & Abs Finisher',
    subtitle: 'Anti-extension & rotational core conditioning',
    focusMuscle: 'Abs',
    estimatedMinutes: 25,
    difficulty: 'Beginner',
    imageUrl: CORE_ABS_IMAGE,
    exercises: [
      { exerciseId: 'hanging_leg_raise', exerciseName: 'Hanging Leg Raise', muscleGroup: 'Abs', targetSets: 3, targetReps: 12, restSeconds: 60 },
      { exerciseId: 'weighted_cable_crunch', exerciseName: 'Kneeling Cable Crunch', muscleGroup: 'Abs', targetSets: 3, targetReps: 15, restSeconds: 45 },
      { exerciseId: 'cable_woodchopper', exerciseName: 'Cable Woodchopper', muscleGroup: 'Abs', targetSets: 3, targetReps: 12, restSeconds: 45 },
      { exerciseId: 'ab_wheel_rollout', exerciseName: 'Ab Wheel Rollout', muscleGroup: 'Abs', targetSets: 3, targetReps: 10, restSeconds: 60 },
    ],
  },
  {
    id: 'prog_full_metcon',
    title: 'Full Body Conditioning',
    subtitle: 'Explosive barbell & kettlebell athletic circuit',
    focusMuscle: 'Full Body',
    estimatedMinutes: 40,
    difficulty: 'Advanced',
    imageUrl: KETTLEBELL_FULLBODY_IMAGE,
    exercises: [
      { exerciseId: 'conventional_deadlift', exerciseName: 'Conventional Deadlift', muscleGroup: 'Full Body', targetSets: 3, targetReps: 5, restSeconds: 150 },
      { exerciseId: 'barbell_clean_and_press', exerciseName: 'Barbell Clean & Press', muscleGroup: 'Full Body', targetSets: 3, targetReps: 6, restSeconds: 120 },
      { exerciseId: 'kettlebell_swing', exerciseName: 'Kettlebell Swing', muscleGroup: 'Full Body', targetSets: 4, targetReps: 15, restSeconds: 60 },
      { exerciseId: 'dumbbell_thruster', exerciseName: 'Dumbbell Thruster', muscleGroup: 'Full Body', targetSets: 3, targetReps: 10, restSeconds: 75 },
      { exerciseId: 'farmers_walk', exerciseName: 'Heavy Farmer’s Walk', muscleGroup: 'Full Body', targetSets: 3, targetReps: 30, restSeconds: 60 },
    ],
  },
  {
    id: 'prog_machine_full_body',
    title: 'Machine Full-Body Circuit',
    subtitle: 'Low-impact strength machines for total body hypertrophy',
    focusMuscle: 'Full Body',
    estimatedMinutes: 50,
    difficulty: 'Beginner',
    imageUrl: MACHINE_CHEST_PRESS_IMAGE,
    exercises: [
      { exerciseId: 'machine_chest_press', exerciseName: 'Seated Chest Press Machine', muscleGroup: 'Chest', targetSets: 3, targetReps: 10, restSeconds: 90 },
      { exerciseId: 'chest_supported_machine_row', exerciseName: 'Chest-Supported Machine Row', muscleGroup: 'Back', targetSets: 3, targetReps: 10, restSeconds: 90 },
      { exerciseId: 'machine_shoulder_press', exerciseName: 'Seated Machine Shoulder Press', muscleGroup: 'Shoulders', targetSets: 3, targetReps: 10, restSeconds: 75 },
      { exerciseId: 'leg_extension_machine', exerciseName: 'Leg Extension Machine', muscleGroup: 'Legs', targetSets: 3, targetReps: 12, restSeconds: 60 },
      { exerciseId: 'lying_leg_curl_machine', exerciseName: 'Lying Leg Curl Machine', muscleGroup: 'Legs', targetSets: 3, targetReps: 12, restSeconds: 60 },
      { exerciseId: 'ab_crunch_machine', exerciseName: 'Seated Ab Crunch Machine', muscleGroup: 'Abs', targetSets: 3, targetReps: 15, restSeconds: 45 },
    ],
  },
];

// Verified real YouTube tutorial video IDs (checked via YouTube oEmbed)
export const EXERCISE_VIDEO_IDS: Record<string, string> = {
  barbell_bench_press: 'rT7DgCr-3pg',
  incline_dumbbell_press: 'TThwNhMVspk',
  cable_chest_fly: '8Um35Es-ROE',
  weighted_chest_dip: 'sM6XUdt1rm4',
  dumbbell_chest_fly: 'eozdVDA78K0',
  decline_push_up: 'dcV-ATSeryA',
  barbell_bent_over_row: '9efgcAjQe7E',
  pull_up: 'eGo4IYlbE5g',
  lat_pulldown: 'CAwf7n6Luuc',
  seated_cable_row: '7o2oolbmzeI',
  single_arm_dumbbell_row: 'pYcpY20QaE8',
  t_bar_row: 'ABosC7vpbg8',
  overhead_barbell_press: '2yjwXTZQDDI',
  dumbbell_lateral_raise: '3VcKaXpzqRo',
  face_pull: 'IeOqdw9WI90',
  arnold_press: 'Tux8PGVa9wQ',
  cable_rear_delt_fly: 'FeERX9UwspY',
  dumbbell_front_raise: '-t7fuZ0KhDA',
  ez_bar_curl: 'zG2xJ0Q5QtI',
  incline_dumbbell_curl: 'soxrZlIl35U',
  hammer_curl: '8XLxfXROrTo',
  preacher_curl: '7ixqAPO6JvU',
  concentration_curl: 'Jvj2wV0vOYU',
  cable_rope_hammer_curl: 'YC9QZiti-40',
  rope_tricep_pushdown: '1FoWlRS2Edc',
  skull_crusher: 'zR9gty7LUxE',
  overhead_tricep_extension: '9Ark9S11uXw',
  close_grip_bench: 'UYJsFzqdgK4',
  dumbbell_tricep_kickback: '6SS6K3lAwZ8',
  weighted_bench_dip: '4ua3MzaU0QU',
  barbell_back_squat: '1oed-UmAxFs',
  romanian_deadlift: 'JCXUYuzwNrM',
  leg_press: 'IZxyjW7MPJQ',
  bulgarian_split_squat: 'or1frhkjBDc',
  standing_calf_raise: 'sNqa1ad2qIQ',
  barbell_hip_thrust: 'W86oVlnLqY4',
  hanging_leg_raise: 'Pr1ieGZ5atk',
  cable_woodchopper: '90Qh5XG6mqs',
  ab_wheel_rollout: 'A3uK5TPzHq8',
  weighted_cable_crunch: 'dkGwcfo9zto',
  decline_weighted_crunch: 'xfNAzPwNRqw',
  forearm_plank_hold: 'v25dawSzRTM',
  conventional_deadlift: 'n454SpMZRt8',
  kettlebell_swing: 'SR_4kUbkEaw',
  farmers_walk: '1uOs1hP3u4A',
  barbell_clean_and_press: '5vVSGITznQk',
  dumbbell_thruster: 'qnOikHllwWc',
  burpee_box_jump: 'HWkusQYVQAo',
  smith_machine_squat: 'AHnX-aimA4E',
};

export const EXERCISES_LIBRARY: ExerciseDefinition[] = RAW_EXERCISES_LIBRARY.map((ex) => {
  const videoId = EXERCISE_VIDEO_IDS[ex.id];
  return {
    ...ex,
    videoId,
    videoUrl: videoId ? `https://www.youtube.com/watch?v=${videoId}` : undefined,
  };
});

export function extractYouTubeVideoId(urlOrId?: string | null): string | null {
  if (!urlOrId) return null;
  const trimmed = urlOrId.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match =
    trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/) ||
    trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/) ||
    trimmed.match(/youtube(?:-nocookie)?\.com\/embed\/([a-zA-Z0-9_-]{11})/) ||
    trimmed.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

export function getExerciseVideoId(
  exerciseId: string,
  library: ExerciseDefinition[] = EXERCISES_LIBRARY
): string | null {
  if (EXERCISE_VIDEO_IDS[exerciseId]) return EXERCISE_VIDEO_IDS[exerciseId];
  const matched = library.find((ex) => ex.id === exerciseId);
  return extractYouTubeVideoId(matched?.videoId || matched?.videoUrl);
}

export function getExerciseVideoUrl(
  exerciseId: string,
  exerciseName?: string,
  library: ExerciseDefinition[] = EXERCISES_LIBRARY
): string {
  const videoId = getExerciseVideoId(exerciseId, library);
  if (videoId) return `https://www.youtube.com/watch?v=${videoId}`;
  const query = encodeURIComponent(`how to do ${exerciseName || exerciseId.replace(/_/g, ' ')} proper form`);
  return `https://www.youtube.com/results?search_query=${query}`;
}

export function getYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&autoplay=1`;
}

export function getExercisePhotoUrl(
  exerciseId: string,
  muscleGroup?: MuscleGroup,
  library: ExerciseDefinition[] = EXERCISES_LIBRARY
): string {
  const matched = library.find((ex) => ex.id === exerciseId);
  if (matched?.imageUrl) return matched.imageUrl;
  if (muscleGroup && MUSCLE_DEFAULT_IMAGE[muscleGroup]) return MUSCLE_DEFAULT_IMAGE[muscleGroup];
  return HERO_ARENA_IMAGE;
}

export const ACHIEVEMENTS_CATALOG: AchievementDefinition[] = [
  {
    id: 'first_session',
    title: 'First Rep Logged',
    description: 'Complete and save your very first gym workout on GymMate.',
    category: 'consistency',
    xpReward: 100,
    targetValue: 1,
    metricKey: 'totalWorkouts',
  },
  {
    id: 'ten_workouts',
    title: 'Dedicated Lifter',
    description: 'Complete 10 recorded workout sessions.',
    category: 'consistency',
    xpReward: 250,
    targetValue: 10,
    metricKey: 'totalWorkouts',
  },
  {
    id: 'fifty_workouts',
    title: 'Century in Progress',
    description: 'Complete 50 recorded workout sessions.',
    category: 'consistency',
    xpReward: 750,
    targetValue: 50,
    metricKey: 'totalWorkouts',
  },
  {
    id: 'streak_3',
    title: 'Momentum Builder',
    description: 'Maintain a 3-day workout consistency streak.',
    category: 'consistency',
    xpReward: 150,
    targetValue: 3,
    metricKey: 'currentStreak',
  },
  {
    id: 'streak_7',
    title: 'Seven-Day Habit',
    description: 'Log workouts across 7 consecutive training days.',
    category: 'consistency',
    xpReward: 400,
    targetValue: 7,
    metricKey: 'currentStreak',
  },
  {
    id: 'volume_10k',
    title: 'Ten-Ton Club',
    description: 'Accumulate 10,000 kg in total lifetime training volume.',
    category: 'volume',
    xpReward: 250,
    targetValue: 10000,
    metricKey: 'totalVolume',
  },
  {
    id: 'volume_100k',
    title: 'Iron Titan',
    description: 'Accumulate 100,000 kg in total lifetime training volume.',
    category: 'volume',
    xpReward: 900,
    targetValue: 100000,
    metricKey: 'totalVolume',
  },
  {
    id: 'first_pr',
    title: 'Personal Best',
    description: 'Set a new Personal Record on any exercise.',
    category: 'strength',
    xpReward: 150,
    targetValue: 1,
    metricKey: 'prsCount',
  },
  {
    id: 'first_friend',
    title: 'Training Partner',
    description: 'Connect with your first gym friend on GymMate.',
    category: 'social',
    xpReward: 120,
    targetValue: 1,
    metricKey: 'friendsCount',
  },
  {
    id: 'first_competition',
    title: 'Arena Contender',
    description: 'Join or host your first fitness competition.',
    category: 'competition',
    xpReward: 200,
    targetValue: 1,
    metricKey: 'competitionsJoined',
  },
];

export const AVATAR_PRESETS = [
  { id: 'cobalt', label: 'Cobalt Plate', bg: 'from-blue-600 to-indigo-700', code: 'CP' },
  { id: 'steel', label: 'Brushed Steel', bg: 'from-slate-600 to-slate-800', code: 'BS' },
  { id: 'emerald', label: 'Endurance Pulse', bg: 'from-emerald-600 to-teal-700', code: 'EP' },
  { id: 'amber', label: 'Gold Medal', bg: 'from-amber-500 to-orange-600', code: 'GM' },
  { id: 'crimson', label: 'Power Red', bg: 'from-rose-600 to-red-700', code: 'PR' },
  { id: 'cyan', label: 'Electric Arc', bg: 'from-cyan-500 to-blue-700', code: 'EA' },
];
