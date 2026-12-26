/** Runs every check at once, one process per part, and prints what each one said. Run: npm test */
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
const jobs = [['check-story', 'story'], ['check-battle', 'builds'], ['check-battle', 'story'], ['check-battle', 'ember0'], ['check-battle', 'ember1'], ['check-battle', 'ember2'], ['check-battle', 'trials'], ['check-story', 'puzzles'], ['check-world']];
let failed = 0; const t0 = Date.now(), quiet = !process.argv.includes('--all');
const run = ([name, ...args]) => new Promise((res) => { let out = ''; const t = Date.now(), p = spawn(process.execPath, [new URL(`${name}.mjs`, import.meta.url).pathname, ...args]); p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; }); p.on('close', (c) => { if (c) failed++; const l = out.trim().split('\n'); console.log(`${c ? 'FAIL' : 'pass'} ${name} ${args.join(' ')} (${((Date.now() - t) / 1000).toFixed(0)}s)`); console.log((c ? l.filter((x) => !quiet || !x.startsWith('ok')).slice(0, 40) : quiet ? l.slice(-1) : l).map((x) => `  ${x.slice(0, 300)}`).join('\n')); res(); }); });
const lane = async () => { while (jobs.length) await run(jobs.shift()); };
await Promise.all(Array.from({ length: Math.max(2, Math.min(6, availableParallelism() - 2)) }, lane));
console.log(failed ? `${failed} checks failed` : `all checks passed in ${((Date.now() - t0) / 1000).toFixed(0)}s`); process.exit(failed ? 1 : 0);
