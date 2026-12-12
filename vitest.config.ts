import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // The Actions parser ships an ESM JSON schema that needs bundling on Node 22.
    deps: { optimizer: { ssr: { enabled: true, include: ['@actions/workflow-parser'] } } },
    include: ['tests/**/*.test.ts', 'projects/*/**/*.test.ts', 'templates/*/**/*.test.ts'],
  },
});
