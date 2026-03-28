export const QUOTES = {
  homeScreen: [
    "No one is coming. This is on you.",
    "Discipline today decides your position tomorrow.",
    "You don't need motivation. You need follow-through.",
    "Your standards determine your outcome.",
    "The work waits whether you feel ready or not.",
    "Comfort explains your past. Discipline builds your future.",
  ],

  checklistBefore: [
    "These tasks won't do themselves.",
    "You chose these goals. Own them.",
    "Nothing here is impossible. It's just uncomfortable.",
    "Discipline starts before the first checkbox.",
    "This list is your responsibility, not a suggestion.",
  ],

  taskComplete: [
    "Work acknowledged. Continue.",
    "One task done. Stay focused.",
    "Progress is built quietly.",
    "That's how momentum starts.",
    "Don't stop here.",
  ],

  allTasksComplete: [
    "Discipline executed.",
    "You did what you said you would.",
    "This is what follow-through looks like.",
    "Perfect days are earned, not gifted.",
  ],

  missedTasks: [
    "Yesterday was a choice. So is today.",
    "You didn't fail. You opted out.",
    "The work didn't disappear. You did.",
    "Excuses don't reset streaks. Actions do.",
    "Discipline is rebuilt one decision at a time.",
  ],

  streakBreak: [
    "Streak broken. Rebuild it properly.",
    "Consistency was lost. Regain it.",
    "The streak ended. Your responsibility didn't.",
  ],

  levelUp: [
    "Progress acknowledged. Maintain it.",
    "You've earned this level. Keep proving it.",
  ],

  onboarding: [
    "No one is forcing you to be here.",
    "This only works if you're honest.",
    "You can quit anytime. Results require staying.",
    "Choose goals you're willing to face daily.",
  ],

  social: [
    "Someone here is doing the work today.",
    "They showed up. Did you?",
    "Accountability is uncomfortable. That's the point.",
    "Groups don't carry you. They expose you.",
  ],

  nutrition: [
    "Eat for your goals, not your mood.",
    "Every meal is a decision.",
  ],
};

export function getDailyQuote(): string {
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  );
  return QUOTES.homeScreen[dayOfYear % QUOTES.homeScreen.length];
}

export function getRandomQuote(category: keyof typeof QUOTES): string {
  const quotes = QUOTES[category];
  return quotes[Math.floor(Math.random() * quotes.length)];
}
