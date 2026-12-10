import { create } from 'zustand';
import { persist } from 'zustand/middleware';
type S = { started: boolean; zone: number; hp: number; dead: boolean; journal: boolean; toast: string | null;
  talents: string[]; cleared: number[]; hint: string;
  advance(): void; start(fresh: boolean): void; hurt(): void; retry(): void; unlock(id: string): void; clear(z: number): void;
  setJournal(b: boolean): void; closeToast(): void; say(h: string): void };
export const useGame = create<S>()(persist((set) => ({
  started: false, zone: 0, hp: 5, dead: false, journal: false, toast: null, talents: [], cleared: [], hint: '',
  start: (fresh) => set((s) => ({ started: true, hp: 5, dead: false, journal: false, toast: null,
    ...(fresh ? { zone: 0, talents: [], cleared: [] } : { zone: s.zone }) })),
  advance: () => set((s) => ({ zone: Math.min(4, s.zone + 1), hp: 5, hint: "", toast: null })),
  hurt: () => set((s) => ({ hp: Math.max(0, s.hp - 1), dead: s.hp - 1 <= 0 })),
  retry: () => set({ hp: 5, dead: false }),
  unlock: (id) => set((s) => (s.talents.includes(id) ? s : { talents: [...s.talents, id], toast: id })),
  clear: (z) => set((s) => (s.cleared.includes(z) ? s : { cleared: [...s.cleared, z] })),
  setJournal: (journal) => set({ journal }),
  closeToast: () => set({ toast: null }),
  say: (hint) => set({ hint }),
}), { name: 'sanyas-story', partialize: (s) => ({ zone: s.zone, talents: s.talents, cleared: s.cleared }) }));
