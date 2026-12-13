#!/usr/bin/env node
/**
 * Runs the backend (Jest, with coverage) and frontend (Vitest) suites and
 * writes docs/TEST_REPORT.md listing every test with its result.
 * Pass --integration to also run the MongoDB integration suite.
 *   node scripts/generate-test-report.mjs [--integration]
 */
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const tmp = join(root, 'docs', '.tmp');
mkdirSync(tmp, { recursive: true });

const run = (cmd, cwd) => {
  try {
    return execSync(cmd, { cwd, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
  } catch (error) {
    return `${error.stdout ?? ''}${error.stderr ?? ''}`; // failures are reported, not fatal
  }
};

const suites = [];
const backendOut = run(`npx jest --coverage --coverageReporters=text-summary --json --outputFile=${tmp}/backend.json`, join(root, 'backend'));
suites.push({ title: 'Backend: unit, API and repository-contract tests (Jest)', json: JSON.parse(readFileSync(`${tmp}/backend.json`, 'utf8')), coverage: backendOut.match(/=+ Coverage summary =+([\s\S]*?)=+/)?.[1]?.trim() });

if (process.argv.includes('--integration')) {
  run(`npx jest -c jest.integration.config.js --runInBand --json --outputFile=${tmp}/integration.json`, join(root, 'backend'));
  suites.push({ title: 'Backend: MongoDB integration tests (Jest + mongodb-memory-server)', json: JSON.parse(readFileSync(`${tmp}/integration.json`, 'utf8')) });
}

run(`npx vitest run --reporter=json --outputFile=${tmp}/frontend.json`, join(root, 'frontend'));
suites.push({ title: 'Frontend: component and page tests (Vitest + Testing Library)', json: JSON.parse(readFileSync(`${tmp}/frontend.json`, 'utf8')) });

const icon = (status) => (status === 'passed' ? '✅' : status === 'failed' ? '❌' : '⏭️');
const lines = ['# Test report', '', `Generated ${new Date().toISOString()} on Node ${process.version}.`, ''];

lines.push('| Suite | Passed | Failed | Total |', '| --- | ---: | ---: | ---: |');
for (const s of suites) lines.push(`| ${s.title} | ${s.json.numPassedTests} | ${s.json.numFailedTests} | ${s.json.numTotalTests} |`);
lines.push('');

for (const s of suites) {
  lines.push(`## ${s.title}`, '');
  if (s.coverage) lines.push('Coverage:', '', '```', s.coverage, '```', '');
  for (const file of s.json.testResults) {
    lines.push(`### \`${file.name.replace(root, '')}\``, '');
    for (const t of file.assertionResults) lines.push(`- ${icon(t.status)} ${[...t.ancestorTitles, t.title].join(' › ')}`);
    lines.push('');
  }
}

writeFileSync(join(root, 'docs', 'TEST_REPORT.md'), lines.join('\n'));
execSync(`rm -rf ${tmp}`);
console.log('Wrote docs/TEST_REPORT.md');
