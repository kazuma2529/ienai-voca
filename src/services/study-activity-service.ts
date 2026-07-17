import type { StudyRecordRepository } from '@/domain/repositories';
import { localDateKey } from '@/domain/study';

const IDLE_LIMIT_MS = 60_000;
const FLUSH_INTERVAL_MS = 10_000;

export type StudyClock = {
  wallNow: () => number;
  monotonicNow: () => number;
};

const systemClock: StudyClock = {
  wallNow: () => Date.now(),
  monotonicNow: () => globalThis.performance?.now() ?? Date.now(),
};

function splitAtLocalDateBoundaries(start: number, end: number) {
  const segments: { start: number; end: number; localDate: string }[] = [];
  let cursor = start;
  while (cursor < end) {
    const nextMidnight = new Date(cursor);
    nextMidnight.setHours(24, 0, 0, 0);
    const segmentEnd = Math.min(nextMidnight.getTime(), end);
    segments.push({ start: cursor, end: segmentEnd, localDate: localDateKey(new Date(cursor)) });
    cursor = segmentEnd;
  }
  return segments;
}

export class StudyActivityService {
  private routeEligible = false;
  private appActive = true;
  private lastActivityAt = -1;
  private lastFlushAt = -1;
  private lastFlushWallAt = -1;
  private writeQueue = Promise.resolve();
  private readonly timer: ReturnType<typeof setInterval> | undefined;

  constructor(
    private readonly repository: StudyRecordRepository,
    private readonly onPersisted: () => void,
    private readonly clock: StudyClock = systemClock,
    scheduleTimer = true,
  ) {
    this.timer = scheduleTimer ? setInterval(() => void this.flush(), FLUSH_INTERVAL_MS) : undefined;
  }

  setRouteEligible(eligible: boolean) {
    if (this.routeEligible === eligible) return;
    if (!eligible) void this.flush();
    this.routeEligible = eligible;
    if (eligible) this.markActivity();
  }

  setAppActive(active: boolean) {
    if (this.appActive === active) return;
    if (!active) void this.flush();
    this.appActive = active;
    if (!active) {
      this.lastActivityAt = -1;
      this.lastFlushAt = -1;
      this.lastFlushWallAt = -1;
    }
  }

  markActivity() {
    if (!this.routeEligible || !this.appActive) return;
    const now = this.clock.monotonicNow();
    if (this.lastActivityAt < 0 || now - this.lastActivityAt >= IDLE_LIMIT_MS) {
      this.lastFlushAt = now;
      this.lastFlushWallAt = this.clock.wallNow();
    }
    this.lastActivityAt = now;
  }

  async flush() {
    if (this.lastActivityAt < 0 || this.lastFlushAt < 0 || this.lastFlushWallAt < 0) return;
    const end = Math.min(this.clock.monotonicNow(), this.lastActivityAt + IDLE_LIMIT_MS);
    if (end <= this.lastFlushAt) return;
    const elapsed = end - this.lastFlushAt;
    const wallStart = this.lastFlushWallAt;
    const wallEnd = wallStart + elapsed;
    this.lastFlushAt = end;
    this.lastFlushWallAt = wallEnd;
    let remainingSeconds = Math.floor(elapsed / 1000);
    if (remainingSeconds <= 0) return;
    const segments = splitAtLocalDateBoundaries(wallStart, wallEnd);
    this.writeQueue = this.writeQueue.then(async () => {
      for (let index = 0; index < segments.length; index += 1) {
        const segment = segments[index];
        if (!segment) continue;
        const seconds = index === segments.length - 1
          ? remainingSeconds
          : Math.min(Math.floor((segment.end - segment.start) / 1000), remainingSeconds);
        remainingSeconds -= seconds;
        if (seconds <= 0) continue;
        await this.repository.addActiveSeconds({
          localDate: segment.localDate,
          seconds,
          startedAtUtc: new Date(segment.start).toISOString(),
          endedAtUtc: new Date(segment.end).toISOString(),
        });
      }
      this.onPersisted();
    });
    await this.writeQueue;
  }

  dispose() {
    if (this.timer) clearInterval(this.timer);
    void this.flush();
  }
}
