import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const signatures = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\b(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{30,}/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /(?:CLOUDFLARE_API_TOKEN|CF_API_KEY|CLIENT_SECRET|PRIVATE_KEY|ACCESS_TOKEN)["']?\s*[:=]\s*["']?[a-z\d_-]{16,}/i,
  /https?:\/\/[^/\s:@]+:[^/\s@]+@[^/\s]+/,
  /[?&](?:access_token|api_key|secret|password|token)=[^&\s]{8,}/i,
];
const nativeDemo = process.argv.includes('--native-demo');
const localFile =
  /(?:^|\/)(?:\.env(?!\.example$|\.native$)|\.dev\.vars|secrets(?:$|[./])|.*\.(?:pem|pfx|p12|key)$|node_modules\/|dist\/)/;
const browserForbidden =
  /\b(?:localStorage|sessionStorage|CLOUDFLARE_API_TOKEN|CLOUDFLARE_ACCOUNT_ID)\b|__Secure-esmairo-/;
const productionOnlyForbidden = /worker\/module|support@party\.invalid/;
function check(file, browser = false) {
  const value = readFileSync(file, 'utf8');
  if (
    signatures.some((s) => s.test(value)) ||
    (browser && browserForbidden.test(value)) ||
    (browser && !nativeDemo && productionOnlyForbidden.test(value))
  ) {
    throw new Error(`Potential sensitive content in ${file}. Check manually; contents redacted.`);
  }
}
const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
  encoding: 'utf8',
})
  .split('\0')
  .filter(Boolean);
for (const name of files) {
  if (localFile.test(name)) throw new Error(`Private or generated path in Git: ${name}`);
  // Scan deployable source/config only; test fixtures intentionally contain hostile inputs.
  if (
    /^(?:core|src|projects|worker|scripts|templates)\//.test(name) &&
    existsSync(name) &&
    !/\.test\.[cm]?[jt]sx?$/.test(name) &&
    !/\.(?:webp|png|woff2)$/.test(name)
  )
    check(name);
}
const output = readdirSync('dist', { recursive: true, withFileTypes: true });
if (!existsSync('dist/client/index.html') || !existsSync('dist/esmairo_admin/index.js'))
  throw new Error('Missing Vite build');
const built = output.filter((entry) => entry.isFile());
for (const entry of built) {
  const file = join(entry.parentPath, entry.name);
  if (/\.(?:map|pem|key)$|^\.env|^\.dev\.vars/.test(entry.name))
    throw new Error(`Unexpected build file: ${file}`);
  if (!/\.(?:webp|png|woff2)$/.test(file)) check(file, file.startsWith(join('dist', 'client')));
}
console.log(`Checked ${files.length} source paths and ${built.length} build files.`);
