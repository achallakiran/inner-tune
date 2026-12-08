// The player's save: unlocked songs (won at least once), how many plays, and an owed ad. Kept in localStorage, plus a durable copy in the native app.
const KEY = 'innertune.save.v1';
export const load = () => {
  let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (!s || s.v !== 1) s = { v: 1, plays: 0, unlocked: {}, tutorial: false, adDue: false };
  return s;
};
export const save = s => { const j = JSON.stringify(s); try { localStorage.setItem(KEY, j); } catch {} window.ITNative?.store.write(KEY, j); };
