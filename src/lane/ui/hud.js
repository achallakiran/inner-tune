// Score readout for Lane Drive: points or clock, combo, and how far through the song you are.
const fmt = n => n.toLocaleString('en-US');
const clock = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

export function createHud(root) {
  root.innerHTML = '<div class="h l"><div class="lab"></div><div class="val"></div><div class="sub"></div></div><div class="h r"><div class="lab">STEP</div><div class="val"></div><div class="sub"></div></div><div class="bar"><i></i></div>';
  const q = s => root.querySelector(s);
  return {
    update(run, now) {
      const s = run.state, time = run.mode === 'time';
      q('.l .lab').textContent = time ? 'TIME' : 'POINTS';
      q('.l .val').textContent = time ? clock(run.seconds(now)) : fmt(s.points);
      q('.l .sub').textContent = s.combo > 1 ? `COMBO x${s.combo}` : (time && s.penaltySeconds ? `+${s.penaltySeconds.toFixed(1)}s` : '');
      q('.r .val').textContent = s.index;
      q('.r .sub').textContent = `OF ${run.length}`;
      q('.bar i').style.width = (run.length ? s.index / run.length * 100 : 0) + '%';
    },
  };
}
