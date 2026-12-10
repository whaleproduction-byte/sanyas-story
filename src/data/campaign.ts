import { zones } from './zones';

export type EnemyKind = 'undead' | 'mercenary' | 'python' | 'golem';

export const enemyTypes = {
  undead: { name: 'Падший воин', health: 2, xp: 20, speed: 73, range: 57, warning: 500, height: 108, width: 79 },
  mercenary: { name: 'Наёмник', health: 3, xp: 25, speed: 92, range: 64, warning: 520, height: 119, width: 87 },
  python: { name: 'Змей Python', health: 8, xp: 50, speed: 66, range: 123, warning: 750, height: 152, width: 145 },
  golem: { name: 'Голем SQL', health: 10, xp: 55, speed: 49, range: 101, warning: 850, height: 174, width: 134 },
} satisfies Record<EnemyKind, { name: string; health: number; xp: number; speed: number; range: number; warning: number; height: number; width: number }>;

const levels: { backdrop: string; enemies: EnemyKind[]; threshold: number; talent: string; reward: string; armor: string }[] = [
  { backdrop: 'hall', enemies: ['undead', 'undead', 'undead', 'undead'], threshold: 40, talent: 'mentor', reward: 'commander', armor: 'Кольчуга командира' },
  { backdrop: 'market', enemies: ['mercenary', 'undead', 'mercenary', 'mercenary'], threshold: 50, talent: 'negotiator', reward: 'pipeline', armor: 'Серебряный доспех' },
  { backdrop: 'library', enemies: ['undead', 'mercenary', 'python', 'golem'], threshold: 75, talent: 'risk', reward: 'sql', armor: 'Кованые латы' },
  { backdrop: 'forge', enemies: ['mercenary', 'undead', 'mercenary', 'undead', 'mercenary'], threshold: 60, talent: 'automation', reward: 'creator', armor: 'Клинок создателя' },
];

export const campaign = levels.map((level, index) => ({ ...zones[index], ...level }));
export const MAX_HP = 5;
