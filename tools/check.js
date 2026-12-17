const fs = require('fs'), path = require('path'), assert = require('assert');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const { readExport, compute, defaultYear, firstAndInitial, levelsOf, BadFile } = new Function(src('stats.js') + ';return {readExport,compute,defaultYear,firstAndInitial,levelsOf,BadFile}')();
const sum = a => a.reduce((x, y) => x + y, 0);

for (const text of [src('sample.json'), ...process.argv.slice(2).map(f => fs.readFileSync(f, 'utf8'))]) {
  const file = readExport(JSON.parse(text));
  assert(file.years.includes(defaultYear(file)));
  for (const year of file.years) {
    const s = compute(file, year);
    assert(s.n > 0);
    assert.equal(sum(s.months.map(m => m[1])), s.n);
    assert.equal(sum(s.byDow), s.n);
    assert.equal(sum(s.starts.map(x => x[1])), s.n);
    assert(s.streak >= 1 && s.streak <= s.weeks.length && s.weeks.length <= s.span);
    assert(s.days <= s.n && s.doubles.length <= s.days);
    assert(s.people.every(p => /^\S+( \S\.)?$/.test(p.name)), 'names are first name + last initial');
    JSON.stringify(s);
  }
}
for (const bad of [null, {}, { format: 'podplay-wrapped/1', events: [] }, { format: 'podplay-wrapped/1', events: [{ start: '2026-01-01T00:00:00Z', players: [] }] },
  { format: 'podplay-wrapped/1', events: [{ start: '2026-01-01T00:00:00Z', end: '2026-01-01T01:00:00Z' }] }])
  assert.throws(() => readExport(bad), BadFile);

assert.deepEqual(['Ana R.', 'Ana Ruiz', 'ana maria ruiz', 'Zed'].map(firstAndInitial), ['Ana R.', 'Ana R.', 'ana M.', 'Zed']);
assert.deepEqual(levelsOf('Open Play - Advanced Beginner'), ['Advanced Beginner']);
assert.deepEqual(levelsOf('Upper-Intermediate League 3.5'), ['High Intermediate', '3.5 level', 'League']);

const on = (day, count) => Array.from({ length: count }, (_, i) => ({ start: `${day}T${10 + i}:00:00Z`, end: `${day}T${11 + i}:00:00Z`, tz: 'UTC', players: [] }));
const thin = readExport({ format: 'podplay-wrapped/1', events: [...on('2025-06-01', 3), ...on('2026-01-05', 9)] });
const busy = readExport({ format: 'podplay-wrapped/1', events: [...on('2025-06-01', 3), ...on('2026-01-05', 10)] });
assert.equal(defaultYear(thin, new Date(2026, 1, 28)), 2025);
assert.equal(defaultYear(thin, new Date(2026, 2, 1)), 2026);
assert.equal(defaultYear(busy, new Date(2026, 0, 20)), 2026);
assert.equal(defaultYear(thin, new Date(2027, 0, 20)), 2026);
console.log('stats ok');
