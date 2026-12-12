import { register } from './manifest';

// Only public metadata is imported by both entry points.
const entries = import.meta.glob('../projects/*/manifest.json', { eager: true, import: 'default' });
export const projects = register(Object.values(entries));
