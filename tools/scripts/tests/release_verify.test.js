const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const {
  verifyRelease,
  verifyTagExecutionProvenance,
  createLegacyTransport,
} = require("../release_inspect.cjs");
const sha = "1".repeat(40),
  version = "1.2.3",
  skills = [{ id: "example" }];
const index = JSON.stringify(skills);
const workflows = ["ci", "codeql", "pages", "distribution-candidate"].map((name, i) => ({
  id: i + 1,
  path: `.github/workflows/${name}.yml`,
  head_sha: sha,
  head_branch: "v1.2.3",
  event: "workflow_dispatch",
  status: "completed",
  conclusion: "success",
}));
const manifest = {
  source_repository: "https://github.com/sickn33/agentic-awesome-skills",
  source_skills_index_sha256: crypto
    .createHash("sha256")
    .update(index + "\n")
    .digest("hex"),
  redirects: [
    {
      from: "https://sickn33.github.io/antigravity-awesome-skills/",
      to: "https://aaskills.tech/",
    },
  ],
};
let npmHead = sha;
let badNpm = false,
  drift = false,
  configured = false,
  latestFailed = false;
let deferredCi = false,
  remoteTagMoved = false,
  unprotected = false,
  canonicalCalls = 0,
  hostCalls = 0;
const deps = {
  activeCatalogProof: async () => null,
  legacyProof: async () => ({
    sha,
    checked_redirects: 1,
    webmasterVerification: "fixture",
  }),
  resolve: () => sha,
  snapshot: (_, file) =>
    file === "package.json"
      ? JSON.stringify({ version, name: "agentic-awesome-skills" })
      : file === "skills_index.json"
        ? index
        : JSON.stringify({ bundles: [{}] }),
  canonicalProof: async () => {
    canonicalCalls++;
    if (drift) throw new Error("generated drift");
    return { sha, regeneration: "no-drift" };
  },
  hostProof: async () => (
    hostCalls++,
    {
      status: configured ? "verified" : "not-configured",
      requiresClientReconnect: configured,
    }
  ),
  run: (command, args) => {
    if (command === "git") {
      if (args.includes("--porcelain")) return "";
      return sha;
    }
    const url = args.at(-1);
    let result;
    if (url.endsWith("commits/main")) result = { sha };
    else if (url.endsWith("branches/main"))
      result = { protected: !unprotected, commit: { sha } };
    else if (url.includes("releases/tags/"))
      result = { tag_name: "v1.2.3", published_at: "2026-10-18", draft: false };
    else if (url.includes("git/ref/tags/"))
      result = {
        object: { type: "commit", sha: remoteTagMoved ? "2".repeat(40) : sha },
      };
    else if (url.includes("/jobs?"))
      result = {
        jobs: [
          {
            name: "main-validation-and-sync",
            conclusion: "success",
            steps: [
              "Validate protected source diff with ephemeral snapshots",
            ].map((name) => ({
              name,
              conclusion: latestFailed || deferredCi ? "skipped" : "success",
            })),
          },
        ],
      };
    else if (url.includes("actions/runs"))
      result = {
        workflow_runs: latestFailed
          ? [...workflows, { ...workflows[0], id: 9, conclusion: "failure" }]
          : workflows,
      };
    else throw new Error("Unexpected API " + url);
    return JSON.stringify(result);
  },
  fetch: async (url) => {
    if (new URL(url).hostname === "registry.npmjs.org")
      return JSON.stringify({
        name: "agentic-awesome-skills",
        "dist-tags": { latest: badNpm ? "1.2.2" : version },
        versions: {
          [version]: { version, name: "agentic-awesome-skills", gitHead: npmHead, dist: { integrity: "fixture" } },
        },
      });
    if (url.endsWith("redirect-manifest.json")) return JSON.stringify(manifest);
    if (new URL(url).origin === "https://sickn33.github.io")
      return "https://aaskills.tech/";
    if (url.endsWith("/skills.json")) return index;
    if (url.endsWith("/plugins"))
      return "AAS Specialized Plugins | 1 AI coding workflow packs specialized plugin packs numberOfItems" + '<html><body><main><h1>AAS Packs</h1><p>Install related skills as one pack. Included skills. Using your pack.</p><section data-plugin-pack="example">Example</section><a href="/docs/plugins/">Install</a><a href="/core/">Catalog</a><a href="/plugins/aas-core/">Core plugin</a><a href="/skill/example/">Example</a></main></body></html>';
    if (url.endsWith("/llms.txt"))
      return "https://aaskills.tech/plugins Current release: V1.2.3. 1+";
    if (url.endsWith("/sitemap.xml")) return "<loc>https://aaskills.tech/plugins/aas-core/</loc>";
    if (url.endsWith("/robots.txt"))
      return "User-agent: GPTBot User-agent: OAI-SearchBot User-agent: ClaudeBot User-agent: PerplexityBot";
    return '<meta name="description" content="Browse the catalog of 1+ reusable skills for Codex, Claude Code, Cursor and Gemini CLI. AAS Core previews a plan from a GitHub release checkout.">Agentic Awesome Skills | AI Skills &amp; AAS Core SoftwareSourceCode<html><body><main><h1>AAS</h1><a href="/core/">Catalog</a><a href="/plugins/aas-core/">Core plugin</a></main></body></html>';
  },
};
assert.throws(
  () =>
    verifyTagExecutionProvenance("owner/repo", version, sha, (endpoint) => {
      if (endpoint === "branches/main")
        return { protected: true, commit: { sha: "2".repeat(40) } };
      if (endpoint.startsWith("git/ref/"))
        return { object: { type: "commit", sha } };
      if (endpoint.startsWith("releases/"))
        return { tag_name: "v1.2.3", published_at: "2026-10-18", draft: false };
      return { status: "diverged", merge_base_commit: { sha: "3".repeat(40) } };
    }),
  /ancestor/,
  "tag ancestry must be verified before executing its code",
);
assert.equal(verifyTagExecutionProvenance("owner/repo", version, sha, endpoint => {
  if (endpoint === "branches/main") return { protected: true, commit: { sha: "2".repeat(40) } };
  if (endpoint.startsWith("git/ref/")) return { object: { type: "commit", sha } };
  if (endpoint.startsWith("releases/")) return { tag_name: "v1.2.3", published_at: "2026-10-18", draft: false };
  return { status: "ahead", merge_base_commit: { sha } };
}).sha, sha, "protected main may advance beyond an immutable release");
(async () => {
  let result = await verifyRelease({ version, target: "npm", hosts: [] }, deps);
  assert.equal(result.complete, true, JSON.stringify(result));
  for (const badHead of [undefined, null, "", "short", "2".repeat(40)]) {
    npmHead=badHead;
    result=await verifyRelease({version,target:"npm",hosts:[]},deps);
    assert.equal(result.complete,false,'missing or wrong registry gitHead cannot certify an installable release');
    assert.equal(result.checks.find(c=>c.component==='npm').status,'blocked');
  }
  npmHead=sha;
  deferredCi = true;
  result = await verifyRelease({ version, target: "npm", hosts: [] }, deps);
  assert.equal(
    result.checks.find((row) => row.component === "required-ci-codeql-pages")
      .status,
    "blocked",
    "deferred main CI cannot attest release tests",
  );
  deferredCi = false;
  canonicalCalls = 0;
  hostCalls = 0;
  remoteTagMoved = true;
  result = await verifyRelease(
    { version, target: "npm", hosts: [{ host: "codex", config: "/fixture" }] },
    deps,
  );
  assert.equal(result.provenance.status, "blocked");
  assert.equal(canonicalCalls, 0, "unverified tag code must never run");
  assert.equal(hostCalls, 0, "unverified release must not launch a runtime");
  remoteTagMoved = false;
  unprotected = true;
  result = await verifyRelease({ version, target: "npm", hosts: [] }, deps);
  assert.equal(result.provenance.status, "blocked");
  assert.equal(canonicalCalls, 0);
  unprotected = false;
  badNpm = true;
  drift = true;
  latestFailed = true;
  result = await verifyRelease({ version, target: "npm", hosts: [] }, deps);
  assert.equal(result.complete, false);
  assert.equal(
    result.checks.filter((c) => c.status === "blocked").length,
    3,
    "independent failures remain visible",
  );
  badNpm = false;
  drift = false;
  latestFailed = false;
  configured = true;
  result = await verifyRelease(
    { version, target: "npm", hosts: [{ host: "codex", config: "/fixture" }] },
    deps,
  );
  assert.equal(result.machineChecksPassed, true);
  assert.equal(
    result.personalEnvironmentUpdated,
    false,
    "stdio alone cannot establish native session reload",
  );
  assert.equal(result.complete, true, "personal sessions do not block public release");
  result = await verifyRelease(
    {
      version,
      target: "npm",
      hosts: [{ host: "codex", config: "/fixture" }],
      "client-confirmed-head": sha,
    },
    deps,
  );
  assert.equal(result.complete, true);
  await assert.rejects(
    verifyRelease(
      { version, "client-confirmed-head": "short", hosts: [] },
      deps,
    ),
    /exact released head/,
  );
  const siteDeps = {
    ...deps,
    hostProof: () => assert.fail("default target invoked local host"),
    fetch: async url => {
      assert.notEqual(new URL(url).hostname, "registry.npmjs.org", "default target queried npm");
      return deps.fetch(url);
    },
    canonicalProof: async (commit, options) => {
      assert.equal(options.target, "github-site");
      return deps.canonicalProof(commit, options);
    },
  };
  const defaultArgs = require("../release_inspect.cjs").parseArgs(["--version", version]);
  result = await verifyRelease(defaultArgs, siteDeps);
  assert.equal(result.publicationTarget, "github-site");
  assert.equal(result.complete, true, JSON.stringify(result));
  assert.equal(result.releaseComplete, true);
  assert.equal(result.publicSurfaceAligned, true);
  assert.equal(result.fullDistributionComplete, false);
  assert.equal(result.personalEnvironmentUpdated, false);
  for (const component of ["npm", "local-mcp-hosts"]) {
    assert.equal(result.checks.find(c => c.component === component).status, "not-requested");
  }
  for (const [component, overrides] of [
    ["canonical-regeneration", { canonicalProof: async () => { throw new Error("generated drift"); } }],
    ["legacy-bridge", { legacyProof: async () => { throw new Error("legacy drift"); } }],
    ["live-catalog-and-seo", { fetch: url => url.endsWith("/skills.json") ? "[]" : siteDeps.fetch(url) }],
    ...["pages", "distribution-candidate", "codeql", "ci"].map(workflow => [
      "required-ci-codeql-pages",
      { run(command, args) {
        const response = JSON.parse(siteDeps.run(command, args));
        if (response.workflow_runs) {
          response.workflow_runs = response.workflow_runs.filter(run => run.path !== `.github/workflows/${workflow}.yml`);
        }
        return JSON.stringify(response);
      } },
    ]),
  ]) {
    const blocked = await verifyRelease(defaultArgs, { ...siteDeps, ...overrides });
    assert.equal(blocked.complete, false, component);
    assert.equal(blocked.releaseComplete, false, component);
    assert.equal(blocked.publicSurfaceAligned, false, component);
    assert.equal(blocked.checks.find(check => check.component === component).status, "blocked");
    assert.equal(blocked.checks.find(check => check.component === "npm").status, "not-requested");
  }
  await assert.rejects(() => verifyRelease({ version, target: "invalid" }, deps), /Unknown publication target/);
  const urls = ['/', '/plugins', '/sitemap.xml', '/llms.txt', '/robots.txt', '/skills.json'];
  async function auditWithResponses(respond, { elapsedMs = 0, legacy = siteDeps.legacyProof } = {}) {
    let now = Date.now(), attempts = 0;
    const visited = [], waits = [];
    const result = await verifyRelease({ version, target: 'github-site' }, {
      ...siteDeps,
      fetch: undefined,
      now: () => now,
      sleep: async (ms) => { waits.push(ms); now += ms; },
      activeCatalogProof: async () => { attempts++; visited.push([]); now += elapsedMs; return null; },
      legacyProof: legacy,
      fetchResponse: async (url) => {
        const pathname = new URL(url).pathname;
        visited.at(-1).push(pathname);
        return respond(pathname, attempts) ?? new Response(await deps.fetch(url));
      },
    });
    return { result, visited, waits };
  }

  for (const [retryAfter, expectedWait] of [['7', 7000], [null, 2000]]) {
    const { result, visited, waits } = await auditWithResponses((url, attempt) => (
      url === '/skills.json' && attempt === 1
        ? new Response('', { status: 429, headers: retryAfter ? { 'Retry-After': retryAfter } : undefined })
        : undefined
    ));
    assert.equal(result.complete, true);
    assert.deepEqual(waits, [expectedWait]);
    assert.deepEqual(visited, [urls, urls], 'every URL must pass in the same complete audit attempt');
    assert.equal(result.firstFailure.httpStatus, 429);
    assert.equal(result.firstFailure.retryAfterMs, retryAfter ? 7000 : null);
    assert.deepEqual(result.auditAttempts.map((attempt) => attempt.passed), [false, true]);
  }

  const scheduledAt = Math.ceil(Date.now() / 1000) * 1000 + 12000;
  const dated = await auditWithResponses((url, attempt) => url === '/' && attempt === 1
    ? new Response('', { status: 503, headers: { 'Retry-After': new Date(scheduledAt).toUTCString() } })
    : undefined);
  assert.equal(dated.result.complete, true);
  assert(dated.waits[0] >= 10000 && dated.waits[0] <= 13000);

  const tooLong = await auditWithResponses((url) => url === '/skills.json'
    ? new Response('', { status: 429, headers: { 'Retry-After': '990' } })
    : undefined);
  assert.equal(tooLong.result.complete, false);
  assert.equal(tooLong.result.transientRetryBudgetExhausted, true);
  assert.deepEqual(tooLong.waits, []);
  assert.equal(tooLong.visited.length, 1);

  const repeated = await auditWithResponses((url) => url === '/skills.json'
    ? new Response('', { status: 503 })
    : undefined, { elapsedMs: 28000 });
  assert.equal(repeated.visited.length, 2, 'elapsed failed audits and scheduled delays share one budget');
  assert.equal(repeated.result.transientRetryBudgetExhausted, true);
  assert.deepEqual(repeated.waits, [2000]);

  const permanent = await auditWithResponses((url) => {
    if (url === '/') return new Response('', { status: 429 });
    if (url === '/skills.json') return new Response('', { status: 404 });
  });
  assert.equal(permanent.result.complete, false);
  assert.equal(permanent.result.failures[0].httpStatus, 404);
  assert.deepEqual(permanent.waits, []);
  assert.equal(permanent.visited.length, 1);

  let bridgeRuns = 0;
  const bridgeRetry = await auditWithResponses(() => undefined, {
    legacy: async () => {
      if (++bridgeRuns === 1) throw Object.assign(new Error('legacy probe rate limited'), { httpStatus: 429, retryAfterMs: 3000 });
      return siteDeps.legacyProof();
    },
  });
  assert.equal(bridgeRetry.result.complete, true);
  assert.deepEqual(bridgeRetry.visited, [urls, urls]);
  assert.deepEqual(bridgeRetry.waits, [3000]);

  const legacyUrl = 'https://sickn33.github.io/antigravity-awesome-skills/skill/example/';
  function legacyTransportRun(responses) {
    const calls = [], sleeps = [], diagnostics = [];
    const transport = createLegacyTransport(async (url) => {
      calls.push(url);
      const next = responses.shift();
      if (next instanceof Error) throw next;
      return new Response(next.status === 200 ? 'ok' : '', {
        status: next.status,
        headers: next.headers,
      });
    }, {
      sleep: async (ms) => { sleeps.push(ms); },
      onRetry: (retry) => { diagnostics.push(retry); },
    });
    return { transport, calls, sleeps, diagnostics };
  }

  {
    const fixture = legacyTransportRun([
      { status: 503 },
      { status: 503, headers: { 'Retry-After': '3' } },
      { status: 200 },
    ]);
    const response = await fixture.transport.fetch(legacyUrl, { redirect: 'error' });
    assert.equal(response.status, 200, 'transient per-URL failures retry without dropping the URL');
    assert.equal(fixture.calls.length, 3);
    assert.deepEqual(fixture.sleeps, [1000, 3000], 'bounded backoff respects Retry-After');
    assert.deepEqual(
      fixture.transport.retries.map(({ attempt, delayMs, httpStatus, retryAfterMs }) => [attempt, delayMs, httpStatus, retryAfterMs]),
      [[1, 1000, 503, null], [2, 3000, 503, 3000]],
    );
    assert.equal(fixture.diagnostics.length, 2);
  }

  {
    const fixture = legacyTransportRun([{ status: 404 }, { status: 200 }]);
    const response = await fixture.transport.fetch(legacyUrl, { redirect: 'error' });
    assert.equal(response.status, 404);
    assert.equal(fixture.calls.length, 1, 'permanent HTTP errors fail immediately');
    assert.deepEqual(fixture.sleeps, []);
    const thrownFixture = legacyTransportRun([new Error('permanent validation mismatch')]);
    await assert.rejects(
      () => thrownFixture.transport.fetch(legacyUrl, {}),
      /permanent validation mismatch/,
      'permanent transport errors fail immediately',
    );
    assert.equal(thrownFixture.calls.length, 1);
    assert.deepEqual(thrownFixture.sleeps, []);
  }

  {
    const fixture = legacyTransportRun([
      { status: 503 },
      { status: 503 },
      { status: 503 },
      { status: 200 },
    ]);
    let failure;
    try {
      await fixture.transport.fetch(legacyUrl, {});
    } catch (error) {
      failure = error;
    }
    assert.equal(fixture.calls.length, 3, 'per-URL retries are bounded');
    assert.deepEqual(fixture.sleeps, [1000, 2000]);
    assert.equal(fixture.transport.retries.length, 2);
    assert.equal(fixture.transport.resolveError(failure).httpStatus, 503);
    assert.match(fixture.transport.resolveError(failure).message, /HTTP 503/);
    await assert.rejects(
      () => fixture.transport.fetch('https://sickn33.github.io/antigravity-awesome-skills/skill/other/', {}),
      /fetch failed/,
      'an exhausted URL pauses remaining legacy requests for the full-audit retry',
    );
    assert.equal(fixture.calls.length, 3, 'paused transport makes no new network requests');
  }

  {
    const fixture = legacyTransportRun([
      { status: 503, headers: { 'Retry-After': '990' } },
      { status: 200 },
    ]);
    let failure;
    try {
      await fixture.transport.fetch(legacyUrl, {});
    } catch (error) {
      failure = error;
    }
    assert.equal(fixture.transport.resolveError(failure).httpStatus, 503,
      'Retry-After beyond the per-URL bound is delegated to the full-audit retry budget');
    assert.match(fixture.transport.resolveError(failure).message, /HTTP 503/);
    assert.equal(fixture.calls.length, 1);
    assert.deepEqual(fixture.sleeps, []);
    assert.deepEqual(fixture.transport.retries, []);
  }

  console.log("release verification regressions passed");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
