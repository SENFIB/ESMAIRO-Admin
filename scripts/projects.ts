import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseManifest, register } from '../core/manifest.ts';

export function validateProjects(root = 'projects') {
  const folders = readdirSync(root, { withFileTypes: true }).filter((item) => item.isDirectory());
  const manifests = folders.map(({ name }) => {
    const folder = join(root, name);
    const entry = parseManifest(JSON.parse(readFileSync(join(folder, 'manifest.json'), 'utf8')));
    if (name !== entry.id) throw new Error(`Folder must match project id: ${name}`);
    if (
      entry.kind === 'module' &&
      (!existsSync(join(folder, 'Panel.tsx')) || !existsSync(join(folder, 'server.ts')))
    ) {
      throw new Error(`Module ${name} needs Panel.tsx and server.ts`);
    }
    return entry;
  });
  if (!manifests.length) throw new Error('No projects configured');
  return register(manifests);
}
