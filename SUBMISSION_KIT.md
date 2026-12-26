# SyntaxHacks 2026 — Submission Kit for SchemeStack

## 1. Devpost Description (Copy-Paste Ready)
**Tagline:** *Verified eligibility engine, document-bundle optimizer, and link-freshness radar for Indian college & engineering students.*

- **Problem:** Indian college & engineering students miss scholarships, state DBT schemes, and free developer/cloud perks because rules are scattered across dozens of portals and PDFs, and AI chatbots give fragmented answers without proof.
- **Who It's For:** Indian diploma, UG, and PG college/engineering students.
- **What It Does:**
  - **29 real programs** spanning central/state govt schemes & scholarships (NSP/AICTE, MahaDBT, KA SSP, WB SVMCM, UP, TS ePASS, Digital Gujarat, PM Vidyalaxmi, NPTEL), CSR scholarships (Reliance, HDFC, Siemens/FFE, ONGC), and free engineering perks (GitHub Student Pack, Azure, JetBrains, Figma, Autodesk, Notion, Google Cloud, Postman, AWS Educate, MongoDB).
  - **Deterministic Eligibility Engine** with citations & JSON Rule AST inspector.
  - **Honest Non-Stacking Math** (deduplicates mutually exclusive central scholarships; keeps loan subsidies and USD perk estimates separate from cash grants).
  - **Document Unlock Optimizer** (greedy weighted set-cover + cumulative SVG unlock curve).
  - **Zero-API Circular Rule Checker** (paste any notice text → rules + quotes + live verdict).
  - **RFC 5545 `.ics` Calendar Export** (7-day & 2-day reminders).
  - **Link Freshness Radar** (`npm run verify:links` + weekly GitHub Actions SHA-256 content-hash check).
- **How to Try It:** Open the live link (zero login, zero API key) → switch the 4 demo profiles → inspect **Proof** & **Rule AST** → tick docs in **Document Plan** → test **Rule Check** → view **Link Radar** → export `.ics` in **Calendar**.
- **Built With:** React 19, TypeScript, Vite 6, Lucide Icons, `pdfjs-dist` (local PDF text extraction), Node.js test runner (`node --test`). Google Fonts (Inter, Plus Jakarta Sans, JetBrains Mono).

## 2. 3-Minute Demo Video Outline
- 0:00–0:20 Problem (fragmented portals + piecemeal AI answers)
- 0:20–0:55 Match tab + switching 4 demo personas + non-stacking warning
- 0:55–1:25 Proof drawer + Inspect rule AST
- 1:25–1:55 Document Plan ticks + SVG unlock curve
- 1:55–2:20 Rule Check circular parser live test
- 2:20–2:40 Link Radar (real HTTP/hash statuses) + Calendar `.ics` export
- 2:40–3:00 Architecture, 8 unit tests, CI/CD, privacy (`localStorage`)

## 3. Pitch Deck
Open `docs/pitch-deck.html` in Edge/Chrome and print (`Ctrl + P` → **Save as PDF**, Landscape, Margins: None, Background graphics: ON) to upload a crisp 6-slide PDF to Devpost.

## 4. Push to GitHub & Deploy Live on Vercel
```powershell
# Set Git identity once (replace with your real details):
git config --global user.name "Your Name"
git config --global user.email "you@example.com"

# Commit & push (create an empty Public repo named `schemestack` on github.com/new first):
cd C:\Users\Rudra\Downloads\V1
git add .
git commit -m "feat: initial SchemeStack release for SyntaxHacks 2026"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/schemestack.git
git push -u origin main
```
Then open https://vercel.com/new → Import `schemestack` → Preset: **Vite**, Build: `npm run build`, Output: `dist` → **Deploy**.
