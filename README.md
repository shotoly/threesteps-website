# ThreeSteps LLC — Corporate Website

Official corporate showcase website for **ThreeSteps LLC** (*Fast-Follower Digital Product Studio*, Marseille) featuring the GSAP 3.12.5 brand reveal, live WikiCards gameplay showcase, and the **ThreeSteps Customer Care™** AI widget proxied through `/api/chat`.

---

## Project Structure (Where to Edit)

| Path | What to edit |
| :--- | :--- |
| `index.html` | All page copy, sections (Hero, S.O.S. & 3D Process, WikiCards, Teardown table, Leadership, Roadmap, Footer) |
| `css/tokens.css` | Brand colors (`#391DF2`, `#FFFFFF`, `#0D0D12`), typography scale, spacing |
| `css/intro.css` | Hero layout and GSAP 3-step logo reveal styling |
| `css/layout.css` | Navbar, cards, comparison table, lightbox, and responsive breakpoints |
| `css/chatbot.css` | Floating Customer Care™ widget styling |
| `js/intro.js` | GSAP 3.12.5 mechanical pistons + editorial wordmark animation |
| `js/nav-and-ui.js` | Adaptive navbar, screenshot lightbox, and viral referral loop widget |
| `js/chatbot.js` | Frontend streaming client calling relative `/api/chat` |
| `assets/screenshots/` | Live WikiCards gameplay screenshots (`.png`) |
| `server.mjs` | Zero-dependency Node.js static server + hardened `POST /api/chat` proxy |

---

## Local Development & Testing

Requirements: **Node.js 20+** (no `npm install` needed).

1. Copy `.env.example` to `.env` (`.env` is gitignored — **never commit it**):

```bash
cp .env.example .env
```

2. Edit `.env` with your local or private Ollama settings:

```env
PORT=3000
OLLAMA_BASE_URL=http://<internal-ollama-host>:11434
OLLAMA_MODEL=<uncensored-model-name>
OLLAMA_API_KEY=
```

3. Start the server:

```bash
node server.mjs
```

4. Open `http://localhost:3000` in your browser.

---

## Updating the Live Website (Autonomous Team Workflow)

Production is deployed on **Coolify** with **automatic deployment on every push to `main`**. Any collaborator can update the live site in 4 commands:

```bash
git pull origin main
# Edit index.html, css/*, js/*, or assets/screenshots/*
git add -A
git commit -m "Update copy/assets"
git push origin main
```

Coolify receives the GitHub webhook automatically, rebuilds the Docker container (`Dockerfile`), and updates the public HTTPS site in ~30–60 seconds with zero manual intervention.

### Security Rules
- **Never commit** `.env`, API keys, tokens, passwords, or private/Tailscale IP addresses.
- All production environment variables (`PORT`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_API_KEY`) are managed exclusively in **Coolify → Environment Variables**.

---

## Inviting Team Collaborators on GitHub

To give teammates direct push access to `main`:
1. Open the GitHub repository → **Settings** → **Collaborators** (or **Collaborators and teams**).
2. Click **Add people**, enter each teammate's GitHub username or email, and grant **Write** access.
3. Once they accept the invite email, they can clone the repo and deploy autonomously with `git push origin main`.
