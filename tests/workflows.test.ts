import { readFileSync } from 'node:fs';
import {
  convertWorkflowTemplate,
  NoOperationTraceWriter,
  parseWorkflow,
} from '@actions/workflow-parser';
import { expect, it } from 'vitest';
import { parse } from 'yaml';

const workflow = (name: string) => readFileSync(`.github/workflows/${name}.yml`, 'utf8');

it.each(['ci', 'deploy'])('validates %s with the GitHub Actions workflow schema', async (name) => {
  const result = parseWorkflow(
    { name: `${name}.yml`, content: workflow(name) },
    new NoOperationTraceWriter(),
  );
  expect(result.value).toBeTruthy();
  if (result.value) await convertWorkflowTemplate(result.context, result.value);
  expect(result.context.errors.getErrors()).toEqual([]);
});
it('runs the real local commands on pull requests without deployment credentials', () => {
  const source = workflow('ci');
  const config = parse(source);
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  expect(config.on).toHaveProperty('pull_request');
  expect(config.on).toHaveProperty('push');
  expect(config.on).toHaveProperty('workflow_dispatch');
  expect(source).not.toMatch(/secrets\.|wrangler deploy/);
  expect(pkg.devDependencies['@playwright/test']).toBeTruthy();
  const steps = config.jobs.check.steps.map((step: { run?: string }) => step.run).filter(Boolean);
  expect(steps).toEqual([
    'npm ci',
    'npm run check',
    'npm test',
    'npm run build',
    'npx playwright install --with-deps --only-shell chromium',
    'npm run test:e2e',
    'npm run dry-run',
  ]);
  for (const name of ['test', 'check', 'build', 'test:e2e', 'dry-run'])
    expect(pkg.scripts[name]).toBeTruthy();
  expect(pkg.scripts['dry-run']).toContain('--dry-run');
  const artifactStep = config.jobs.check.steps.find((step: { uses?: string }) =>
    step.uses?.startsWith('actions/upload-artifact@'),
  );
  expect(artifactStep.uses).toContain('b7c566a772e6b6bfb58ed0dc250532a479d7789f');
  expect(artifactStep.with.path).toBe('dist/');
  expect(artifactStep.with['if-no-files-found']).toBe('error');
});
it('only permits an explicit owner-gated deployment from main with both secrets', () => {
  const config = parse(workflow('deploy'));
  expect(Object.keys(config.on)).toEqual(['workflow_dispatch']);
  expect(config.jobs.verify.if).toContain('refs/heads/main');
  expect(config.jobs.verify.if).toContain('inputs.confirm');
  expect(config.jobs.publish.environment).toBe('esmairo-admin-production');
  const steps = config.jobs.publish.steps;
  expect(steps[0].env.DEPLOYER).toContain('ESMAIRO_ADMIN_DEPLOYER');
  expect(Object.keys(steps.at(-1).env)).toEqual(['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID']);
  expect(JSON.stringify(steps.slice(0, -1))).not.toContain('secrets.');
});
