import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OPPORTUNITIES_FILE = path.join(ROOT, 'src', 'data', 'opportunities.ts');
const SNAPSHOT_FILE = path.join(ROOT, 'src', 'data', 'verification.json');
const TIMEOUT_MS = 10000;
const CONCURRENCY = 5;

function parseOpportunities(source) {
  const entries = [];
  const blockRegex = /\n  \{\r?\n    id:\s*'([^']+)'[\s\S]*?\n    officialUrl:\s*'([^']+)'/g;
  let match;
  while ((match = blockRegex.exec(source)) !== null) {
    entries.push({ id: match[1], url: match[2] });
  }
  return entries;
}

function hashNormalizedContent(html) {
  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 50000);
  return crypto.createHash('sha256').update(stripped).digest('hex').slice(0, 16);
}

async function checkOne(entry, prevRecord) {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const checkedAt = new Date().toISOString();

  try {
    const res = await fetch(entry.url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'SchemeStack-LinkRadar/1.0 (+https://github.com; automated student portal freshness check)',
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
      },
    });
    const latencyMs = Date.now() - started;
    const httpCode = res.status;
    const finalUrl = res.url || entry.url;
    const redirected =
      finalUrl.replace(/\/$/, '').replace(/^https?:\/\/www\./, 'https://') !==
      entry.url.replace(/\/$/, '').replace(/^https?:\/\/www\./, 'https://');

    if (httpCode === 401 || httpCode === 403 || httpCode === 429 || httpCode === 503) {
      return {
        opportunityId: entry.id, url: entry.url, status: 'protected', httpCode, finalUrl, latencyMs,
        contentHash: prevRecord?.contentHash ?? null, previousHash: prevRecord?.contentHash ?? null, checkedAt,
        note: `HTTP ${httpCode} — server returned bot-protection / rate-limit challenge.`,
      };
    }

    if (httpCode >= 400) {
      return {
        opportunityId: entry.id, url: entry.url, status: 'broken', httpCode, finalUrl, latencyMs,
        contentHash: null, previousHash: prevRecord?.contentHash ?? null, checkedAt,
        note: `HTTP ${httpCode} error returned from origin.`,
      };
    }

    const body = await res.text();
    const contentHash = hashNormalizedContent(body);
    const previousHash = prevRecord?.contentHash ?? null;

    let status = 'verified';
    let note = `HTTP ${httpCode} reachable in ${latencyMs}ms.`;
    if (previousHash && previousHash !== contentHash) {
      status = 'changed';
      note = `Content hash changed (${previousHash} → ${contentHash}). Re-check eligibility rules & deadline.`;
    } else if (redirected) {
      status = 'redirected';
      note = `HTTP ${httpCode}; redirected to ${finalUrl}`;
    }

    return {
      opportunityId: entry.id, url: entry.url, status, httpCode, finalUrl, latencyMs,
      contentHash, previousHash, checkedAt, note,
    };
  } catch (err) {
    const latencyMs = Date.now() - started;
    const msg = err instanceof Error ? err.message : String(err);
    const causeMsg = err instanceof Error && err.cause instanceof Error ? err.cause.message : '';
    const combined = `${msg} ${causeMsg}`.trim();
    const isTimeoutOrTls = /abort|timeout|econnreset|cert|ssl|tls|fetch failed|cipher|handshake|dh key/i.test(combined);
    return {
      opportunityId: entry.id, url: entry.url,
      status: isTimeoutOrTls ? 'protected' : 'broken',
      httpCode: null, finalUrl: null, latencyMs,
      contentHash: prevRecord?.contentHash ?? null, previousHash: prevRecord?.contentHash ?? null, checkedAt,
      note: isTimeoutOrTls
        ? `TLS/network restriction (${combined.slice(0, 100)}). Portal may still open normally in browsers.`
        : `Request failed: ${combined.slice(0, 120)}`,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function runPool(items, worker, concurrency) {
  const results = new Array(items.length);
  let cursor = 0;
  async function next() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, next));
  return results;
}

async function main() {
  const source = await fs.readFile(OPPORTUNITIES_FILE, 'utf8');
  const entries = parseOpportunities(source);

  let prevSnapshot = { generatedAt: null, runner: 'none', records: {} };
  try {
    prevSnapshot = JSON.parse(await fs.readFile(SNAPSHOT_FILE, 'utf8'));
  } catch { /* first run */ }

  console.log(`Checking ${entries.length} official source URLs...`);
  const results = await runPool(entries, (entry) => checkOne(entry, prevSnapshot.records?.[entry.id]), CONCURRENCY);

  const records = {};
  const counts = {};
  for (const r of results) {
    records[r.opportunityId] = r;
    counts[r.status] = (counts[r.status] ?? 0) + 1;
    console.log(`  [${r.status.toUpperCase().padEnd(10)}] ${r.opportunityId.padEnd(24)} ${r.httpCode ?? '---'}  ${r.latencyMs ?? 0}ms`);
  }

  const snapshot = {
    generatedAt: new Date().toISOString(),
    runner: process.env.GITHUB_ACTIONS ? 'github-actions' : 'local-node-cli',
    records,
  };
  await fs.writeFile(SNAPSHOT_FILE, JSON.stringify(snapshot, null, 2) + '\n', 'utf8');
  console.log('\nSummary:', counts);
  console.log(`Saved snapshot to ${path.relative(ROOT, SNAPSHOT_FILE)}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
