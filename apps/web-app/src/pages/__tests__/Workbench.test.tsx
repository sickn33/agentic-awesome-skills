import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { renderWithRouter } from '../../utils/testUtils';
import { Workbench } from '../Workbench';
import { canonicalWorkbenchJson } from '../../utils/workbenchReview';
import { hash, selectionFixture } from '../../utils/__tests__/selectionEvidenceFixture';

const D1 = `sha256-${'1'.repeat(64)}`;
const D2 = `sha256-${'2'.repeat(64)}`;
const D3 = `sha256-${'3'.repeat(64)}`;
const D4 = `sha256-${'4'.repeat(64)}`;
const D5 = `sha256-${'5'.repeat(64)}`;

function stackFixture(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    schemaVersion: 2,
    name: 'reviewed-web-stack',
    catalog: { package: 'agentic-awesome-skills', version: '15.0.0', integrity: D1 },
    targets: [{ host: 'codex', scope: 'project' }],
    profile: {
      goals: ['build', 'test'],
      projectType: 'React web application',
      languages: ['typescript'],
      frameworks: ['react'],
      constraints: ['offline-capable'],
    },
    skills: [{ id: 'react-best-practices' }, { id: 'playwright-skill' }],
    ...overrides,
  };
}

function planFixture(reasonCode = 'AAS_MANAGED_DRIFT_APPROVED'): Record<string, unknown> {
  const plan = {
    schemaVersion: 2,
    kind: 'aas.stack-plan',
    digest: D5,
    payload: {
      schemaVersion: 2,
      kind: 'aas.stack-plan.payload',
      versions: {
        protocolVersion: '2025-06-18',
        coreVersion: '1.0.0',
        catalogSchemaVersion: '2.0.0',
      },
      manifestDigest: D2,
      catalog: { package: 'agentic-awesome-skills', version: '15.0.0', integrity: D1 },
      runtime: { package: 'agentic-awesome-skills', version: '15.0.0', integrity: 'sha512-runtime', closureDigest: D3 },
      target: { host: 'codex', scope: 'project', adapterVersion: '1.0.0', identityDigest: D4 },
      installedState: { digest: D2, entries: [] },
      desiredSkills: ['react-best-practices'],
      profile: {
        goals: ['build', 'test'],
        projectType: 'React web application',
        languages: ['typescript'],
        frameworks: ['react'],
        constraints: ['offline-capable'],
      },
      operations: [{
        kind: 'install',
        skillId: 'react-best-practices',
        sourceTreeDigest: D3,
        expectedTreeDigest: null,
        resultTreeDigest: D3,
        backupRequired: false,
      }],
      overrides: [{
        kind: 'managedDrift',
        skillId: 'react-best-practices',
        reasonCodes: [reasonCode],
      }],
      stateCommit: { previousDigest: D2, nextDigest: D4, position: 'final' },
    },
  };
  const payload = plan.payload;
  plan.digest = `sha256-${createHash('sha256').update(canonicalWorkbenchJson(payload)).digest('hex')}`;
  return plan;
}

async function boundPlanFixture(): Promise<Record<string, unknown>> {
  const stack = stackFixture();
  const manifestDigest = `sha256-${createHash('sha256').update(canonicalWorkbenchJson(stack)).digest('hex')}`;
  const plan = planFixture() as { digest: string; payload: Record<string, unknown> };
  plan.payload.manifestDigest = manifestDigest;
  plan.payload.desiredSkills = ['react-best-practices', 'playwright-skill'];
  plan.digest = `sha256-${createHash('sha256').update(canonicalWorkbenchJson(plan.payload)).digest('hex')}`;
  return plan;
}

function paste(label: 'Paste JSON', value: unknown, index = 0): void {
  const inputs = screen.getAllByLabelText(label);
  fireEvent.change(inputs[index], { target: { value: JSON.stringify(value) } });
}

describe('Workbench review UI', () => {
  it('invalidates results on edit and lets users cancel discarding their draft', () => {
    renderWithRouter(<Workbench />, { useProvider: false });
    const check = screen.getByRole('button', { name: 'Review pasted stack' });
    expect(check).toBeDisabled();
    paste('Paste JSON', stackFixture());
    fireEvent.click(check);
    expect(screen.getByText('reviewed-web-stack')).toBeVisible();
    paste('Paste JSON', { name: 'different' });
    expect(screen.queryByText('reviewed-web-stack')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Clear stack' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'Discard stack input' }), { key: 'Escape' });
    expect(screen.getAllByLabelText('Paste JSON')[0]).toHaveValue('{"name":"different"}');
    fireEvent.click(screen.getByRole('button', { name: 'Clear stack' }));
    fireEvent.click(screen.getByRole('button', { name: 'Discard stack input' }));
    expect(check).toBeDisabled();
  });

  it('loads the public recorded manifest and real CLI plan through the same import checks', async () => {
    renderWithRouter(<Workbench />, { useProvider: false });
    fireEvent.click(screen.getByRole('button', { name: 'Load recorded example' }));
    expect(screen.getByRole('status')).toHaveTextContent('Checking example artifacts');
    await screen.findByRole('heading', { name: 'AAS MCP contract review' });
    await screen.findByText('All bindings match');
    expect(screen.getByRole('heading', { name: 'Single-target change review' })).toBeInTheDocument();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
  it('withholds success and installation until a new evidence draft is reviewed or discarded', async () => {
    renderWithRouter(<Workbench />, { useProvider: false });
    fireEvent.click(screen.getByRole('button', { name: 'Load recorded example' }));
    await screen.findByText('All bindings match');
    const { evidence } = selectionFixture();
    evidence.payload.processTrace.calls.push({
      sequence: 3, attempt: 1, tool: 'get_skill', input: { id: 'one', includeContent: false },
      output: { ok: true, openedSkillId: 'two' }, canonicalInputBytes: 35, canonicalOutputBytes: 33,
    });
    evidence.digest = hash(evidence.payload);
    paste('Paste JSON', evidence, 2);
    const expectBlocked = () => {
      expect(screen.queryByText('Artifact consistency')).not.toBeInTheDocument();
      expect(screen.queryByText('All bindings match')).not.toBeInTheDocument();
      expect(screen.queryByText('Prepare installation preview')).not.toBeInTheDocument();
    };
    expectBlocked();
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted evidence' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('AAS_EVIDENCE_TRACE_READ_MISMATCH');
    expectBlocked();
    expect(screen.getByRole('heading', { name: 'Single-target change review' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Clear evidence' }));
    fireEvent.click(screen.getByRole('button', { name: 'Discard evidence input' }));
    await screen.findByText('All bindings match');
    expect(screen.getByText('Prepare installation preview')).toBeInTheDocument();
  });

  it('blocks preparation while reading a file and ignores a late read after clearing it', async () => {
    renderWithRouter(<Workbench />, { useProvider: false });
    paste('Paste JSON', stackFixture());
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted stack' }));
    const file = new File(['{}'], 'plan.json', { type: 'application/json' });
    let finishRead!: (value: ArrayBuffer) => void;
    const read = new Promise<ArrayBuffer>((resolve) => { finishRead = resolve; });
    Object.defineProperty(file, 'arrayBuffer', { value: () => read });
    fireEvent.change(screen.getByLabelText('Choose plan JSON'), { target: { files: [file] } });
    expect(screen.queryByText('Prepare installation preview')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear plan' }));
    fireEvent.click(screen.getByRole('button', { name: 'Discard plan input' }));
    finishRead(new TextEncoder().encode('{}').buffer);
    await read;
    expect(await screen.findByText('Prepare installation preview')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('reviews evidence in memory and replaces stale consistency results when the manifest changes', async () => {
    const { stack, evidence } = selectionFixture();
    const fetchSpy = vi.mocked(globalThis.fetch);
    renderWithRouter(<Workbench />, { useProvider: false });
    paste('Paste JSON', stack, 0);
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted stack' }));
    paste('Paste JSON', evidence, 2);
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted evidence' }));
    expect(await screen.findByRole('heading', { name: 'Selection evidence' })).toBeInTheDocument();
    await screen.findByText('All bindings match');
    expect(screen.getAllByText('Match')).toHaveLength(3);
    expect(screen.getByText(/do not authenticate its author/)).toBeInTheDocument();
    expect(screen.getByText(/verify IDs against the pinned catalog/)).toBeInTheDocument();
    paste('Paste JSON', { ...stack, name: 'a different stack' }, 0);
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted stack' }));
    expect(screen.queryByText('All bindings match')).not.toBeInTheDocument();
    await screen.findByText('Bindings need attention');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rejects changed evidence bytes before displaying its claims', async () => {
    const { evidence } = selectionFixture();
    evidence.payload.project.files[0].path = 'tampered.ts';
    renderWithRouter(<Workbench />, { useProvider: false });
    paste('Paste JSON', evidence, 2);
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted evidence' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Evidence digest does not match');
    expect(screen.queryByRole('heading', { name: 'Selection evidence' })).not.toBeInTheDocument();
  });
  beforeEach(() => vi.clearAllMocks());

  it('reviews a valid stack with text-only installation preparation and no execution actions', () => {
    renderWithRouter(<Workbench />, { route: '/workbench', path: '/workbench', useProvider: false });

    expect(screen.getByRole('heading', { level: 1, name: 'Review what your agent selected.' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Need a stack to review?' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Compare skills in the catalog' })).toHaveAttribute('href', '/core/');
    expect(screen.getByRole('link', { name: 'Validation and preview commands' })).toHaveAttribute('href', '/docs/aas-core/#validate-and-preview-the-plan');

    paste('Paste JSON', stackFixture());
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted stack' }));

    expect(screen.getByRole('heading', { level: 2, name: 'reviewed-web-stack' })).toBeInTheDocument();
    expect(screen.getByText('react-best-practices')).toBeInTheDocument();
    expect(screen.getByText('playwright-skill')).toBeInTheDocument();
    expect(screen.getByText('Declared identity only.', { exact: false })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^(install|apply|share)( |$)/i })).not.toBeInTheDocument();
    expect(window.location.search).toBe('');
  });

  it('reviews plan bindings, the saved profile, operations, and managed drift overrides', async () => {
    renderWithRouter(<Workbench />, { route: '/workbench', path: '/workbench', useProvider: false });

    paste('Paste JSON', planFixture(), 1);
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted plan' }));

    expect(await screen.findByRole('heading', { level: 2, name: 'Single-target change review' })).toBeInTheDocument();
    expect(screen.getByText('install')).toBeInTheDocument();
    expect(screen.getAllByText('react-best-practices')).toHaveLength(2);
    expect(screen.getAllByText('AAS_MANAGED_DRIFT_APPROVED', { exact: false })).toHaveLength(2);
    expect(screen.getByText('1 overrides')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Bound project profile' })).toBeInTheDocument();
  });

  it('shows a paired consistency gate after a bound stack and plan are both loaded', async () => {
    renderWithRouter(<Workbench />, { route: '/workbench', path: '/workbench', useProvider: false });
    paste('Paste JSON', stackFixture());
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted stack' }));
    paste('Paste JSON', await boundPlanFixture(), 1);
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted plan' }));

    expect(await screen.findByText('All bindings match')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Artifact consistency' })).toBeInTheDocument();
    for (const label of ['Manifest digest', 'Catalog identity', 'Selected skills', 'Plan target', 'Project profile']) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
    expect(screen.getAllByText('Match')).toHaveLength(5);
  });

  it('surfaces a selected-skill mismatch without hiding either valid artifact', async () => {
    renderWithRouter(<Workbench />, { route: '/workbench', path: '/workbench', useProvider: false });
    paste('Paste JSON', stackFixture());
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted stack' }));
    paste('Paste JSON', planFixture(), 1);
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted plan' }));

    expect(await screen.findByText('Bindings need attention')).toBeInTheDocument();
    expect(screen.getAllByText('Mismatch').length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { level: 2, name: 'reviewed-web-stack' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Single-target change review' })).toBeInTheDocument();
  });

  it('fails closed on schema drift and clears the previous review', () => {
    renderWithRouter(<Workbench />, { route: '/workbench', path: '/workbench', useProvider: false });

    paste('Paste JSON', stackFixture());
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted stack' }));
    expect(screen.getByText('reviewed-web-stack')).toBeInTheDocument();

    paste('Paste JSON', stackFixture({ unexpected: 'field' }));
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted stack' }));

    expect(screen.getByRole('alert')).toHaveTextContent('unsupported property');
    expect(screen.queryByText('reviewed-web-stack')).not.toBeInTheDocument();
  });

  it('rejects a plan whose digest no longer matches its canonical payload', async () => {
    const plan = planFixture();
    plan.digest = D5;
    renderWithRouter(<Workbench />, { route: '/workbench', path: '/workbench', useProvider: false });

    paste('Paste JSON', plan, 1);
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted plan' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('digest does not match');
    expect(screen.queryByRole('heading', { level: 2, name: 'Single-target change review' })).not.toBeInTheDocument();
  });

  it('rejects the retired discovery candidate override', async () => {
    const plan = planFixture();
    const payload = plan.payload as { overrides: Array<Record<string, unknown>> };
    payload.overrides[0] = {
      kind: 'discoveryCandidate',
      skillId: 'react-best-practices',
      reasonCodes: ['AAS_DISCOVERY_PROMOTED'],
    };
    renderWithRouter(<Workbench />, { route: '/workbench', path: '/workbench', useProvider: false });

    paste('Paste JSON', plan, 1);
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted plan' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('kind must equal "managedDrift"');
  });

  it('renders hostile schema-valid strings as text and never creates executable elements', async () => {
    const payload = '</script><img src=x onerror="globalThis.pwned=true">javascript:alert(1)';
    renderWithRouter(<Workbench />, { route: '/workbench', path: '/workbench', useProvider: false });

    paste('Paste JSON', planFixture(payload), 1);
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted plan' }));

    expect((await screen.findAllByText(payload, { exact: false })).length).toBeGreaterThan(0);
    expect(document.querySelector('.workbench-page script, .workbench-page img, .workbench-page svg, .workbench-page iframe')).toBeNull();
    expect(document.querySelector('.workbench-page [onerror], .workbench-page [onload], .workbench-page a[href^="javascript:"]')).toBeNull();
  });

  it('imports only the file explicitly supplied by the file input', async () => {
    renderWithRouter(<Workbench />, { route: '/workbench', path: '/workbench', useProvider: false });
    const file = new File([JSON.stringify(stackFixture())], 'aas-stack.json', { type: 'application/json' });
    Object.defineProperty(file, 'arrayBuffer', {
      value: vi.fn().mockResolvedValue(new TextEncoder().encode(JSON.stringify(stackFixture())).buffer),
    });

    fireEvent.change(screen.getByLabelText('Choose stack JSON'), { target: { files: [file] } });

    await waitFor(() => expect(screen.getByText('Valid stack loaded from file. Held in this page only.')).toBeInTheDocument());
    expect(screen.getByText('reviewed-web-stack')).toBeInTheDocument();
    expect(file.arrayBuffer).toHaveBeenCalledOnce();
  });

  it('keeps imported data in component memory and clears it on unmount', () => {
    const first = renderWithRouter(<Workbench />, { route: '/workbench', path: '/workbench', useProvider: false });
    paste('Paste JSON', stackFixture());
    fireEvent.click(screen.getByRole('button', { name: 'Review pasted stack' }));
    expect(screen.getByText('reviewed-web-stack')).toBeInTheDocument();

    first.unmount();
    renderWithRouter(<Workbench />, { route: '/workbench', path: '/workbench', useProvider: false });

    expect(screen.queryByText('reviewed-web-stack')).not.toBeInTheDocument();
    expect(screen.getByText('No artifact loaded')).toBeInTheDocument();
  });
});

it('hides installation preparation when imported artifacts disagree or fail validation', async () => {
  renderWithRouter(<Workbench />, { useProvider: false });
  paste('Paste JSON', stackFixture());
  fireEvent.click(screen.getByRole('button', { name: 'Review pasted stack' }));
  expect(screen.getByText('Prepare installation preview')).toBeInTheDocument();
  paste('Paste JSON', planFixture(), 1);
  fireEvent.click(screen.getByRole('button', { name: 'Review pasted plan' }));
  await screen.findByText('Bindings need attention');
  expect(screen.queryByText('Prepare installation preview')).not.toBeInTheDocument();
  paste('Paste JSON', { invalid: true }, 1);
  fireEvent.click(screen.getByRole('button', { name: 'Review pasted plan' }));
  expect(screen.queryByText('Prepare installation preview')).not.toBeInTheDocument();
});
