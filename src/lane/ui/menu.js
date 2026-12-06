// Menu widgets for Lane Drive, drawn in the game's comic style (no native <select>, which cannot be styled on phones).
export function createSongPicker(root, levels, currentId, onPick) {
  root.classList.add('picker');
  const cur = levels.find(l => l.id === currentId) || levels[0];
  root.innerHTML = `<button type="button" class="pickbtn"><span class="pt"></span><span class="pc"></span><b>▾</b></button><ul class="plist" role="listbox"></ul>`;
  const btn = root.querySelector('.pickbtn'), ul = root.querySelector('.plist');
  root.querySelector('.pt').textContent = cur.title; root.querySelector('.pc').textContent = cur.composer;
  ul.innerHTML = levels.map((l, i) => `<li role="option" data-id="${l.id}" class="${l.id === cur.id ? 'on' : ''}"><i>${i + 1}</i><span>${l.title}<small>${l.composer}</small></span></li>`).join('');
  const close = () => root.classList.remove('open');
  btn.onclick = e => { e.stopPropagation(); root.classList.toggle('open'); if (root.classList.contains('open')) ul.querySelector('.on')?.scrollIntoView({ block: 'center' }); };
  ul.onclick = e => { const li = e.target.closest('li'); if (!li) return; close(); if (li.dataset.id !== cur.id) onPick(li.dataset.id); };
  document.addEventListener('click', e => { if (!root.contains(e.target)) close(); });
  return { close };
}

/** A row of toggle/choice chips. multi: any number can be on; otherwise exactly one. */
export function createChips(root, items, selected, onChange, { multi = false } = {}) {
  const on = new Set(Array.isArray(selected) ? selected : [selected]);
  root.classList.add('chips');
  root.innerHTML = items.map(([v, label]) => `<button type="button" data-v="${v}" class="${on.has(v) ? 'on' : ''}">${label}</button>`).join('');
  root.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const v = b.dataset.v;
    if (multi) { on.has(v) ? on.delete(v) : on.add(v); } else { on.clear(); on.add(v); }
    root.querySelectorAll('button').forEach(x => x.classList.toggle('on', on.has(x.dataset.v)));
    onChange(multi ? [...on] : v);
  };
}
