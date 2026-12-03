# Engineering Portfolio + Telegram AI Editor

A recruiter-friendly engineering portfolio built with plain HTML, CSS and JavaScript, plus an optional Telegram bot that edits the portfolio by committing to GitHub. Every piece of content lives in one file, `portfolio.json`, so the site and the bot never disagree.

```
.
├── portfolio.json              # single source of truth for all content
├── index.html                  # hero, featured projects, skills, experience
├── projects.html               # full project showcase with tech filters
├── styles.css                  # shared responsive styling
├── app.js                      # fetches portfolio.json and renders both pages
├── assets/
│   ├── resume.pdf              # placeholder resume linked from the site
│   └── projects/*.svg          # sample project cover images
├── bot/
│   ├── bot.py                  # Telegram + Gemini agent
│   └── requirements.txt
├── .env.example                # environment template
├── .gitignore
└── README.md
```

There is no build step. The site works on GitHub Pages, Vercel, Netlify, or any static host.

---

## 1. Run the site locally

Browsers block `fetch()` for pages opened from `file://`, so use a tiny local server:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Edit `portfolio.json` and reload the page to see changes. The site fetches with a cache-busting query string, so a deployed update appears as soon as the host rebuilds.

### Editing content by hand

`portfolio.json` has five sections:

- `meta` — page title and description, plus `updatedAt` (rewritten by the bot)
- `profile` — name, headline, summary, location, email, github, linkedin, resumeUrl
- `skills` — an object of category name → list of skills
- `experience` — `{ role, company, period, location, highlights[] }`
- `projects` — `{ slug, title, summary, description, techStack[], image, featured, year, highlights[], github, live }`

A few rules that keep it from breaking:

- Keep the quotes, commas and braces exactly as they are — only replace the text inside the quotes.
- To add a project, copy an existing `{ ... }` block from `projects`, paste it after the last one (with a comma), and give it a new `slug` (short lowercase name with hyphens).
- Projects with `"featured": true` show on the home page; the rest show on the Projects page.
- Add or remove tags in `techStack` and the filter buttons on the Projects page update automatically.
- `github` and `live` may be empty strings — those links then disappear.
- `profile.github` and `profile.linkedin` may be empty too; the buttons hide themselves.

### Image and résumé files

- Replace `assets/resume.pdf` with your own PDF, keeping the filename. Or upload it as `assets/resume-yourname.pdf` and change `profile.resumeUrl` to match.
- Project covers: drop `.jpg` / `.png` / `.webp` files into `assets/projects/` and set `"image": "assets/projects/yourfile.jpg"`. Keep the files inside `assets/projects/`.

---

## 2. Deploy the site

### GitHub Pages

1. Create an empty repository (no README) on GitHub.
2. Upload every file except `.env`, `.venv` and any local scratch files.
3. In the repository: **Settings → Pages → Source: Deploy from a branch → `main` → `/ (root)` → Save**.
4. Wait a minute, reload the Pages settings screen, and it shows the address, for example `https://yourusername.github.io/portfolio/`.

### Vercel or Netlify

Import the repository and deploy with no build command and the repository root as the output directory. Both serve `index.html` and `portfolio.json` as static files.

---

## 3. The Telegram bot (optional)

The bot is a convenience: instead of opening GitHub on a laptop, you text it and it commits the change to `portfolio.json` for you. If you never set it up, nothing on the site breaks.

### 3.1 Create the bot

1. In Telegram, open **@BotFather** (verified tick) and send `/newbot`.
2. Give it a display name and a username ending in `bot`.
3. Copy the token it replies with (`8123456789:AAH8x...`). Treat it like a house key.

### 3.2 Find your numeric Telegram user id

1. Open **@userinfobot**, send `/start`.
2. Copy the number labelled **Id** (for example `512345678`). This is the only account the bot will answer.

### 3.3 Create the GitHub token

1. GitHub → avatar → **Settings** → **Developer settings** → **Personal access tokens → Fine-grained tokens → Generate new token**.
2. Name it, set an expiry (90 days is fine).
3. **Repository access:** only select your portfolio repository.
4. **Permissions → Repository permissions → Contents: Read and write.** Change nothing else.
5. Generate and copy the value (`github_pat_...`). GitHub shows it once.

### 3.4 Get a Gemini API key

1. Open <https://aistudio.google.com/apikey> and sign in.
2. **Create API key**, then copy the value (`AIza...`).

### 3.5 Fill in the settings

Copy `.env.example` to `.env` in the project root and fill in the five values, with no quotes and no spaces around `=`:

```
TELEGRAM_BOT_TOKEN=8123456789:AAH8x...
ALLOWED_TELEGRAM_USER_ID=512345678
GEMINI_API_KEY=AIza...
GITHUB_TOKEN=github_pat_...
GITHUB_REPO=yourusername/portfolio
```

Optional: `GITHUB_BRANCH` (defaults to `main`) and `GEMINI_MODEL` (defaults to `gemini-3-flash-preview`).

`.env` is already ignored by Git. Never rename it or paste its contents anywhere public.

### 3.6 Install and run

Requires Python 3.10 or newer.

```bash
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r bot/requirements.txt
set -a && source .env && set +a
python bot/bot.py
```

If the configuration is right it prints one line and then sits waiting — that is the correct state. Leave the window open.

### 3.7 Use it

Open your bot in Telegram and send `/start`. Then try:

- *Change my headline to "Firmware Engineer"*
- *Add a project: a battery monitor with an nRF52, sleep current 4 µA, repo https://github.com/you/battery-monitor*
- *List projects*
- *Remove the project with slug test-project*
- A photo with a caption — the photo becomes that project's cover image.

Each change is one commit to `portfolio.json`, and the reply includes the short commit SHA. If the bot says nothing at all, `ALLOWED_TELEGRAM_USER_ID` is probably wrong — it ignores strangers by design.

### 3.8 Keep it running

A bot must stay online, so put it on a free host.

**Render → Background Worker:**

- Build command: `pip install -r bot/requirements.txt`
- Start command: `python bot/bot.py`
- Add the same environment variables in the Render dashboard (never in the repository).

**Railway or Fly.io** work the same way: one always-on process, `python bot/bot.py`, with the five variables set as secrets.

---

## 4. Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| Page shows "The portfolio content could not be loaded" | Opened from `file://`. Start `python3 -m http.server 8000` and use `http://localhost:8000`. |
| Site shows old content after a bot change | Hard-refresh (Ctrl+Shift+R / Cmd+Shift+R). The HTML itself can be cached by the browser. |
| Bot exits with `Missing environment variables` | Fill in the named values in `.env`, then re-run with `set -a && source .env && set +a`. |
| Bot exits with `GITHUB_REPO must look like 'owner/repository'` | Use the owner/repo form, no `https://`. |
| Bot stays silent after `/start` | Your id in `ALLOWED_TELEGRAM_USER_ID` does not match. It ignores everyone else. |
| Bot replies `GitHub rejected the change: ...` | Token lacks **Contents: Read and write** on that repository, or the token expired. |
| Bot replies `Could not read portfolio.json: Not Found` | `GITHUB_REPO` or `GITHUB_BRANCH` is wrong, or the file was not uploaded. |
| Images do not appear | The `image` path must start with `assets/projects/` and end in `.jpg`, `.jpeg`, `.png` or `.webp`. |
| Resume button 404s | `profile.resumeUrl` points at a file that is not in the repository. |

---

## 5. Design notes

- One light theme with a single accent colour (`#2c5cff`) — no theme toggle, no framework.
- Everything from `portfolio.json` is escaped before it touches HTML, and only `http(s)`, `mailto` and relative URLs are allowed, so content edited over Telegram cannot inject markup or scripts.
- Both pages share `styles.css` and render from `app.js`; nothing is duplicated per page.
- The layout collapses to a single column on mobile, respects `prefers-reduced-motion`, and has a print stylesheet.
- Accessibility: skip link, labelled nav toggle with `aria-expanded`, visible focus rings, `aria-pressed` on filter chips, and a live region for the results count.

---

## 6. Before you share the link

The content is realistic placeholder data — replace it with your own before sending the link to anyone, and replace `assets/resume.pdf` with your real résumé.
