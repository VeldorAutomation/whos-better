export type GoalType =
  | 'pushups'
  | 'run'
  | 'walking'
  | 'gym'
  | 'calories'
  | 'protein'
  | 'track_meals'
  | 'avoid_junk'
  | 'no_smoking'
  | 'no_alcohol'
  | 'reading'
  | 'cold_shower'
  | 'journaling'
  | 'custom';

export type GoalCategory = 'physical' | 'nutrition' | 'discipline' | 'custom';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type ProofKind = 'screenshot' | 'photo' | 'video' | 'manual';

export type League =
  | 'Rookie'
  | 'Iron'
  | 'Bronze'
  | 'Silver'
  | 'Gold'
  | 'Platinum'
  | 'Onyx'
  | 'Titan';

export function calculateDifficulty(
  goalType: GoalType,
  targetValue: number
): { difficulty: Difficulty; baseXP: number } {
  switch (goalType) {
    case 'pushups':
      if (targetValue <= 20) return { difficulty: 'easy', baseXP: 15 };
      if (targetValue <= 50) return { difficulty: 'medium', baseXP: 25 };
      return { difficulty: 'hard', baseXP: 40 };

    case 'run':
      if (targetValue <= 2) return { difficulty: 'easy', baseXP: 15 };
      if (targetValue <= 5) return { difficulty: 'medium', baseXP: 25 };
      return { difficulty: 'hard', baseXP: 40 };

    case 'walking':
      if (targetValue <= 5000) return { difficulty: 'easy', baseXP: 10 };
      if (targetValue <= 10000) return { difficulty: 'medium', baseXP: 20 };
      return { difficulty: 'hard', baseXP: 30 };

    case 'gym':
      return { difficulty: 'medium', baseXP: 25 };

    case 'calories':
      if (targetValue <= 1800) return { difficulty: 'easy', baseXP: 10 };
      if (targetValue <= 2400) return { difficulty: 'medium', baseXP: 20 };
      return { difficulty: 'hard', baseXP: 35 };

    case 'protein':
      if (targetValue < 80) return { difficulty: 'easy', baseXP: 10 };
      if (targetValue <= 140) return { difficulty: 'medium', baseXP: 20 };
      return { difficulty: 'hard', baseXP: 35 };

    case 'track_meals':
      return { difficulty: 'medium', baseXP: 20 };

    case 'avoid_junk':
      return { difficulty: 'medium', baseXP: 20 };

    case 'no_smoking':
    case 'no_alcohol':
      return { difficulty: 'hard', baseXP: 30 };

    case 'reading':
      if (targetValue <= 10) return { difficulty: 'easy', baseXP: 10 };
      if (targetValue <= 20) return { difficulty: 'medium', baseXP: 20 };
      return { difficulty: 'hard', baseXP: 30 };

    case 'journaling':
      if (targetValue <= 5) return { difficulty: 'easy', baseXP: 10 };
      if (targetValue <= 10) return { difficulty: 'medium', baseXP: 20 };
      return { difficulty: 'hard', baseXP: 30 };

    case 'cold_shower':
      return { difficulty: 'hard', baseXP: 25 };

    case 'custom':
      return { difficulty: 'medium', baseXP: 20 };

    default:
      return { difficulty: 'medium', baseXP: 20 };
  }
}

export function calculateProofBonus(proofKind: ProofKind): number {
  switch (proofKind) {
    case 'screenshot':
      return 5;
    case 'photo':
      return 8;
    case 'video':
      return 15;
    case 'manual':
      return 0;
    default:
      return 0;
  }
}

export function calculateStreakBoost(streakDays: number): number {
  if (streakDays >= 14) return 20;
  if (streakDays >= 7) return 10;
  return 0;
}

export function calculateFinalXP(
  baseXP: number,
  proofKind: ProofKind,
  streakBoost: number,
  isPremium: boolean = false
): number {
  let xp = baseXP;

  if (proofKind === 'manual') {
    xp = baseXP * 0.4;
  } else {
    xp += calculateProofBonus(proofKind);
  }

  let totalBoost = streakBoost;

  if (isPremium) {
    totalBoost += 20;
  }

  const multiplier = 1 + totalBoost / 100;
  return Math.round(xp * multiplier);
}

export function calculateLevelFromXP(totalXP: number): number {
  let level = 1;
  let xpNeeded = 0;

  while (xpNeeded <= totalXP) {
    level++;
    xpNeeded += 100 * level * level;
  }

  return level - 1;
}

export function calculateXPForNextLevel(currentLevel: number): number {
  return 100 * (currentLevel + 1) * (currentLevel + 1);
}

export function calculateLeague(level: number): League {
  if (level >= 40) return 'Titan';
  if (level >= 30) return 'Onyx';
  if (level >= 20) return 'Platinum';
  if (level >= 15) return 'Gold';
  if (level >= 10) return 'Silver';
  if (level >= 6) return 'Bronze';
  if (level >= 3) return 'Iron';
  return 'Rookie';
}

export const FLAME_BONUS_XP = 20;
