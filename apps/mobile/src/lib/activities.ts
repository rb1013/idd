import { supabase } from './supabase';

// Daily activities a guardian can pick (Activities tile) — managed by admins in the database
// (table activity_presets, migration 106; admin page Metadata → Daily Activities). Replaces the list
// that used to be hard-coded in lib/activityPresets.ts.
//
// Guardians' selections (guardian_activities.preset_key) store the activity's `key`:
//   - hidden by an admin (is_active = false): no longer offered in the grid, but guardians who
//     already picked it keep it (shown as "Not Active" in their grid) until they untick it;
//   - deleted by an admin: its key no longer matches any preset, so the app skips it everywhere.
// That's why both screens load ALL presets (shown and hidden), not just active ones.

export interface ActivityPreset {
  key: string;
  emoji: string;
  name: string;
  color: string;     // accent (hex)
  bgColor: string;   // tile background (hex)
  isActive: boolean;
}

/** Used if app_settings.activity_max_daily can't be read. */
export const DEFAULT_MAX_ACTIVITIES = 10;

/** All presets (shown and hidden) in admin order. Throws if they can't be loaded. */
export async function loadActivityPresets(): Promise<ActivityPreset[]> {
  const { data, error } = await supabase
    .from('activity_presets')
    .select('key, emoji, name, color, bg_color, is_active')
    .order('sort_order');
  if (error) throw error;
  return (data ?? []).map((r: any) => ({
    key: r.key, emoji: r.emoji, name: r.name,
    color: r.color, bgColor: r.bg_color, isActive: r.is_active,
  }));
}

/** Max activities a guardian can pick (admin setting). Falls back to the default on error. */
export async function loadMaxActivities(): Promise<number> {
  const { data } = await supabase.from('app_settings').select('activity_max_daily').eq('id', 1).maybeSingle();
  return data?.activity_max_daily ?? DEFAULT_MAX_ACTIVITIES;
}

/** key → preset, for looking up a selection's name / emoji / colours. */
export function presetMap(presets: ActivityPreset[]): Record<string, ActivityPreset> {
  return Object.fromEntries(presets.map(p => [p.key, p]));
}
