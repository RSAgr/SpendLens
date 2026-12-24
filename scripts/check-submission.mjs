import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const files = new Set(git('ls-files').split('\n'));
const required = [
  'README',
  'ARCHITECTURE',
  'BUILD_LOG',
  'DEVLOG',
  'RETRO',
  'TESTS',
  'PRICING_SOURCES',
  'MODEL_TIERS',
  'PROMPTS',
  'GTM',
  'UNIT_ECONOMICS',
  'CUSTOMER_CONVERSATIONS',
  'LANDING_COPY',
  'METRICS',
]
  .map((name) => name + '.md')
  .concat('.github/workflows/ci.yml');
function check(ok, label) {
  console.log(ok ? 'OK' : 'PENDING', label);
  if (!ok) process.exitCode = 1;
}
const missing = required.filter((file) => !files.has(file));
check(
  !missing.length,
  missing.length ? 'Missing tracked files: ' + missing.join(', ') : 'Required file paths tracked',
);
const dates = Array.from({ length: 6 }, (_, i) => '2026-12-' + (21 + i));
const days = [...new Set(git('log', '--format=%ad', '--date=short').split('\n'))].filter((day) =>
  dates.includes(day),
);
check(days.length >= 5, 'Commit dates within Dec 21–26: ' + days.sort().join(', '));
const log = readFileSync('BUILD_LOG.md', 'utf8').replaceAll('\r', '');
for (const [i, date] of dates.entries()) {
  const section = log
    .split(/^## /m)
    .find((block) => block.startsWith('Day ' + (i + 1) + ' — ' + date + '\n'));
  const fields = ['Hours worked', 'Shipped today', 'Learned', 'Stuck on', 'Tomorrow'];
  check(
    fields.every((field) => section?.includes('\n**' + field + ':** ')),
    'Log format ' + date,
  );
}
check(!git('status', '--porcelain'), 'Clean working tree');
console.log(
  'Check content, interviews, public links, latest CI, email delivery and mobile Lighthouse manually.',
);
