/**
 * Hands the widget snapshot (widgetData.ts) to the phone's widgets.
 *
 * Only the iPhone and Android apps have widgets, so on the web this does
 * nothing. In the app it calls the small native plugin "MappedWidgets", which
 * saves the snapshot where the widgets can read it (an App Group on iPhone,
 * the app's own preferences on Android) and asks the phone to redraw them.
 *
 * Nothing in the snapshot signs anyone in: it is today's words and the sky,
 * never a session or a token, so a widget can't reach the account.
 */
import { Capacitor, registerPlugin } from "@capacitor/core";
import { isNativeApp } from "@/lib/isNativeApp";
import { getCardSalt } from "@/lib/dailyCardSeed";
import { getLocalEntries } from "@/lib/journal";
import { journalStreak, entryDate } from "@/lib/journalStreak";
import { buildWidgetData, localDayKey } from "./widgetData";

interface MappedWidgetsPlugin {
  save(options: { json: string }): Promise<void>;
}

const MappedWidgets = registerPlugin<MappedWidgetsPlugin>("MappedWidgets");

let last = "";

export async function syncWidgets(opts: {
  horoscope?: { headline?: string; vibes?: string[]; avoid?: string[] } | null;
  horoscopeDate?: string | null;
} = {}): Promise<void> {
  if (typeof window === "undefined" || !isNativeApp()) return;
  const platform = Capacitor.getPlatform();
  if (platform !== "ios" && platform !== "android") return;
  try {
    const salt = await getCardSalt().catch(() => 0);
    let streak: number | null = null;
    try { streak = journalStreak(getLocalEntries().map(entryDate)); } catch { /* no journal yet */ }
    const data = buildWidgetData({
      cardSalt: salt,
      horoscope: opts.horoscope ?? null,
      horoscopeDate: opts.horoscopeDate ?? (opts.horoscope ? localDayKey(new Date()) : null),
      journalStreak: streak,
    });
    const json = JSON.stringify(data);
    // The sky part changes slowly; skip a save that would write the same thing.
    const key = json.replace(/"generatedAt":"[^"]*"/, "");
    if (key === last) return;
    last = key;
    await MappedWidgets.save({ json });
  } catch (err) {
    // Widgets are a bonus: never let them break the screen that called this.
    console.warn("[widgets] could not update widgets", err);
  }
}
