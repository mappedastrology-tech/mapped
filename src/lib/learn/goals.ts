/** Daily-goal presets. The choice is kept on the device, for screens that need
 *  it at once, and in the account, so every device shows the same goal. */

import { storedUserId } from "@/lib/accountIsolation";
import { readSetting, saveSetting } from "@/lib/syncedSettings";

export interface DailyGoal {
  id: string;
  label: string;
  xp: number;
  blurb: string;
}

export const DAILY_GOALS: DailyGoal[] = [
  { id: "casual", label: "Casual", xp: 10, blurb: "A little each day" },
  { id: "regular", label: "Regular", xp: 20, blurb: "A lesson or two" },
  { id: "committed", label: "Committed", xp: 40, blurb: "Real momentum" },
];

const KEY = "mapped:learn:goal";
const SETTING = "learn-goal";
const DEFAULT_ID = "regular";

export function getGoalId(): string {
  if (typeof window === "undefined") return DEFAULT_ID;
  try {
    return localStorage.getItem(KEY) || DEFAULT_ID;
  } catch {
    return DEFAULT_ID;
  }
}

export function getDailyGoal(): DailyGoal {
  const id = getGoalId();
  return DAILY_GOALS.find((g) => g.id === id) ?? DAILY_GOALS[1];
}

function keepOnDevice(id: string): void {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* ignore */
  }
}

export function setDailyGoal(id: string): void {
  if (typeof window === "undefined") return;
  keepOnDevice(id);
  const userId = storedUserId();
  if (userId) void saveSetting(userId, SETTING, id);
}

/** Bring this device's goal in line with the account. A goal picked before it
 *  was kept in the account goes up. */
export async function syncDailyGoal(userId: string): Promise<void> {
  if (typeof window === "undefined") return;
  const { known, value } = await readSetting(userId, SETTING);
  if (!known) return;
  if (value && DAILY_GOALS.some((g) => g.id === value)) keepOnDevice(value);
  else if (getGoalId() !== DEFAULT_ID) await saveSetting(userId, SETTING, getGoalId());
}
