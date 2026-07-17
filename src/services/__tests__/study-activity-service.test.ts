import type { StudyRecordRepository } from '@/domain/repositories';
import type { RecordSummary } from '@/domain/types';
import { StudyActivityService, type StudyClock } from '@/services/study-activity-service';

const emptySummary: RecordSummary = {
  streakDays: 0,
  totalStudySeconds: 0,
  completedGenres: 0,
  totalGenres: 0,
  remainingGenres: 0,
  completionRate: 0,
  uncertainWords: 0,
  difficultWords: 0,
  completedPreview: [],
};

function setup(wall: number) {
  let monotonic = 0;
  let wallNow = wall;
  const addActiveSeconds = jest.fn<ReturnType<StudyRecordRepository['addActiveSeconds']>, Parameters<StudyRecordRepository['addActiveSeconds']>>().mockResolvedValue(undefined);
  const repository: StudyRecordRepository = { getSummary: async () => emptySummary, addActiveSeconds };
  const clock: StudyClock = { wallNow: () => wallNow, monotonicNow: () => monotonic };
  const service = new StudyActivityService(repository, jest.fn(), clock, false);
  return {
    service,
    addActiveSeconds,
    advance(milliseconds: number) {
      monotonic += milliseconds;
      wallNow += milliseconds;
    },
  };
}

describe('StudyActivityService', () => {
  it('stops counting 60 seconds after the final interaction', async () => {
    const test = setup(new Date(2026, 6, 16, 12).getTime());
    test.service.setRouteEligible(true);
    test.advance(75_000);
    await test.service.flush();
    expect(test.addActiveSeconds).toHaveBeenCalledWith(expect.objectContaining({ seconds: 60, localDate: '2026-07-16' }));
  });

  it('splits persisted time at the local date boundary', async () => {
    const test = setup(new Date(2026, 6, 16, 23, 59, 55).getTime());
    test.service.setRouteEligible(true);
    test.advance(10_000);
    await test.service.flush();
    expect(test.addActiveSeconds).toHaveBeenNthCalledWith(1, expect.objectContaining({ localDate: '2026-07-16', seconds: 5 }));
    expect(test.addActiveSeconds).toHaveBeenNthCalledWith(2, expect.objectContaining({ localDate: '2026-07-17', seconds: 5 }));
  });
});
