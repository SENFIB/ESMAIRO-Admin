export const projectIcons = ['party', 'layers', 'globe', 'box', 'panels', 'store', 'chart'] as const;

interface Identity {
  id: string;
  name: string;
  icon: (typeof projectIcons)[number];
  color: string;
  order: number;
}

export type Project = Identity &
  (
    | { kind: 'module'; mode: 'mock' }
    | { kind: 'web'; url: string; embed: boolean }
    | { kind: 'pending' }
  );
export type ModuleProject = Extract<Project, { kind: 'module' }>;

// Only literal, canonical DNS names and static paths. No URL parameters or credentials.
export function fixedHttps(value: string) {
  const url = new URL(value);
  const dns = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
  if (
    url.protocol !== 'https:' ||
    !dns.test(url.hostname) ||
    url.port ||
    (value !== url.origin && value !== url.origin + url.pathname) ||
    !/^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]*$/.test(url.pathname)
  ) {
    throw new Error('Expected a fixed HTTPS origin and safe path');
  }
  return url;
}

export function parseManifest(input: unknown): Project {
  const m = input as Record<string, unknown>;
  if (
    !m ||
    typeof m.id !== 'string' ||
    !/^[a-z][a-z0-9-]{0,31}$/.test(m.id) ||
    typeof m.name !== 'string' ||
    !m.name.trim() ||
    m.name.length > 42 ||
    typeof m.color !== 'string' ||
    !/^#[0-9a-f]{6}$/i.test(m.color) ||
    typeof m.order !== 'number' ||
    !Number.isSafeInteger(m.order) ||
    m.order < 0 ||
    !projectIcons.some((icon) => icon === m.icon)
  )
    throw new Error('Invalid project identity');
  const fields = ['id', 'name', 'icon', 'color', 'order', 'kind'];
  if (m.kind === 'module' && m.mode === 'mock') fields.push('mode');
  else if (m.kind === 'web' && typeof m.url === 'string' && typeof m.embed === 'boolean') {
    fixedHttps(m.url);
    fields.push('url', 'embed');
  } else if (m.kind !== 'pending') throw new Error('Unsupported project kind or mode');
  if (Object.keys(m).some((key) => !fields.includes(key))) throw new Error('Unexpected manifest field');
  return input as Project;
}

export function register(entries: unknown[]): Project[] {
  const ids = new Set<string>();
  const origins = new Set<string>();
  return entries
    .map(parseManifest)
    .map((project) => {
      if (ids.has(project.id)) throw new Error(`Duplicate project: ${project.id}`);
      ids.add(project.id);
      if (project.kind === 'web') {
        const origin = new URL(project.url).origin;
        if (origins.has(origin)) throw new Error('Each web project needs a distinct origin');
        origins.add(origin);
      }
      return project;
    })
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}
