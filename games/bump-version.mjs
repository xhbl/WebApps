import fs from 'node:fs';
import path from 'node:path';

// Run with cwd = the game directory (as npm run does). Bumps both the vite
// version in package.json, its package-lock.json entries, and the APP_VERSION
// constant in the single-file HTML.
const pkgPath = path.resolve('package.json');
const pkgText = fs.readFileSync(pkgPath, 'utf8');
const pkg = JSON.parse(pkgText);

const parts = pkg.version.split('.');
parts[2] = String(parseInt(parts[2], 10) + 1);
const next = parts.join('.');
pkg.version = next;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + (pkgText.endsWith('\n') ? '\n' : ''));
console.log('Version bumped to:', next);

// Keep the root version and packages[""].version in package-lock.json in sync
// without reformatting the rest of the lockfile.
const lockPath = path.resolve('package-lock.json');
if (!fs.existsSync(lockPath)) {
  console.warn('package-lock.json not found, skipped');
} else {
  const lock = fs.readFileSync(lockPath, 'utf8');
  const withRoot = lock.replace(
    /^(  "version":\s*")[^"]+(")/m,
    (_match, prefix, suffix) => `${prefix}${next}${suffix}`
  );
  const withRootPkg = withRoot.replace(
    /("name":\s*"[^"]+",\r?\n      "version":\s*")[^"]+(")/,
    (_match, prefix, suffix) => `${prefix}${next}${suffix}`
  );
  if (withRootPkg === lock) {
    console.warn('Version fields not found in package-lock.json');
  } else {
    fs.writeFileSync(lockPath, withRootPkg);
    console.log('package-lock.json version bumped to:', next);
  }
}

// Each game's package name matches its single-file HTML basename.
const htmlName = `${pkg.name}.html`;
const htmlPath = path.resolve(htmlName);
if (!fs.existsSync(htmlPath)) {
  console.warn('Single-file HTML not found, skipped:', htmlName);
} else {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const updated = html.replace(
    /(APP_VERSION\s*=\s*)[^;]+/g,
    (_match, prefix) => `${prefix}"${next}"`
  );
  if (updated === html) {
    console.warn('APP_VERSION not found in:', htmlName);
  } else {
    fs.writeFileSync(htmlPath, updated);
    console.log('Single-file APP_VERSION bumped to:', next, 'in', htmlName);
  }
}
