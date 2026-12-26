# SchemeStack — Verified Eligibility & Student Perk Engine for India

> Built fresh for **SyntaxHacks 2026** (Devpost). Zero login, zero external API keys, 100% client-side deterministic rule evaluation paired with an automated link-freshness radar.

**SchemeStack** helps Indian college and engineering students stop hunting across 10 different websites and fragmented AI chats to figure out what money, government schemes, and free software perks they actually qualify for.

1. **Deterministic Eligibility Engine (`src/engine/eligibility.ts`)** — Evaluates a structured rule AST against a student profile and returns **Eligible / Almost / Not Eligible** with source citations and a live JSON Rule Inspector.
2. **Minimum-Effort Document Unlock Optimizer (`src/engine/optimizer.ts`)** — Greedy weighted set-cover optimizer damped by bureaucratic effort (`effortScore` 1–5) ranking which next document unlocks the most ₹ + perks, visualized as an SVG unlock curve.
3. **Homepage Document Upload & Application Summarizer (`src/components/DocUploadCard.tsx`, `src/engine/summarizer.ts`, `src/engine/documentReader.ts`)** — Lazy-loads `pdfjs-dist` strictly when a file is uploaded (keeping initial load light), reads `.pdf`/`.txt`/`.md`/`.html` fully inside the browser, and outputs only eligibility, amount, deadline, required docs (linked to your Document Wallet), how-to-apply steps, portal links, and fine-print warnings.
4. **Circular Text Rule Checker (`src/engine/parser.ts`)** — Zero-API heuristic parser converting pasted scholarship/scheme notices into structured eligibility rules with exact quote citations.
5. **Link Health & Freshness Radar (`scripts/verify-links.mjs` + `.github/workflows/verify-links.yml`)** — Checks official portal URLs, redirects, latency, and SHA-256 content hashes; honestly labels bot/TLS-protected portals as `Protected`.

## Commands
```bash
npm install
npm run dev          # Local dev server (http://localhost:5173)
npm run typecheck    # Strict TypeScript check
npm test             # 8 unit tests via Node's built-in runner
npm run build        # Production build to dist/
npm run verify:links # Live HTTP & SHA-256 content-hash check
```

## Documentation & Pitch Deck
- [SUBMISSION_KIT.md](SUBMISSION_KIT.md) — Copy-paste Devpost description, 3-minute demo script, and deploy commands.
- [docs/pitch-deck.html](docs/pitch-deck.html) — 6-slide widescreen pitch deck (open in browser and press `Ctrl+P` → Save as PDF).

## Attribution & Disclaimer
Built with `react`, `react-dom`, `lucide-react`, `pdfjs-dist`, `vite`, and `typescript`. Fonts via Google Fonts (Inter, Plus Jakarta Sans, JetBrains Mono). Rules summarize publicly documented criteria from official portals (NSP, AICTE, UGC, state DBT portals, CSR foundations, and official student developer programs). Always confirm final dates and terms on the linked official portal.
