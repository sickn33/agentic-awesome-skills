<!--
 Copyright 2026 FlagOS Contributors

 Licensed under the Apache License, Version 2.0 (the "License");
 you may not use this file except in compliance with the License.
 You may obtain a copy of the License at

     http://www.apache.org/licenses/LICENSE-2.0

 Unless required by applicable law or agreed to in writing, software
 distributed under the License is distributed on an "AS IS" BASIS,
 WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 See the License for the specific language governing permissions and
 limitations under the License.
 -->

<!-- Modified file: adapted from upstream pipeline-state.md for the standalone skill inclusion (pinned to reviewed upstream revision 44b9edbd0f6252915993934da10d944fca7c366c); tightened Run A failure stop rule and timeout handling. -->

# Pipeline State Schema

State object that flows between skills during orchestrated execution on FlagOS 2.3 (pinned upstream revision `44b9edbd0f6252915993934da10d944fca7c366c`).

## Schema

```json
{
  "container": "<CONTAINER_NAME>",
  "vendor": "<GPU_VENDOR>",
  "release": "FlagOS 2.3",

  "install_stack": {
    "status": "PASS | PARTIAL | FAIL",
    "gate_passed": true,
    "packages": {
      "vllm": "PASS | FAIL",
      "flagtree": "PASS | FAIL | SKIPPED",
      "flaggems": "PASS | FAIL | SKIPPED",
      "flagcx": "PASS | SKIPPED | FAIL",
      "vllm_plugin_fl": "PASS | FAIL"
    },
    "flagcx_path": "/path/to/FlagCX | null",
    "network": {"github_mirror": true, "pypi_mirror": true},
    "python_version": "3.12",
    "errors": []
  },

  "env_verify": {
    "status": "PASS | FAIL | SKIPPED",
    "errors": [],
    "note": "Optional smoke check; SKIPPED when user skips or supplies no smoke model"
  },

  "model_verify": {
    "status": "PASS | PARTIAL | FAIL",
    "model_path": "<path>",
    "tensor_parallel_size": 8,
    "run_a": "PASS | FAIL",
    "run_b": "PASS | FAIL | SKIPPED",
    "recommended_stack": "full | base | none",
    "diff_conclusion": "BOTH_PASS | MULTICHIP_ERROR | ...",
    "host_results_dir": "/tmp/model-verify.XXXXXX",
    "errors": []
  },

  "perf_test": {
    "status": "PASS | PARTIAL | FAIL | SKIPPED",
    "accuracy": "SKIPPED",
    "profiles_passed": "5/5",
    "summary_table": "...",
    "errors": []
  }
}
```

## Gate Logic

Rules are evaluated strictly in this order; timeouts apply to every command (`timeout <seconds>` wrapping each `docker exec`, `pip install`, `git clone`, `make` and benchmark/test run, expiry = exit code 124/137 or timeout error recorded as `TIMEOUT` failure):

```
install-stack gate_passed == false OR timeout on required install step  →  STOP pipeline (status: FAIL)
install-stack gate_passed == true                                        →  continue

env-verify optional (user skipped or no smoke model)                     →  env_verify.status = "SKIPPED", continue
env-verify fatal error (segfault/OOM/device not found or mandatory timeout) → STOP (status: FAIL)
env-verify non-fatal error                                               →  continue (record in errors)

model-verify run_a == "FAIL" OR recommended_stack == "none"              →  STOP (status: FAIL, REGARDLESS of recommended_stack)
model-verify run_a == "PASS" AND (recommended_stack == "full" or "base") →  continue to perf-test on recommended_stack
model-verify command timeout (exit 124/137 or missing JSON result)       →  synthesize FAIL JSON if missing, STOP (status: FAIL)

perf-test runs ONLY IF model-verify run_a == "PASS" and recommended_stack in ("full", "base")
perf-test non-gate profile failure                                       →  continue remaining profiles, record counts (contributes to PARTIAL)
```

`diff_conclusion` comes from host-run `diff_analysis.py` after `docker cp` of result JSONs from container to `host_results_dir`; it classifies run statuses and error text only and never asserts numerical accuracy parity (`perf_test.accuracy` stays `"SKIPPED"` unless separately verified with explicit user approval).

## Overall Status Rule

- `PASS` — `install_stack.gate_passed == true`, `run_a == "PASS"` and `run_b == "PASS"` on full stack (`recommended_stack == "full"`), and all perf profiles pass. Optional `env_verify.status == "SKIPPED"` is reported explicitly and does not block `PASS`.
- `PARTIAL` — `run_a == "PASS"` but degraded stack (`recommended_stack == "base"` or `run_b` `FAIL`/`SKIPPED`), or some perf profiles failed. A user-requested skip of a non-gate required check yields `PARTIAL` with `SKIPPED` explicitly noted (never counted as PASS for that check).
- `FAIL` — install gate failed, `run_a == "FAIL"`, `recommended_stack == "none"`, fatal device/driver error, or required-stage timeout.

## Data Flow Between Skills

```
flagrelease (orchestrator)
    │
    ├── passes to install-stack-flagos:  container, vendor, vllm_target
    │   receives:                        install report (packages, gate_passed, flagcx_path)
    │
    ├── optional smoke scripts (from model-verify-flagos/scripts/): container, smoke model path (user-approved)
    │   receives:                        smoke result (PASS / FAIL / SKIPPED, timeout status)
    │
    ├── passes to model-verify-flagos:   container, vendor, model_path, tp_size, reviewed stack flags
    │   receives:                        run_a, run_b, recommended_stack, diff_offline/diff_serve (host results dir)
    │
    └── passes to perf-test-flagos:      container, model_path, tp_size, recommended_stack + matching flags
        receives:                        perf report with profiles_passed and summary_table (accuracy SKIPPED)
```
