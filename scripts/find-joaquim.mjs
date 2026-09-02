import { execSync } from 'node:child_process';

// Search every commit for "joaquim" (case-insensitive) in ANY file.
const commits = execSync('git log --format=%H', { encoding: 'utf8' }).trim().split('\n');
let found = 0;
for (const c of commits) {
  let out = '';
  try {
    // -i ignore case, search all files in that commit tree
    out = execSync(`git grep -i -l joaquim ${c} 2>/dev/null || true`, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] });
  } catch {}
  if (out.trim()) {
    found++;
    console.log(`\n=== commit ${c.slice(0, 8)} has "joaquim" in: ===`);
    console.log(out.trim());
  }
}
console.log(`\ncommits containing "joaquim" anywhere: ${found}`);

// Also grep the working tree for joaquim (non-node_modules)
try {
  const wt = execSync('git grep -i -l joaquim 2>/dev/null || true', { encoding: 'utf8' });
  console.log('\nWorking tree files with joaquim:\n' + (wt.trim() || '(none)'));
} catch {}

console.log('\n=== DONE ===');
