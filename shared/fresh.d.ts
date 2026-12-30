export interface Fresh {
  game: string;
  isNew: boolean;
  more: number;
  changed: number;
}
export function fresh(before: unknown, now: unknown): { news: Fresh[]; next: object };
