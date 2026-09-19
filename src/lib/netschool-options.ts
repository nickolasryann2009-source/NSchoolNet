import {
  CABLE_CATEGORIES,
  CABLE_CATEGORY_LABELS,
  type PatchPanel,
  type Rack,
  type Sector,
  type Switch,
} from "@/lib/netschool";

export const categoryOptions = CABLE_CATEGORIES.map((value) => ({
  value,
  label: CABLE_CATEGORY_LABELS[value],
}));

export function refOptions(rows: { id: string; code: string; name?: string | null }[]) {
  return rows.map((row) => ({
    value: row.id,
    label: row.name ? `${row.code} — ${row.name}` : row.code,
  }));
}

export function lookup<T extends { id: string }>(rows: T[]) {
  const map = new Map<string, T>();
  for (const row of rows) map.set(row.id, row);
  return map;
}

export type { PatchPanel, Rack, Sector, Switch };
