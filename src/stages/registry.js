// The list of stages. Adding a stage = add a folder with stage.js + scene.js, then one entry here.
export const STAGES = [
  {
    id: 'moonlight-lake',
    load: async () => ({
      stage: (await import('./moonlight-lake/stage.js')).default,
      buildScene: (await import('./moonlight-lake/scene.js')).buildScene,
    }),
  },
];

export async function loadStage(id) {
  const entry = STAGES.find(s => s.id === id) ?? STAGES[0];
  return entry.load();
}
