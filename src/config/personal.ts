/**
 * Personal touches. Edit anything in this file freely.
 * Changes show up as soon as you save (while `npm run dev` is running).
 */
export const personal = {
  herName: "Denissa",
  fromName: "Nafis",

  welcome: {
    heading: "Hi Denissa",
    message: [
      "I made this little place for you to practice.",
      "Take your time, do your best, and remember: whatever the score says, I'm already proud of you.",
      "You've got this!",
    ],
    signature: "Nafis",
    button: "Let's start",
  },

  /**
   * Encouraging lines on the results page. The first band whose `min` is
   * less than or equal to the score is used, so keep them sorted high → low.
   * For section practice the total-equivalent score is used (converted × 10).
   */
  cheers: [
    { min: 550, line: "WOW. Proud of you, superstar" },
    { min: 500, line: "Amazing work, Denissa! You're getting so close" },
    { min: 450, line: "Look at you improving! Proud of you" },
    { min: 0, line: "Every test makes you stronger. Keep going, Denissa" },
  ],
} as const;

export function cheerFor(score: number): string {
  return personal.cheers.find((c) => score >= c.min)?.line ?? personal.cheers[personal.cheers.length - 1].line;
}
