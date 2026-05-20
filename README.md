# Warehouse Scorecard

A warehouse SLA & KPI performance scorecard. Rate warehouses across 4 weighted
categories, generate a colour-coded Red / Yellow / Green overall rating, and
export a formatted PDF in one click.

---

## One-time setup (≈ 5 minutes)

### 1. Install Node.js
Download and install from https://nodejs.org  
Pick the **LTS** version (the recommended one). Just click through the installer.

### 2. Install the GitHub CLI (optional but easiest)
Download from https://cli.github.com and run the installer.

---

## Deploy to GitHub Pages

Open **Terminal** (Mac) or **Command Prompt / PowerShell** (Windows).

```bash
# 1. Go into this folder
cd warehouse-scorecard

# 2. Install dependencies (only needed once)
npm install

# 3. Create a GitHub repo and push everything up
gh auth login          # follow the prompts to log in to GitHub
gh repo create warehouse-scorecard --public --push --source=.
```

That's it. GitHub Actions will automatically build and publish the site.

**After ~2 minutes, your app is live at:**
```
https://<your-github-username>.github.io/warehouse-scorecard/
```

---

## Enable GitHub Pages (one-time, 30 seconds)

1. Open your repo on github.com
2. Click **Settings** → **Pages** (left sidebar)
3. Under *Source*, select **Deploy from a branch**
4. Set branch to **gh-pages**, folder to **/ (root)**
5. Click **Save**

---

## Updating the app

Any time you make a change, just run:

```bash
git add .
git commit -m "describe your change"
git push
```

GitHub Actions will automatically rebuild and redeploy. Done.

---

## Run locally (for testing)

```bash
npm run dev
```

Then open http://localhost:5173 in your browser.

---

## Folder structure

```
warehouse-scorecard/
├── src/
│   ├── App.jsx        ← All the scorecard logic and UI
│   └── main.jsx       ← React entry point (don't edit)
├── index.html         ← HTML shell (don't edit)
├── vite.config.js     ← Build config (change base: if you rename the repo)
├── package.json       ← Dependencies
└── .github/
    └── workflows/
        └── deploy.yml ← Auto-deploy on every push to main
```

---

## If you rename the GitHub repo

Open `vite.config.js` and change:
```js
base: '/your-new-repo-name/',
```
Then commit and push.
