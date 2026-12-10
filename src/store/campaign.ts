import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { campaign, MAX_HP } from '../data/campaign';

type Run = {
  started: boolean; saved: boolean; finished: boolean; level: number; attempt: number;
  hp: number; xp: number; defeated: number; talents: string[]; notices: string[]; journal: boolean; debrief: boolean; paused: boolean;
  start(fresh: boolean): void; retry(): void; hurt(): void; defeat(xp: number): void;
  reachGate(): void; next(): void; setJournal(journal: boolean): void; setPaused(paused: boolean): void; menu(): void;
};

const encounter = { hp: MAX_HP, xp: 0, defeated: 0, notices: [] as string[], journal: false, debrief: false, paused: false };

export const useCampaign = create<Run>()(persist((set) => ({
  ...encounter, started: false, saved: false, finished: false, level: 0, attempt: 0, talents: [],
  start: (fresh) => set((s) => ({
    ...encounter, started: true, saved: true, attempt: s.attempt + 1,
    ...(fresh ? { level: 0, talents: [], finished: false } : s.debrief ? {
      debrief: true, defeated: campaign[s.level].enemies.length, xp: campaign[s.level].threshold,
    } : {}),
  })),
  retry: () => set((s) => ({ ...encounter, attempt: s.attempt + 1 })),
  hurt: () => set((s) => s.paused ? s : ({ hp: Math.max(0, s.hp - 1) })),
  defeat: (amount) => set((s) => {
    const level = campaign[s.level];
    if (s.paused || s.hp === 0 || s.defeated >= level.enemies.length) return s;
    const xp = s.xp + amount;
    const defeated = s.defeated + 1;
    const earned = [xp >= level.threshold ? level.talent : '', defeated === level.enemies.length ? level.reward : '']
      .filter(id => id && !s.talents.includes(id));
    return { xp, defeated, talents: [...s.talents, ...earned], notices: earned };
  }),
  reachGate: () => set((s) => !s.paused && s.defeated === campaign[s.level].enemies.length && s.hp > 0
    ? { debrief: true, journal: false, notices: [] } : s),
  next: () => set((s) => {
    if (!s.debrief || s.finished) return s;
    return s.level === campaign.length - 1 ? { finished: true, debrief: false } :
      { ...encounter, level: s.level + 1, attempt: s.attempt + 1 };
  }),
  setJournal: (journal) => set({ journal }),
  setPaused: (paused) => set((s) => !paused || (s.started && !s.finished && !s.journal && !s.debrief && s.hp > 0) ? { paused } : s),
  menu: () => set({ started: false, journal: false, paused: false }),
}), {
  name: 'sanyas-story-campaign',
  partialize: ({ saved, finished, level, talents, debrief }) => ({ saved, finished, level, talents, debrief }),
}));
