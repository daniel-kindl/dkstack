/** Runs all checks. Those that do not need each other run side by side. */
import { spawn } from 'node:child_process';

/** Runs the scripts of `package.json` in order, and returns whether all of them passed. */
async function inOrder(...scripts: readonly string[]): Promise<boolean> {
  for (const script of scripts) {
    const start = performance.now();
    const { code, output } = await run(script);
    const time = ((performance.now() - start) / 1000).toFixed(1);
    // The output comes in one piece, so that two checks do not mix their lines.
    console.log(`\n${code === 0 ? 'PASS' : 'FAIL'} ${script}, ${time} s\n${output}`);
    if (code !== 0) return false;
  }
  return true;
}

function run(script: string): Promise<{ code: number | null; output: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn('npm', ['run', '--silent', script]);
    const parts: Buffer[] = [];
    child.stdout.on('data', (part: Buffer) => parts.push(part));
    child.stderr.on('data', (part: Buffer) => parts.push(part));
    child.on('error', reject);
    // A check that a signal stops has the code null, which is a failure too.
    child.on('close', (code) => {
      resolve({ code, output: Buffer.concat(parts).toString() });
    });
  });
}

// The type check writes the types of Astro, which the lint reads. So it comes first.
const isReady = await inOrder('typecheck');
const results = await Promise.all([
  inOrder('lint'),
  inOrder('format:check'),
  inOrder('build', 'test'),
]);
if (!isReady || results.includes(false)) process.exitCode = 1;
