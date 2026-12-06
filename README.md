# Second Half

Soccer and futsal training for grown-ups. A training plan built around your games, with recovery, strength, speed, ankle work and progress tracking.

## Run it

Open `index.html` in a browser, or visit the GitHub Pages site once it is turned on (Settings, then Pages, then deploy from the `main` branch, root folder).

On GitHub Pages the app saves your plan in that browser only. Syncing across devices and the Claude-powered catch-up work when the app runs as a Claude artifact.

## Edit it

The source lives in `src/`:

- `fig.js`: stick-figure animation engine
- `moves.js`: animation keyframes for each exercise
- `scene.js`: the intro story animation (archived in `archive/`, not built; see archive/README.md)
- `data.js`: exercise library, focus tracks, levels and achievements
- `engine.js`: plan generation around game days
- `app.js`: state, screens, sync and features
- `style.css` and `index.html`: styles and page shell

After editing, rebuild the single-file app:

```
python3 build.py
```

This writes `index.html` at the repository root, which is what GitHub Pages serves.
