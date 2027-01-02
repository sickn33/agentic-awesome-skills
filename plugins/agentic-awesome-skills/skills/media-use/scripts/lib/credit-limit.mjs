import { existsSync, readFileSync } from "node:fs";
import { localPath } from "./local-path.mjs";

// A run's credit limit: the person's named total, in `.hyperframes/credit-limit.json` as {"credits": N}.
// What is spent is read back from the job log (`.hyperframes/heygen-jobs.jsonl`): the last credits a job key logged.

const read = (file) => (existsSync(file) ? readFileSync(file, "utf8") : "");

/** The limit set for this project, or undefined when the person named none. Unreadable is an error, never "none". */
export function creditLimit(projectDir) {
  const file = localPath(projectDir, ".hyperframes/credit-limit.json");
  if (!existsSync(file)) return undefined;
  const credits = JSON.parse(readFileSync(file, "utf8"))?.credits;
  if (!Number.isFinite(credits) || credits < 0)
    throw new Error(`${projectDir}/.hyperframes/credit-limit.json needs {"credits": <number>}`);
  return credits;
}

/** Credits already committed by jobs in this project, and the job keys behind them. */
export function creditsSpent(projectDir) {
  const charged = new Map();
  for (const row of read(localPath(projectDir, ".hyperframes/heygen-jobs.jsonl")).split("\n")) {
    if (!row) continue;
    const { key, credits } = JSON.parse(row);
    if (!key || !Number.isFinite(credits) || credits < 0) throw new Error("Invalid job entry");
    charged.set(key, credits);
  }
  return {
    total: [...charged.values()].reduce((a, b) => a + b, 0),
    keys: new Set([...charged].filter(([, c]) => c > 0).map(([k]) => k)),
  };
}

// An unpriced operation cannot honor a project credit limit.
export function refuseUnderLimit(projectDir, what) {
  const limit = creditLimit(projectDir);
  if (limit === undefined) return;
  throw Object.assign(new Error(
    `media-use cannot price ${what} under the project's credit limit of ${limit}. Stop and review the budget.`,
  ), { code: "CREDIT_LIMIT" });
}
