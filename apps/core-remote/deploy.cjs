const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const receipt = require("./dist/build-receipt.json");

const endpoint = "https://aas-core.aas-core-remote.workers.dev";
const wrangler = path.join(__dirname, "node_modules", ".bin", "wrangler");
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function childEnvironment(env) {
  const { GH_TOKEN, AAS_QUOTA, ...rest } = env;
  return rest;
}

function wrangle(args, quiet = false) {
  return execFileSync(wrangler, [...args, "--config", "wrangler.jsonc"], {
    cwd: __dirname,
    encoding: "utf8",
    stdio: ["ignore", "pipe", quiet ? "pipe" : "inherit"],
    timeout: 300000,
    env: { ...childEnvironment(process.env), CI: "true", WRANGLER_SEND_METRICS: "false" },
  });
}

function activeVersion() {
  const { versions } = JSON.parse(wrangle(["deployments", "status", "--json"]));
  assert.equal(versions.length, 1, "Expected a single active Worker version");
  assert.equal(versions[0].percentage, 100);
  assert.match(versions[0].version_id, uuid);
  return versions[0].version_id;
}

async function health() {
  const response = await fetch(endpoint + "/health", { signal: AbortSignal.timeout(10000) });
  assert.ok(response.ok, "Worker health check failed: " + response.status);
  const result = await response.json();
  assert.equal(result.service, "AAS Core");
  return result;
}

function compareVersions(left, right) {
  assert.match(left, /^\d+\.\d+\.\d+$/);
  assert.match(right, /^\d+\.\d+\.\d+$/);
  const a = left.split(".").map(Number);
  const b = right.split(".").map(Number);
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

assert.match(receipt.runtimeDigest, /^[0-9a-f]{64}$/);
function matchesCandidate(result, enableAt = null) {
  return result.version === "0.1.11" &&
    (result.quotaEnabledAt ?? null) === enableAt &&
    result.runtimeDigest === receipt.runtimeDigest &&
    result.catalogVersion === receipt.version &&
    result.catalogDigest === receipt.catalogDigest &&
    result.reviewedDigest === receipt.reviewedDigest &&
    result.searchableSkills === receipt.skillCount;
}

async function verifyCandidate(enableAt) {
  for (let attempt = 1; attempt <= 6; attempt++) {
    const result = await health();
    if (matchesCandidate(result, enableAt)) {
      assert.equal(result.reviewedSkills, receipt.reviewedSkills);
      assert.equal(result.skills, receipt.skillCount);
      const environment = { ...childEnvironment(process.env), AAS_MCP_URL: endpoint + "/mcp/v1" };
      delete environment.CLOUDFLARE_API_TOKEN;
      execFileSync(process.execPath, [path.join(__dirname, "live-smoke.cjs")], {
        env: environment, stdio: "inherit", timeout: 90000,
      });
      execFileSync(process.execPath, [path.join(__dirname, "live-smoke.cjs")], {
        env: {...environment, AAS_MCP_URL: endpoint + "/mcp"}, stdio:"inherit", timeout:90000,
      });
      return;
    }
    if (attempt < 6) await new Promise((resolve) => setTimeout(resolve, 3000));
  }
  throw Error("The deployed catalog did not converge to the verified release");
}

// Set the secret together with the new Worker version, only on the first
// deployment. Subsequent deployments preserve the bound secret, including its
// day key. A change of ledger or key requires an explicit migration.
function bindLedger(config, deploy) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aas-core-"));
  try {
    const file = path.join(dir, "bindings.json");
    fs.writeFileSync(file, JSON.stringify({ AAS_QUOTA: JSON.stringify(config) }), { mode: 0o600, flag: "wx" });
    return deploy(["deploy", "--secrets-file", file], true);
  } catch {
    // Never print child process output that could include secret material.
    throw Error("Unknown ledger deployment outcome. Inspect the active Worker.");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function deploymentPlan(previous, config, now) {
  const current = previous.quotaEnabledAt ?? null;
  if (current !== null) {
    assert.ok(Number.isSafeInteger(current) && current > 0 && current % 60000 === 0, "Invalid deployed ledger schedule");
    assert.ok(!config || current === config.enableAt, "Refusing a ledger schedule change");
    return { enableAt: current, bind: false };
  }
  if (!config) return { enableAt: null, bind: false };
  assert.ok(config.enableAt - now >= 15 * 60000, "Allow at least fifteen minutes before ledger activation");
  return { enableAt: config.enableAt, bind: true };
}

async function checkLedger(config) {
  try {
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(config.connection, {
      arrayMode: true, fetchOptions: { redirect: "manual", signal: AbortSignal.timeout(10000) },
    });
    // A deliberately wrong day returns 6 without changing any counters.
    const [[login, elevated, canRead, canWrite, status]] = await sql`
      SELECT current_user, pg_has_role(current_user, 'neon_superuser', 'member'),
        has_table_privilege('aas_quota.windows', 'select'),
        has_table_privilege('aas_quota.daily', 'update'),
        aas_quota.admit(-1,repeat('0',64),1,false)`;
    if (login !== "aas_admission" || elevated !== false || canRead !== false || canWrite !== false || status !== 6)
      throw Error();
  } catch {
    throw Error("Failed the restricted ledger connectivity and permission check");
  }
}

async function main() {
  assert.ok(receipt.assets <= 20000);
  const { quotaConfig } = await import("./quota.mjs");
  const config = process.env.AAS_QUOTA ? quotaConfig(process.env) : null;
  const previousVersion = activeVersion();
  const previous = await health();
  assert.ok(compareVersions(receipt.version, previous.catalogVersion) >= 0, "Refusing a catalog downgrade");
  const { enableAt, bind } = deploymentPlan(previous, config, Date.now());
  if (matchesCandidate(previous, enableAt)) {
    await verifyCandidate(enableAt);
    return;
  }

  if (bind) await checkLedger(config);
  assert.equal(activeVersion(), previousVersion, "Worker changed during deploy preparation");
  const output = bind ? bindLedger(config, wrangle) : wrangle(["deploy"]);
  const candidate = output.match(/Current Version ID: ([0-9a-f-]+)/i)?.[1];
  assert.match(candidate || "", uuid, "Unknown deploy outcome; inspect the active Worker");
  console.log("Current Version ID: " + candidate);
  try {
    assert.equal(activeVersion(), candidate, "Candidate is not the active Worker version");
    await verifyCandidate(enableAt);
  } catch (error) {
    if (activeVersion() !== candidate) throw error;
    process.stdout.write(wrangle(["rollback", previousVersion, "--message", "Restore previous AAS Core after smoke-test failure"]));
    assert.equal(activeVersion(), previousVersion, "Rollback did not restore the previous Worker version");
    throw error;
  }
}

module.exports = { matchesCandidate, bindLedger, childEnvironment, deploymentPlan, checkLedger };

if (require.main === module) main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
