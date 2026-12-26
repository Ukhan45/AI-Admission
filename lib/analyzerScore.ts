// Fixed scoring rules: the same inputs always give the same scores.
// These are UniQuest's own general scales, not any university's criteria.

type Point = [value: number, score: number];

// Straight line between the two nearest points
function scale(value: number, points: Point[]): number {
  if (value <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x2, y2] = points[i];
    if (value <= x2) {
      const [x1, y1] = points[i - 1];
      return Math.round(y1 + ((value - x1) / (x2 - x1)) * (y2 - y1));
    }
  }
  return points[points.length - 1][1];
}

export function scoreProfile(gpa: number, ielts: number, budget: number) {
  const academics = scale(gpa, [[1.8, 20], [2.5, 50], [3.0, 70], [3.5, 85], [4.0, 98]]);
  const english = ielts > 0
    ? scale(ielts, [[4, 10], [5, 30], [5.5, 45], [6, 60], [6.5, 75], [7, 85], [8, 95], [9, 100]])
    : 40;
  const finance = scale(budget, [[300, 10], [600, 35], [900, 60], [1200, 80], [1600, 95]]);

  const breakdown = [
    { area: 'Academics', score: academics, reason: `Based on a GPA of ${gpa.toFixed(2)} out of 4.0.` },
    {
      area: 'English',
      score: english,
      reason: ielts > 0
        ? `Based on IELTS ${ielts}. Requirements differ by program, and many ask for 6.5 or higher.`
        : 'No IELTS score entered. Some programs accept a Medium of Instruction letter.',
    },
    { area: 'Finance', score: finance, reason: `Based on $${budget} a month on a general scale. Living costs differ by country and city.` },
  ];
  const overall = Math.min(Math.max(Math.round(academics * 0.5 + english * 0.25 + finance * 0.25), 5), 98);
  return { overall, breakdown };
}