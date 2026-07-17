export function localDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function calculateStreak(
  rows: readonly { local_date: string; active_seconds: number }[],
  today = new Date(),
) {
  const learned = new Set(rows.filter((row) => row.active_seconds >= 60).map((row) => row.local_date));
  const cursor = new Date(today);
  if (!learned.has(localDateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (learned.has(localDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function completionMetrics(completed: number, total: number) {
  const safeTotal = Math.max(0, total);
  const safeCompleted = Math.min(Math.max(0, completed), safeTotal);
  return {
    remaining: safeTotal - safeCompleted,
    rate: safeTotal === 0 ? 0 : Math.round((safeCompleted / safeTotal) * 100),
  };
}
