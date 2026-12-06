// The list of stages. Adding a stage = add a folder with stage.js + scene.js + chart.js, then one entry here.
export const STAGES = [
  {
    id: 'moonlight-lake',
    load: async () => {
      const [stage, scene, chart] = await Promise.all([
        import('./moonlight-lake/stage.js'),
        import('./moonlight-lake/scene.js'),
        import('./moonlight-lake/chart.js'),
      ]);
      return { stage: stage.default, buildScene: scene.buildScene, chart: chart.default };
    },
  },
  {
    id: 'night-drive',
    load: async () => {
      const [stage, scene, chart] = await Promise.all([
        import('./night-drive/stage.js'),
        import('./night-drive/scene.js'),
        import('./night-drive/chart.js'),
      ]);
      return { stage: stage.default, buildScene: scene.buildScene, chart: chart.default };
    },
  },
];

export async function loadStage(id) {
  const entry = STAGES.find(s => s.id === id) ?? STAGES[0];
  return entry.load();
}
