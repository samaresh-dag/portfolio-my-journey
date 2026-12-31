# SAMARESH.DAG — Interactive 2D Data Engineer Portfolio

A modular, zero-build-step **ES Modules** architecture for the **SAMARESH.DAG** interactive 2D side-scrolling portfolio.

## Modular Folder Structure

```text
samaresh-dag-portfolio/
├── index.html                        # Clean HTML shell (markup only, no inline CSS/JS)
├── styles/
│   ├── portfolio.css                 # Layout, HUD, CRT scanlines, banner & modal styles
│   └── utilities.css                 # Element resets & the utility classes used in index.html
├── src/
│   ├── main.js                       # Thin entry point booting the portfolio on load
│   ├── config/
│   │   ├── constants.js              # World coordinates, gate positions & font tokens
│   │   ├── socialLinks.js            # Single source of truth: Email, LinkedIn, Credly
│   │   ├── portfolioData.js          # Stages, story dialogue, 19 world skills & Arsenal board
│   │   ├── palettes.js               # Mascot outfit themes across career chapters
│   │   └── scenery.js                # Deterministic stars, data-center racks, packets & rain
│   ├── utils/
│   │   └── math.js                   # Pure math, color interpolation & rounded-rect helpers
│   ├── audio/
│   │   ├── soundEngine.js            # Procedural Web Audio synthesizer, reverb & fanfares
│   │   └── replayAudio.js            # 8x-speed reverse Replay audio cue sequencer
│   ├── engine/
│   │   ├── physics.js                # Pedestal jump trajectories, outfit & hearts logic
│   │   └── portfolioEngine.js        # Canvas scenes, FX, HUD sync, input & 60fps loop
│   ├── renderers/
│   │   └── mascot.js                 # Reusable 2D vector mascot component (front, walk, jump)
│   └── ui/
│       ├── socialLinksUi.js          # Hydrates Finale & Quick CV links + clipboard toast
│       └── bootAndHero.js            # Boot splash progress & choreographed Home reveal
├── tests/                            # Unit, data & contract tests (Node's built-in runner)
├── assets/                           # Site icon & link preview image
├── tools/                            # Preview image source & the page used by the layout test
├── package.json
├── .gitignore
└── README.md
```

## Easy Future Updates

- **Update Social / Contact Links:** Edit `src/config/socialLinks.js` only.
- **Update Levels, Dialogue, Skills, or Arsenal:** Edit `src/config/portfolioData.js` only.
- **Adjust Mascot Outfits / Colors:** Edit `src/config/palettes.js`.
- **Tweak SFX or Achievement Fanfares:** Edit `src/audio/soundEngine.js`.
- **Customize Styling / Animations:** Edit `styles/portfolio.css`. If you use a new utility class in `index.html`, add its rule to `styles/utilities.css`; `npm test` names any that are missing.

## Run Locally

Because native browser **ES Modules** (`<script type="module">`) require HTTP rather than `file://`, run:

```bash
npm run dev
# or:
python3 -m http.server 5173
```

Then open `http://localhost:5173/`.

## Test

```bash
npm test
```

Needs Node 22 or newer and no install. It checks the jump physics, the portfolio
content, and that every import, element id and local file reference resolves.
It also opens the page in headless Chrome at 17 phone, tablet and desktop sizes
and fails if any cards or text overlap. Without Chrome that one test is skipped;
set `CHROME_PATH` if Chrome is somewhere unusual.
GitHub Actions runs the same command on every push.

## Link Preview Image

`assets/og-image.png` is a screenshot of `tools/og-card.html`. To update it, run
`npm run dev`, then (macOS):

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir="$(mktemp -d)" --no-first-run --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --virtual-time-budget=8000 --screenshot="$PWD/assets/og-image.png" http://localhost:5173/tools/og-card.html
```

If the site moves to another address, replace the old one in every `canonical`
and `og:` tag in `index.html`. `npm test` fails if they disagree.

## Push to GitHub & Deploy

```bash
git init
git add .
git commit -m "Initial commit: modular SAMARESH.DAG 2D portfolio"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```

Deploy for free on **GitHub Pages** (`Settings → Pages → main / root`), **Vercel**, or **Netlify**.
