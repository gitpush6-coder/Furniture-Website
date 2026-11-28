import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const PUBLIC_DIST = path.join(ROOT_DIR, 'public-side', 'dist');
const ADMIN_DIST = path.join(ROOT_DIR, 'admin-side', 'dist');
const COMBINED_DIST = path.join(ROOT_DIR, 'dist');
const COMBINED_ADMIN_DIST = path.join(COMBINED_DIST, 'admin');

function runBuild(cmd, label) {
  console.log(`\n[build-combined] Building ${label}: ${cmd}`);
  execSync(cmd, {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    env: {
      ...process.env,
      VITE_ADMIN_BASE: '/admin/',
    },
  });
}

function assertExists(targetPath, description) {
  if (!fs.existsSync(targetPath)) {
    throw new Error(`[build-combined] Missing required build artifact (${description}): ${targetPath}`);
  }
}

runBuild('npm --prefix public-side run build', 'public-side (/)');
runBuild('npm --prefix admin-side run build', 'admin-side (/admin/)');

assertExists(path.join(PUBLIC_DIST, 'index.html'), 'public index.html');
assertExists(path.join(PUBLIC_DIST, 'sw.js'), 'public PWA service worker');
assertExists(path.join(PUBLIC_DIST, 'manifest.webmanifest'), 'public PWA manifest');
assertExists(path.join(PUBLIC_DIST, 'offline.html'), 'public offline fallback');
assertExists(path.join(ADMIN_DIST, 'index.html'), 'admin index.html');

const adminHtml = fs.readFileSync(path.join(ADMIN_DIST, 'index.html'), 'utf8');
if (!adminHtml.includes('/admin/assets/')) {
  throw new Error('[build-combined] Expected admin-side/dist/index.html to reference /admin/assets/ paths.');
}

fs.rmSync(COMBINED_DIST, { recursive: true, force: true });
fs.mkdirSync(COMBINED_DIST, { recursive: true });
fs.cpSync(PUBLIC_DIST, COMBINED_DIST, { recursive: true });
fs.cpSync(ADMIN_DIST, COMBINED_ADMIN_DIST, { recursive: true });

assertExists(path.join(COMBINED_DIST, 'index.html'), 'combined root index.html');
assertExists(path.join(COMBINED_ADMIN_DIST, 'index.html'), 'combined /admin/index.html');

console.log('\n[build-combined] Unified dist/ created successfully:');
console.log(`  - Customer storefront: ${COMBINED_DIST}`);
console.log(`  - Admin portal (/admin/): ${COMBINED_ADMIN_DIST}`);
