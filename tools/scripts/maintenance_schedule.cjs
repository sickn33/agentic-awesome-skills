'use strict';
// Scheduling advice only; never reviews content, updates a branch or merges.

function extractBodyDependencies(body) {
  if (typeof body !== 'string' || !body.trim()) return [];
  const deps = new Set();
  for (const match of body.matchAll(/\b(?:depends on|blocked by|requires)\s+#(\d+)\b/gi)) {
    const id = Number(match[1]);
    if (Number.isSafeInteger(id) && id > 0) deps.add(id);
  }
  return [...deps];
}

function normalizeFileList(files) {
  if (!Array.isArray(files)) return [];
  return [...new Set(
    files
      .map((entry) => (typeof entry === 'string' ? entry : entry?.filename || entry?.path || ''))
      .filter((value) => typeof value === 'string' && value.length > 0),
  )];
}

function detectDependencyCycles(depMap) {
  const state = new Map(); // 0=unvisited, 1=visiting, 2=done
  const cycles = [];
  const stack = [];

  function visit(node) {
    state.set(node, 1);
    stack.push(node);
    for (const next of depMap.get(node) || []) {
      if (!depMap.has(next)) continue;
      const nextState = state.get(next) || 0;
      if (nextState === 1) {
        const start = stack.indexOf(next);
        if (start >= 0) cycles.push(stack.slice(start));
      } else if (nextState === 0) {
        visit(next);
      }
    }
    stack.pop();
    state.set(node, 2);
  }

  for (const node of depMap.keys()) {
    if (!state.get(node)) visit(node);
  }
  return cycles;
}

function schedule(state, pulls, options = {}) {
  const latest = new Map();
  for (const attempt of state.attempts || []) {
    for (const result of attempt.results || []) {
      latest.set(result.prNumber || result.pr || result.number, result);
    }
  }
  const pending = pulls.filter((p) => p.state === 'open');
  const openSet = new Set(pending.map((p) => p.number));

  const explicitDeps = options.dependencies || state.dependencies || {};
  const depMap = new Map();
  for (const pr of pending) {
    const raw = [
      ...(Array.isArray(explicitDeps[pr.number]) ? explicitDeps[pr.number] : []),
      ...(Array.isArray(explicitDeps[String(pr.number)]) ? explicitDeps[String(pr.number)] : []),
      ...extractBodyDependencies(pr.body),
    ];
    const openDeps = [...new Set(raw.map(Number).filter((id) => id !== pr.number && openSet.has(id)))].sort((a, b) => a - b);
    depMap.set(pr.number, openDeps);
  }
  const dependencyCycles = detectDependencyCycles(depMap);

  const filesByPr = new Map();
  const providedFiles = options.changedFilesByPr || {};
  for (const pr of pending) {
    const files = normalizeFileList(providedFiles[pr.number] ?? providedFiles[String(pr.number)] ?? pr.files);
    filesByPr.set(pr.number, new Set(files));
  }

  const overlaps = [];
  const overlapsByPr = new Map(pending.map((p) => [p.number, new Set()]));
  for (let i = 0; i < pending.length; i += 1) {
    for (let j = i + 1; j < pending.length; j += 1) {
      const a = pending[i].number;
      const b = pending[j].number;
      const setA = filesByPr.get(a);
      const setB = filesByPr.get(b);
      if (!setA.size || !setB.size) continue;
      const sharedPaths = [...setA].filter((file) => setB.has(file)).sort();
      if (sharedPaths.length) {
        overlaps.push({ prs: [a, b].sort((x, y) => x - y), sharedPaths });
        overlapsByPr.get(a).add(b);
        overlapsByPr.get(b).add(a);
      }
    }
  }

  const items = pending.map((pr) => {
    const result = latest.get(pr.number);
    let action = 'intake';
    let reason = 'Inspect current content and required checks';
    if (pr.draft) {
      action = 'defer';
      reason = 'Leave the draft untouched and continue independent work. Recheck when ready for review.';
    } else if (pr.mergeable_state === 'dirty') {
      action = 'repair';
      reason = 'Resolve conflicts before validation';
    } else if (pr.mergeable_state === 'behind') {
      action = 'align';
      reason = 'Align this PR only when selected next; then refresh evidence';
    } else if (result?.headSha === pr.head.sha && result.status === 'blocked') {
      action = 'repair';
      reason = result.reason || result.nextAction;
    } else if (result?.headSha === pr.head.sha && result.prepared) {
      action = 'merge';
      reason = 'Delegate to sole protected merge authority; it must validate exact-head review or an authenticated receipt and all current checks';
    }

    const waitingOnDependencies = depMap.get(pr.number) || [];
    const overlapsWith = [...(overlapsByPr.get(pr.number) || [])].sort((a, b) => a - b);
    if (waitingOnDependencies.length) {
      reason += ` (advisory: depends on open PR ${waitingOnDependencies.map((n) => `#${n}`).join(', ')})`;
    }
    if (overlapsWith.length) {
      reason += ` (advisory: shares paths with ${overlapsWith.map((n) => `#${n}`).join(', ')}; align others only when selected next)`;
    }

    return {
      pr: pr.number,
      head: pr.head.sha,
      action,
      reason,
      waitingOnDependencies,
      overlapsWith,
      overlapCount: overlapsWith.length,
    };
  });

  const rank = { merge: 0, intake: 1, align: 2, repair: 3, defer: 4 };
  items.sort((a, b) =>
    (a.waitingOnDependencies.length > 0 ? 1 : 0) - (b.waitingOnDependencies.length > 0 ? 1 : 0)
    || rank[a.action] - rank[b.action]
    || a.overlapCount - b.overlapCount
    || state.prs.indexOf(a.pr) - state.prs.indexOf(b.pr),
  );

  return {
    advisory: true,
    next: items[0] || { action: 'verify', reason: 'All PRs resolved; verify exact main CI/CodeQL' },
    pending: items,
    overlaps,
    dependencyCycles,
    continueIndependentWork: items.some((i) => i.action !== 'defer' && i.action !== 'repair' && i.waitingOnDependencies.length === 0),
    rules: [
      'Complete repairs and dependency ordering before full validation.',
      'Align only the selected next PR; a base change invalidates merge evidence.',
      'Include release notes in the final planned source PR when a release is authorized.',
      'A blocked PR does not stop independent authorized work.',
      'Never automatically retry an uncertain write or attest semantic review.',
    ],
  };
}

module.exports = { schedule, extractBodyDependencies };
