import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';
import { validateProjects } from '../scripts/projects';

it('discovers a copied folder in both real Vite bundles without modifying the shell', () => {
  const sandbox = mkdtempSync(join(tmpdir(), 'esmairo-test-'));
  try {
    for (const file of [
      'core',
      'src',
      'scripts',
      'worker',
      'projects',
      'public',
      'index.html',
      'vite.config.ts',
      'wrangler.jsonc',
      'tsconfig.json',
      'package.json',
    ]) {
      cpSync(file, join(sandbox, file), { recursive: true });
    }
    symlinkSync(resolve('node_modules'), join(sandbox, 'node_modules'), 'junction');
    cpSync('templates/module', join(sandbox, 'projects/sample-module'), { recursive: true });
    const projects = validateProjects(join(sandbox, 'projects'));
    expect(projects.some((project) => project.id === 'sample-module')).toBe(true);
    execFileSync(process.execPath, [resolve('node_modules/vite/bin/vite.js'), 'build'], {
      cwd: sandbox,
      env: { ...process.env, NODE_ENV: 'production', WRANGLER_SEND_METRICS: 'false' },
      timeout: 45000,
    });
    const assets = join(sandbox, 'dist/client/assets');
    const client = readdirSync(assets)
      .filter((name) => name.endsWith('.js'))
      .map((file) => readFileSync(join(assets, file), 'utf8'))
      .join('\n');
    expect(client).toContain('افزایش شمارنده');
    const worker = readFileSync(join(sandbox, 'dist/esmairo_admin/index.js'), 'utf8');
    expect(worker).toContain('sample-module');
    expect(worker).toContain('increment');
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
}, 60000);
