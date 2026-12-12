// Emberdeep Delve entry program (Node 22, stdlib only).
// Copies game/ and screenshots/ to the output directory and writes
// dossier.json with buildDossier from vendor/makefun-game.ts.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Never remove, rename, recreate or chmod the output directory itself:
// in the grader it is a root-owned mount point. Clear only its entries.
mkdirSync(outDir, { recursive: true });
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}

for (const name of ['game', 'screenshots']) {
  const src = join(repoRoot, name);
  if (!existsSync(src)) throw new Error(`missing ${name}/ in repository`);
  cpSync(src, join(outDir, name), { recursive: true });
}

// Copies arrive mode 0444/0555 from the read-only source; make them
// plainly readable/writable inside the output tree (0644 files, 0755 dirs).
const chmodTree = (p: string): void => {
  const st = statSync(p);
  if (st.isDirectory()) {
    chmodSync(p, 0o755);
    for (const entry of readdirSync(p)) chmodTree(join(p, entry));
  } else {
    chmodSync(p, 0o644);
  }
};
for (const name of ['game', 'screenshots']) chmodTree(join(outDir, name));

writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
}));
// writeFileSync's mode depends on the process umask (0660 under umask
// 0007); force 0644 so the dossier is world-readable in any environment.
chmodSync(join(outDir, 'dossier.json'), 0o644);
