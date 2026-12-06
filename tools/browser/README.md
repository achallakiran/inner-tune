Browser checks (Playwright + Chrome, software GL). Serve the repo parent folder first: `python3 -m http.server 8125` from the folder that contains `inner-tune/`.
- `shots.py DIR`: screenshots and play state for 8 songs, portrait and landscape. Run before and after a change, then `compare.py BEFORE AFTER` (tolerant of animation noise).
- `stage.py [level]`: space stage, normal and hit frames.
- `playthrough.py`: plays every row in stage and lane mode; both must give the same score.
Edit the executable path in the scripts if Chrome lives elsewhere.
