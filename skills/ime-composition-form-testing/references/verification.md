# IME Composition Form Testing verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use keys events and observed. Each event has type, value, isComposing, key and repeat. Use empty strings for non-applicable text and false for absent flags in the normalized capture. Each observed submission has index and value.

The reader caps JSON at 64 KiB, 16 nesting levels and 4,096 lexical tokens before parsing. Permit up to 128 events and submissions with values no longer than 1,024 UTF-16 units.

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

function replay(events) {
  let active = false;
  let value = '';
  const submissions = [];
  let index = 0;
  for (const raw of list(events, 128, 'event_limit')) {
    const event = record(raw, 'type value isComposing key repeat', 'invalid_event');
    requireInput(['compositionstart', 'compositionend', 'input', 'keydown'].includes(event.type),
      'invalid_event_type');
    requireInput(typeof event.isComposing === 'boolean' && typeof event.repeat === 'boolean',
      'invalid_event_flags');
    const latest = text(event.value, 1024, 'invalid_input_value');
    const key = text(event.key, 32, 'invalid_key');
    if (event.type === 'compositionstart') active = true;
    if (event.type === 'input' || event.type === 'compositionend') value = latest;
    if (event.type === 'compositionend') active = false;
    if (event.type === 'keydown' && key === 'Enter' && !event.repeat && !event.isComposing && !active) {
      submissions.push({ index, value });
    }
    index++;
  }
  return submissions;
}

function inspect(data) {
  const input = record(data, 'events observed');
  const expected = replay(input.events);
  const actual = list(input.observed, 128, 'submission_limit').map(raw => {
    const row = record(raw, 'index value', 'invalid_submission');
    return { index: integer(row.index, 0, 127), value: text(row.value, 1024) };
  });
  if (JSON.stringify(expected) !== JSON.stringify(actual)) {
    return [finding('submission_sequence_mismatch', 'project_policy',
      { expectedIndices: expected.map(s => s.index), observedIndices: actual.map(s => s.index) })];
  }
  return [];
}

function sample(type, value = '', key = '', isComposing = false, repeat = false) {
  return { type, value, key, isComposing, repeat };
}

function selfTest() {
  const events = [
    sample('compositionstart'), sample('input', 'n'),
    sample('keydown', '', 'Enter', true), sample('compositionend', '日本'),
    sample('keydown', '', 'Enter'), sample('keydown', '', 'Enter', false, true),
  ];
  assert.deepEqual(replay(events), [{ index: 4, value: '日本' }]);
  assert.deepEqual(inspect({ events, observed: [{ index: 4, value: '日本' }] }), []);
  assert.equal(inspect({ events, observed: [{ index: 2, value: 'n' }] })[0].code,
    'submission_sequence_mismatch');
  assert.equal(inspect({ events, observed: [{ index: 4, value: '日' }] })[0].code,
    'submission_sequence_mismatch');
  expectError('invalid_event_flags', () => replay([{ ...events[0], isComposing: 'yes' }]));
  expectError('event_limit', () => replay(Array(129).fill(events[0])));
  return ['positive', 'negative', 'committed_payload', 'malformed', 'resource_limit'];
}

main(process.argv.slice(2));
```
