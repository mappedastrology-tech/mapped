// @ts-nocheck
/** Stand-ins for the account, the plan and the database: nothing here reads or writes a real one. */
export const used = []; export const opened = [];
let db = null;
export const setPerson = (u) => {
  const R = u.rows;
  const map = { charts: R.chart, profiles: R.profile, user_settings: { value: R.numerologyName }, connections: R.connections, tarot_readings: R.tarot, ritual_completions: R.rituals, custom_rituals: R.customRituals, palm_readings: R.palms, resonance_assignments: R.resonance, journal_reflections: R.reflections, journal_entries: R.journal, course_progress: R.courses, certificates: R.certificates, horoscope_cache: R.horoscope, dolly_memory: { summary: "Works in events. Trying to say no more often. Close to their sister Ana." } };
  db = { from: (t) => { const q = new Proxy(() => {}, { get: (_, k) => (k === "then" ? (ok) => ok({ data: map[t] ?? null, error: null }) : () => q), apply: () => q }); return q; } };
};
export const getAuthedContext = async () => ({ userId: "made-up", supabase: db });
export const checkAiBudget = async () => ({ allowed: true, tier: "max", trialDaysLeft: 0 });
export const recordAiUsage = async (x) => { used.push({ model: x.model, usage: x.usage }); };
export const guardAiConsent = async () => null;
export const checkRateLimitDurable = async () => ({ allowed: true });
