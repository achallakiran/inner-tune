#!/usr/bin/env python3
"""
Convert a LilyPond piano score (relative mode) into an Inner Tune chart.

Usage:
  python3 tools/ly2chart.py SCORE.ly --play topsecondary --auto topmain bottom \
      --bpm 56 --out src/stages/moonlight-lake/chart.js

The --play voice becomes the notes the player taps (grouped in threes onto the 3x3 grid).
The --auto voices (melody, bass) sound automatically, scheduled at their exact offsets
after the played note they follow.

Handles the subset of LilyPond used by Mutopia piano scores: \\relative, chords <...>,
\\times 2/3 { }, duration multipliers (*2/3, s1*4), ties, rests/spacers, << {..} \\\\ {..} >>.
Engraving-only commands (fingering, markup, overrides, slurs, staff changes) are stripped.
"""
import re, sys, json, argparse
from fractions import Fraction as F

STEP = {'c': 0, 'd': 1, 'e': 2, 'f': 3, 'g': 4, 'a': 5, 'b': 6}
SEMI = [0, 2, 4, 5, 7, 9, 11]


def extract_var(src, name):
    m = re.search(rf'^{name}\s*=\s*\\relative\s+([a-g][\',]*)\s*\{{', src, re.M)
    if not m:
        raise SystemExit(f'variable {name} not found')
    i, depth = m.end(), 1
    while depth:
        if src[i] == '{': depth += 1
        elif src[i] == '}': depth -= 1
        i += 1
    return m.group(1), src[m.end():i - 1]


def clean(body):
    body = re.sub(r'%[^\n]*', '', body)
    body = re.sub(r'#\([^\n]*', '', body)                               # scheme lines
    body = re.sub(r"\\(override|revert|once|set)\b[^\n|]*", '', body)
    body = re.sub(r"\\(moveFingering|moveText|movePhrasingSlur)\s*#'\([^)]*\)", '', body)
    body = re.sub(r"-?\\tweak\s+#'[\w-]+\s+#'\([^)]*\)", '', body)
    # markup blocks (may nest one level)
    body = re.sub(r"[-_^]?\\markup\s*\{(?:[^{}]|\{[^{}]*\})*\}", '', body)
    body = re.sub(r'[-_^]"[^"]*"', '', body)                             # fingering strings
    body = re.sub(r'[-_^]\\(pp|p|mp|mf|f|ff|fermata)\b', '', body)
    body = re.sub(r"([a-gs\d\.>',])[-_^]\d", r'\1', body)              # fingering digits
    body = re.sub(r'[-_^]\[|[-_^]\]|\[|\]', '', body)
    body = re.sub(r'\\fingerscript|\\down|\\up|\\stem\w+|\\phrasingSlur\w+|\\clef\s+\w+|\\bar\s+"[^"]*"', '', body)
    body = re.sub(r'\\key\s+\w+\s+\\\w+|\\time\s+\d+/\d+|\\voice\w+', '', body)
    body = re.sub(r'\\\(|\\\)|[()]', ' ', body)
    body = re.sub(r'([a-g](?:is|es)*[\',]*)\\rest', 'r', body)
    body = body.replace('!', '').replace('|', ' ')
    return body


TOKEN = re.compile(r"""
    (?P<times>\\times\s+(?P<tn>\d+)/(?P<td>\d+)\s*\{) |
    (?P<poly><<) | (?P<polyend>>>) | (?P<sep>\\\\) |
    (?P<open>\{) | (?P<close>\}) |
    (?P<chord><(?P<cnotes>[^>]*)>(?P<cdur>\d*\.*(?:\*\d+(?:/\d+)?)?)) |
    (?P<note>(?P<name>[a-g])(?P<acc>(?:is|es|s)*)(?P<oct>[\',]*)(?P<dur>\d*\.*(?:\*\d+(?:/\d+)?)?)) |
    (?P<rest>[rs](?P<rdur>\d*\.*(?:\*\d+(?:/\d+)?)?)) |
    (?P<tie>~)
""", re.X)


def parse_dur(text, prev):
    if not text:
        return prev, prev
    m = re.match(r'(\d*)(\.*)(?:\*(\d+)(?:/(\d+))?)?$', text)
    base, dots, mn, md = m.groups()
    if base:
        d = F(1, int(base)); add = d
        for _ in dots: add /= 2; d += add
        newprev = d
    else:
        d = prev; newprev = prev
    if mn:
        d = d * F(int(mn), int(md or 1))
        # LilyPond remembers the duration without the multiplier
    return d, newprev


class Voice:
    def __init__(self, start):
        name, octs = start[0], start[1:]
        self.prev = 3 * 7 + STEP[name] + 7 * (octs.count("'") - octs.count(','))  # 'c' = C3
        self.events = []

    def rel(self, name, acc, octs):
        step = STEP[name]
        cand = (self.prev // 7) * 7 + step
        best = min((cand - 7, cand, cand + 7), key=lambda s: abs(s - self.prev))
        best += 7 * (octs.count("'") - octs.count(','))
        self.prev = best
        alter = acc.count('is') - acc.count('es') - (1 if acc == 's' else 0)
        octave, st = divmod(best, 7)
        return 12 * (octave + 1) + SEMI[st] + alter


def parse(start, body):
    v = Voice(start)
    out = []           # (time, midi)
    stack = []         # tuplet scales
    t = F(0); dur = F(1, 4); scale = F(1)
    tie_pending = False
    poly_start = None; poly_end = F(0); poly_prev = None
    for m in TOKEN.finditer(body):
        k = m.lastgroup
        if m.group('times'):
            stack.append(scale); scale = scale * F(int(m.group('tn')), int(m.group('td'))); stack.append('T'); continue
        if m.group('poly'):
            poly_start = t; poly_end = t; poly_prev = v.prev; continue
        if m.group('sep'):
            poly_end = max(poly_end, t); t = poly_start; v.prev = poly_prev; continue
        if m.group('polyend'):
            t = max(poly_end, t); poly_start = None; continue
        if m.group('open'):
            stack.append(None); continue
        if m.group('close'):
            if stack:
                top = stack.pop()
                if top == 'T': scale = stack.pop()
            continue
        if m.group('chord'):
            notes = re.findall(r"([a-g])((?:is|es)*)([',]*)", m.group('cnotes'))
            first_prev = None; midis = []
            for i, (n, a, o) in enumerate(notes):
                midis.append(v.rel(n, a, o))
                if i == 0: first_prev = v.prev
            v.prev = first_prev
            d, dur = parse_dur(m.group('cdur'), dur)
            if not tie_pending:
                for mi in midis: out.append((t, mi))
            tie_pending = False
            t += d * scale; continue
        if m.group('note'):
            mi = v.rel(m.group('name'), m.group('acc'), m.group('oct'))
            d, dur = parse_dur(m.group('dur'), dur)
            if not tie_pending: out.append((t, mi))
            tie_pending = False
            t += d * scale; continue
        if m.group('rest'):
            d, dur = parse_dur(m.group('rdur'), dur)
            t += d * scale; continue
        if m.group('tie'):
            tie_pending = True; continue
    return out, t


def build_chart(play, autos, bpm):
    # play notes: one per onset (take the single note); group by beat into threes
    play = sorted(play)
    steps = []
    for time, midi in play:
        if steps and steps[-1]['t'] == time:
            continue
        steps.append({'t': time, 'm': midi})
    last_t = steps[-1]['t']
    # trailing auto events after the last played note become playable steps (final chords)
    tail = sorted({time for time, _ in autos if time > last_t})
    for time in tail:
        steps.append({'t': time, 'm': None, 'tail': True})

    # grid: column = position inside its beat (three notes per quarter), row moves when the harmony changes
    row, prev_set = -1, None
    beat = F(1, 4)
    i = 0
    while i < len(steps):
        b = steps[i]['t'] // beat
        group = [s for s in steps[i:i + 3] if s['t'] // beat == b]
        pset = tuple(sorted({s['m'] % 12 for s in group if s['m'] is not None}))
        if pset != prev_set:
            row = (row + 1) % 3; prev_set = pset
        for s in group:
            pos = int(((s['t'] - b * beat) / (beat / 3)))
            s['cell'] = row * 3 + min(2, max(0, pos)) if not s.get('tail') else 4
        i += len(group)

    # attach auto events to the latest step at or before them
    whole = 4 * 60 / bpm  # seconds per whole note
    j = 0
    for s in steps: s['auto'] = []
    for time, midi in sorted(autos):
        while j + 1 < len(steps) and steps[j + 1]['t'] <= time: j += 1
        s = steps[j] if steps[j]['t'] <= time else steps[0]
        s['auto'].append([round(float(time - s['t']) * whole, 3), midi])

    total = float(steps[-1]['t'])
    out = []
    for k, s in enumerate(steps):
        nxt = steps[k + 1]['t'] if k + 1 < len(steps) else s['t'] + F(1, 2)
        out.append({
            'c': s['cell'],
            'm': s['m'] if s['m'] is not None else 0,
            'gap': round(float(nxt - s['t']) * whole, 3),   # seconds until the next note at tempo
            'bar': int(s['t']) + 1,
            'a': s['auto'],
        })
    return out, total


def build_chart_beats(play, autos, bpm, every):
    """Beat mode for fast arpeggio music: one playable step per `every` (a fraction of a whole note, e.g. 1/4).
    The first note of each beat is the player's tap; the rest of that beat's notes join the automatic notes, so
    one tap sets off the whole flourish. Column follows where the note sits in the bar's pitch range (a rising
    arpeggio sweeps the car across the lanes); row moves when the harmony changes."""
    def fold(m):                       # keep drifted relative-mode octaves on the keyboard
        while m > 96: m -= 12
        while m < 28: m += 12
        return m
    play = sorted((t, fold(m)) for t, m in play)
    autos = [(t, fold(m)) for t, m in autos]
    beats = {}
    for t, m in play:
        beats.setdefault(t // every, []).append((t, m))
    steps, extra, bars = [], [], {}
    for t, m in play:
        bars.setdefault(int(t), []).append(m)
    row, prev_set = -1, None
    for k in sorted(beats):
        evs = sorted(beats[k])
        t0 = evs[0][0]
        top = max(m for t, m in evs if t == t0)
        pool = bars[int(t0)]
        lo, hi = min(pool), max(pool)
        col = min(2, int(3 * (top - lo) / (hi - lo + 1)))
        pset = tuple(sorted({m % 12 for _, m in evs}))
        if pset != prev_set:
            row = (row + 1) % 3; prev_set = pset
        steps.append({'t': t0, 'm': top, 'k': k, 'cell': row * 3 + col, 'auto': []})
        for t, m in evs:
            if (t, m) != (t0, top):
                extra.append((t, m))
    last_t = steps[-1]['t']
    for time in sorted({time for time, _ in autos if time > last_t + every}):
        steps.append({'t': time, 'm': None, 'cell': 4, 'auto': []})
    whole = 4 * 60 / bpm
    j = 0
    for time, midi in sorted(autos + extra):
        while j + 1 < len(steps) and steps[j + 1]['t'] <= time: j += 1
        st = steps[j] if steps[j]['t'] <= time else steps[0]
        st['auto'].append([round(max(0.0, float(time - st['t'])) * whole, 3), midi])
    out = []
    for k, st in enumerate(steps):
        if st.get('k') is not None and k + 1 < len(steps) and steps[k + 1].get('k') is not None:
            gap = float((steps[k + 1]['k'] - st['k']) * every) * whole      # exact beat spacing: steady tempo
        else:
            gap = float((steps[k + 1]['t'] if k + 1 < len(steps) else st['t'] + every) - st['t']) * whole
        out.append({'c': st['cell'], 'm': st['m'] if st['m'] is not None else 0,
                    'gap': round(gap, 3), 'bar': int(st['t']) + 1, 'a': st['auto']})
    return out, float(steps[-1]['t'])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('score'); ap.add_argument('--play', required=True); ap.add_argument('--auto', nargs='*', default=[])
    ap.add_argument('--bpm', type=float, default=56); ap.add_argument('--out', required=True)
    ap.add_argument('--credit', default='')
    ap.add_argument('--every', default=None, help='beat mode: one tap per this fraction of a whole note, e.g. 1/4')
    a = ap.parse_args()
    src = open(a.score, encoding='utf-8').read()
    start, body = extract_var(src, a.play)
    play, _ = parse(start, clean(body))
    autos = []
    for name in a.auto:
        st, b = extract_var(src, name)
        ev, _ = parse(st, clean(b))
        autos += ev
    if a.every:
        n, d = a.every.split('/'); steps, total = build_chart_beats(play, autos, a.bpm, F(int(n), int(d)))
    else:
        steps, total = build_chart(play, autos, a.bpm)
    with open(a.out, 'w') as f:
        f.write('// Generated by tools/ly2chart.py — do not edit by hand.\n')
        if a.credit: f.write(f'// Source: {a.credit}\n')
        f.write('// Each step: c = grid cell (0-8), m = MIDI note the player plays, gap = seconds to the next note\n')
        f.write('// at tempo, bar = bar number, a = [[delay seconds, MIDI], ...] melody/bass notes sounded automatically.\n')
        f.write('export default ' + json.dumps({'bpm': a.bpm, 'bars': int(total) + 1, 'steps': steps}, separators=(',', ':')) + ';\n')
    print(f'{len(steps)} steps, {int(total) + 1} bars, {sum(len(s["a"]) for s in steps)} auto notes -> {a.out}')


if __name__ == '__main__':
    main()
