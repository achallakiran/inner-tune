// The game's fixed setup. Edit this file to change which song plays on which stage; players cannot choose.
// Admin/testing: open lane.html?admin=1 for the full test shell (song picker, pause menu, every stage). Set ADMIN_ENABLED to false before release.
export const ADMIN_ENABLED = true;

export const HEARTS = { max: 3, lossOn: 'hard' };   // lossOn: 'hard' = a collision costs a heart, 'any' = every wrong key does
export const ADS = { everyPlays: 2 };                // a full-screen ad after every 2nd play (win or loss); native app only, like Mystic Cubes

export const GENRES = [
  { id: 'christmas', label: 'Christmas' },
  { id: 'classical', label: 'Classical' },
  { id: 'folk', label: 'Folk & Fun' },
  { id: 'ragtime', label: 'Ragtime' },
];

// stage -> how the game loads it (game/skin/char are the same URL options the admin shell uses)
export const STAGES = {
  road:      { label: 'Road',      game: null,    skin: null },
  space:     { label: 'Space',     game: 'stage', skin: 'space' },
  tank:      { label: 'Tank',      game: 'stage', skin: 'war' },
  santa:     { label: 'Santa',     game: 'stage', skin: 'santa' },
  bangalore: { label: 'Bangalore', game: 'stage', skin: 'bangalore', char: 'bike' },
};

// The songs in the game, each with its genre and stage. Levels not listed here still exist for the admin shell.
export const CAMPAIGN = [
  { id: 'jinglebells', genre: 'christmas', stage: 'santa' }, { id: 'silentnight', genre: 'christmas', stage: 'santa' },
  { id: 'joyworld', genre: 'christmas', stage: 'santa' }, { id: 'harkherald', genre: 'christmas', stage: 'santa' },
  { id: 'carolbells', genre: 'christmas', stage: 'santa' }, { id: 'deckhalls', genre: 'christmas', stage: 'santa' },

  { id: 'clairdelune', genre: 'classical', stage: 'space' }, { id: 'gymnopedie', genre: 'classical', stage: 'space' },
  { id: 'nocturne', genre: 'classical', stage: 'space' }, { id: 'avemaria', genre: 'classical', stage: 'space' },
  { id: 'lullaby', genre: 'classical', stage: 'space' }, { id: 'sugarplum', genre: 'classical', stage: 'space' },

  { id: 'turkishmarch', genre: 'classical', stage: 'tank' }, { id: 'overture1812', genre: 'classical', stage: 'tank' },
  { id: 'valkyries', genre: 'classical', stage: 'tank' }, { id: 'radetzky', genre: 'classical', stage: 'tank' },
  { id: 'williamtell', genre: 'classical', stage: 'tank' }, { id: 'beethoven5', genre: 'classical', stage: 'tank' },

  { id: 'night-drive', genre: 'classical', stage: 'bangalore' }, { id: 'cancan', genre: 'classical', stage: 'bangalore' },
  { id: 'nachtmusik', genre: 'classical', stage: 'bangalore' },

  { id: 'happybirthday', genre: 'folk', stage: 'road' }, { id: 'twinkle', genre: 'folk', stage: 'road' },
  { id: 'amazinggrace', genre: 'folk', stage: 'road' }, { id: 'greensleeves', genre: 'folk', stage: 'road' },
  { id: 'odetojoy', genre: 'classical', stage: 'road' }, { id: 'canon', genre: 'classical', stage: 'road' },
  { id: 'furelise', genre: 'classical', stage: 'road' },
  { id: 'entertainer', genre: 'ragtime', stage: 'road' }, { id: 'saints', genre: 'ragtime', stage: 'road' },
];

export const entryById = id => CAMPAIGN.find(e => e.id === id) ?? null;

/** URL options for a campaign song: lane.html?s=<id> is all a player ever needs. */
export function paramsFor(entry) {
  const st = STAGES[entry.stage] ?? STAGES.road, q = new URLSearchParams();
  q.set('level', entry.id);
  if (st.game) q.set('game', st.game);
  if (st.skin) q.set('skin', st.skin);
  if (st.char || entry.char) q.set('char', entry.char ?? st.char);
  return q;
}

/** Pick the next song: prefer ones not yet unlocked, never the one just played. */
export function pickNext(save, justPlayed = null) {
  const pool = CAMPAIGN.filter(e => e.id !== justPlayed);
  const fresh = pool.filter(e => !save.unlocked[e.id]);
  const from = fresh.length ? fresh : pool;
  return from[Math.floor(Math.random() * from.length)];
}
