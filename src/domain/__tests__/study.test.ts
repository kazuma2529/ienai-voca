import { calculateStreak, completionMetrics, localDateKey } from '@/domain/study';

describe('study metrics', () => {
  it('counts a streak ending today', () => {
    const today = new Date(2026, 6, 16, 12);
    expect(calculateStreak([
      { local_date: '2026-07-16', active_seconds: 60 },
      { local_date: '2026-07-15', active_seconds: 120 },
      { local_date: '2026-07-14', active_seconds: 59 },
    ], today)).toBe(2);
  });

  it('keeps yesterday as a valid streak endpoint', () => {
    expect(calculateStreak([
      { local_date: '2026-07-15', active_seconds: 60 },
      { local_date: '2026-07-14', active_seconds: 60 },
    ], new Date(2026, 6, 16, 8))).toBe(2);
  });

  it('handles zero and clamps completion metrics', () => {
    expect(completionMetrics(0, 0)).toEqual({ remaining: 0, rate: 0 });
    expect(completionMetrics(3, 4)).toEqual({ remaining: 1, rate: 75 });
    expect(completionMetrics(9, 4)).toEqual({ remaining: 0, rate: 100 });
    expect(localDateKey(new Date(2026, 0, 2))).toBe('2026-01-02');
  });
});
