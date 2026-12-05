# Unicode Grapheme Limit Testing verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Supply input, limit, frontend and backend. Each observation has an integer count and boolean accepted. The string must be well formed and the limit counts extended grapheme clusters.

The JSON cap is 64 KiB with 16 levels and 4,096 lexical tokens. Input is capped at 4,096 UTF-16 units before segmentation.

## Run

Copy the complete code block to `verify.mjs` in a disposable workspace for a reviewed run. Use `node verify.mjs --self-test` for the synthetic assertions and `node verify.mjs --audit evidence.json` for explicitly supplied local evidence.

Exit 0 means the exercised profile produced no findings, or every self-test assertion ran successfully. Exit 1 from the audit means findings or incomplete evidence. Exit 2 is a structured input refusal. Runtime errors in a test fail the test process.

Spec, project policy, and compatibility findings have a `basis`. Missing evidence has `status: unverified`. The audit does not grant permission to perform the operation it is checking.

## Verification block

```javascript
import assert from 'node:assert/strict';
import { closeSync, constants, fstatSync, lstatSync, openSync, readSync } from 'node:fs';

const JSON_LIMIT = 65536;

class InputError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

function requireInput(ok, code = 'invalid_evidence') {
  if (!ok) throw new InputError(code);
}

function record(value, fields, code = 'invalid_record') {
  requireInput(value !== null && typeof value === 'object' && !Array.isArray(value), code);
  const names = fields.split(' ');
  requireInput(Object.keys(value).length === names.length &&
    names.every(name => Object.hasOwn(value, name)), code);
  return value;
}

function text(value, cap, code = 'invalid_text') {
  requireInput(typeof value === 'string' && value.length <= cap && value.isWellFormed(), code);
  return value;
}

function list(value, cap, code = 'list_limit') {
  requireInput(Array.isArray(value) && value.length <= cap, code);
  return value;
}

function integer(value, min, max, code = 'invalid_integer') {
  requireInput(Number.isSafeInteger(value) && value >= min && value <= max, code);
  return value;
}

function finding(code, basis, fields = {}) {
  return basis === 'unverified' ? { code, status: 'unverified', ...fields } : { code, basis, ...fields };
}

function boundedJSON(value) {
  const stack = [];
  let tokens = 0;
  let begin = -1;
  let escaped = false;
  for (let index = 0; index < value.length; index++) {
    const char = value[index];
    if (begin >= 0) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') {
        let after = index + 1;
        while (after < value.length && ' \t\r\n'.includes(value[after])) after++;
        const frame = stack.at(-1);
        if (frame && value[after] === ':') {
          const key = JSON.parse(value.slice(begin, index + 1));
          requireInput(!frame.has(key), 'duplicate_json_key');
          frame.add(key);
        }
        begin = -1;
      }
      continue;
    }
    if (char === '"') { begin = index; tokens++; }
    else if (char === '{' || char === '[') {
      stack.push(char === '{' ? new Set() : null);
      tokens++;
      requireInput(stack.length <= 16, 'json_depth_limit');
    } else if (char === '}' || char === ']') stack.pop();
    else if (char === ':' || char === ',') tokens++;
    requireInput(tokens <= 4096, 'json_token_limit');
  }
  return JSON.parse(value);
}

function auditInput(path) {
  const stat = lstatSync(path, { bigint: true });
  requireInput(stat.isFile(), 'regular_file_required');
  requireInput(stat.size <= JSON_LIMIT, 'byte_limit');
  const flags = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0);
  const fd = openSync(path, flags);
  try {
    const opened = fstatSync(fd, { bigint: true });
    requireInput(opened.isFile(), 'regular_file_required');
    requireInput(opened.size <= JSON_LIMIT, 'byte_limit');
    requireInput(opened.dev === stat.dev && opened.ino === stat.ino && opened.size === stat.size,
      'input_changed');
    const data = Buffer.alloc(JSON_LIMIT + 1);
    let used = 0;
    while (used < data.length) {
      const count = readSync(fd, data, used, data.length - used, null);
      if (!count) break;
      used += count;
    }
    requireInput(used <= JSON_LIMIT, 'byte_limit');
    return boundedJSON(new TextDecoder('utf-8', { fatal: true }).decode(data.subarray(0, used)));
  } finally {
    closeSync(fd);
  }
}

function expectError(code, fn) {
  assert.throws(fn, error => error instanceof InputError && error.code === code);
}

function main(args) {
  if (args.length === 1 && args[0] === '--self-test') {
    console.log(JSON.stringify({ status: 'pass', cases: selfTest() }));
    return;
  }
  try {
    requireInput(args.length === 2 && args[0] === '--audit', 'use_self_test_or_audit');
    const findings = inspect(auditInput(args[1]));
    console.log(JSON.stringify({ status: findings.length ? 'findings' : 'pass', findings }));
    process.exitCode = Number(Boolean(findings.length));
  } catch (error) {
    const code = error instanceof InputError ? error.code :
      error instanceof SyntaxError || error.code === 'ERR_ENCODING_INVALID_ENCODED_DATA' ? 'invalid_serialized_input' :
      ['ENOENT', 'EACCES', 'EPERM', 'EISDIR', 'ELOOP', 'ENOTDIR', 'ENAMETOOLONG', 'EBUSY', 'EIO',
        'ENXIO', 'EAGAIN'].includes(error.code) ? 'input_unavailable' : null;
    if (!code) throw error;
    console.log(JSON.stringify({ status: 'refused', code }));
    process.exitCode = 2;
  }
}

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });

function count(value) {
  text(value, 4096, 'invalid_unicode_input');
  let result = 0;
  for (const _ of segmenter.segment(value)) result++;
  return result;
}

function inspect(data) {
  const d = record(data, 'input limit frontend backend');
  const maximum = integer(d.limit, 0, 4096, 'invalid_limit');
  const observed = [d.frontend, d.backend].map(raw => {
    const result = record(raw, 'count accepted', 'invalid_observation');
    requireInput(typeof result.accepted === 'boolean', 'invalid_acceptance');
    return { count: integer(result.count, 0, 4096), accepted: result.accepted };
  });
  const measured = count(d.input);
  const expected = { count: measured, accepted: measured <= maximum };
  return observed.flatMap((value, index) => value.count === expected.count && value.accepted === expected.accepted
    ? [] : [finding('grapheme_contract_mismatch', 'project_policy',
      { boundary: index === 0 ? 'frontend' : 'backend', expected, actual: value })]);
}

function selfTest() {
  const input = 'e\u0301👩‍💻';
  const accept = { count: 2, accepted: true };
  assert.equal(count(input), 2);
  assert.equal(input.length, 7);
  const data = { input, limit: 2, frontend: accept, backend: accept };
  assert.deepEqual(inspect(data), []);
  const bad = inspect({ ...data, backend: { count: 7, accepted: false } })[0];
  assert.equal(bad.boundary, 'backend');
  assert.deepEqual(bad.expected, accept);
  assert.deepEqual(inspect({ ...data, input: input + 'x', frontend: { count: 3, accepted: false },
    backend: { count: 3, accepted: false } }), []);
  expectError('invalid_unicode_input', () => count('\uD800'));
  expectError('invalid_unicode_input', () => count('x'.repeat(4097)));
  expectError('duplicate_json_key', () => boundedJSON('{"input":"a","input":"b"}'));
  return ['positive', 'negative', 'over_limit', 'malformed', 'resource_limit', 'duplicate_json'];
}

main(process.argv.slice(2));
```
