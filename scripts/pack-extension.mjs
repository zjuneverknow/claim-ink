import { execFileSync } from 'node:child_process';
import { globSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { sep } from 'node:path';

// Run from the repository root with Node 24. Keep local files and Git history out of both ZIPs.
const collect = (...patterns) => globSync(patterns)
  .map(path => path.split(sep).join('/')).sort();
const extension = [
  'manifest.json', 'docs/README.pdf',
  ...collect('assets/icons/*.{png,svg}', 'data/documents/*.json',
    'pages/reader/*.{html,css,js}', 'src/**/*.{html,css,js}'),
];
const project = [
  ...extension, '.gitignore', 'README.md', 'package.json', 'package-lock.json',
  'docs/DECISIONS.md', 'docs/DEVLOG.md', 'docs/TRACEABILITY.md',
  ...collect('docs/screenshots/*.png', 'tests/**/*.{js,mjs}', 'scripts/*.mjs'),
];

mkdirSync('dist', { recursive: true });
function pack(name, files) {
  // Info-ZIP adds entries to existing archives. Always start with a fresh file.
  const temp = `dist/.${name}-${process.pid}.zip`;
  const archive = `dist/${name}.zip`;
  try {
    if (process.platform === 'win32') {
      execFileSync('tar.exe', ['-a', '-cf', temp, ...files], { stdio: 'inherit' });
    } else {
      execFileSync('zip', ['-q', '-X', temp, ...files], { stdio: 'inherit' });
    }
    renameSync(temp, archive);
    console.log(`Built ${archive} (${files.length} files)`);
  } finally {
    rmSync(temp, { force: true });
  }
}

pack('claim-ink-extension', extension);
pack('claim-ink-project', project);
