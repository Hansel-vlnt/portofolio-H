import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const distHtmlPath = path.resolve('dist/index.html');
assert.ok(fs.existsSync(distHtmlPath), 'dist/index.html must exist before verification');

const html = fs.readFileSync(distHtmlPath, 'utf8');

// R-02: No em-dashes in rendered output.
assert.equal(html.includes('\u2014'), false, 'Rendered HTML must not contain em-dash characters');

// Every in-page anchor href="#..." must match a real id="..." in the document.
const ids = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g), (m) => m[1]));
const anchorTargets = Array.from(html.matchAll(/\bhref="#([^"]+)"/g), (m) => m[1]);
for (const target of anchorTargets) {
  assert.ok(ids.has(target), `Anchor #${target} has no matching id in dist/index.html`);
}

// Strict non-CV AI/MCP repository scope: verify 3 core repos exist and CV/excluded repos are absent.
const requiredAiRepos = [
  'https://github.com/Hansel-vlnt/Bludai',
  'https://github.com/Hansel-vlnt/ag-mcp-local-llm',
  'https://github.com/Hansel-vlnt/gemini-app-mcp',
];
for (const repo of requiredAiRepos) {
  assert.ok(html.includes(repo), `Missing verified AI/MCP repository link: ${repo}`);
}

const excludedRepos = [
  'mata-mata',
  'face-recog-Huggingface',
  'bloomVQG',
  'Lorn-Hub',
  'aigineer',
  'predikbanjir',
  'Klasifikasi-Berita-PKP',
  'n8n-nlp',
  'IGRS-Analysis',
  'CAT-NEW',
  'SimPerKaSa',
];
for (const excluded of excludedRepos) {
  assert.equal(
    html.includes(excluded),
    false,
    `Excluded or CV repository "${excluded}" must not appear in dist/index.html`
  );
}

// All modal <dialog> elements must declare closedby="any".
const dialogs = Array.from(html.matchAll(/<dialog\b[^>]*>/g), (m) => m[0]);
assert.equal(dialogs.length, 2, 'Expected exactly 2 accessible <dialog> modals');
for (const tag of dialogs) {
  assert.ok(tag.includes('closedby="any"'), `Dialog tag missing closedby="any": ${tag}`);
}

console.log('verify-portfolio PASS:', {
  anchorsChecked: anchorTargets.length,
  aiReposVerified: requiredAiRepos.length,
  excludedReposChecked: excludedRepos.length,
  dialogsVerified: dialogs.length,
});
