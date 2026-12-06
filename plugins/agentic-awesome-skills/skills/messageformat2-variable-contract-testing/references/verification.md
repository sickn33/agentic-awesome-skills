# MessageFormat 2 Variable Contract Testing verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Supply locale, template, variables, expected and expected_diagnostics. Allowed locales are en, en-US and fr. Expected diagnostics is an ordered array of formatter error types. Variables are ASCII identifiers with a string or integer value.

The JSON is capped at 64 KiB, 16 levels and 4,096 lexical tokens. Pattern length is at most 4,096 units with 64 opening braces and bounded nesting. At most 16 variables are accepted, with text values of at most 1,024 units.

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

import { MessageFormat } from 'messageformat';

function compile(locale, source) {
  requireInput(['en', 'en-US', 'fr'].includes(locale), 'unsupported_locale');
  text(source, 4096, 'template_limit');
  let braces = 0;
  let depth = 0;
  for (const char of source) {
    if (char === '{') { braces++; depth++; }
    if (char === '}') depth = Math.max(0, depth - 1);
    requireInput(braces <= 64 && depth <= 4, 'template_structure_limit');
  }
  try {
    return new MessageFormat(locale, source);
  } catch (error) {
    if (error instanceof Error) throw new InputError('invalid_mf2_pattern');
    throw error;
  }
}

function format(locale, template, supplied) {
  requireInput(supplied && typeof supplied === 'object' && !Array.isArray(supplied),
    'invalid_variables');
  requireInput(Object.keys(supplied).length <= 16, 'variable_limit');
  const values = Object.create(null);
  for (const [name, value] of Object.entries(supplied)) {
    requireInput(/^[A-Za-z][A-Za-z0-9_]{0,31}$/.test(name) &&
      name !== 'constructor' && name !== 'prototype', 'invalid_variable_name');
    values[name] = typeof value === 'string' ? text(value, 1024) :
      integer(value, -1000000, 1000000, 'invalid_variable_value');
  }
  const diagnostics = [];
  const actual = compile(locale, template).format(values, error => {
    requireInput(diagnostics.length < 64, 'diagnostic_limit');
    diagnostics.push(typeof error.type === 'string' ? error.type : 'formatter_error');
  });
  return { actual, diagnostics };
}

function inspect(data) {
  const d = record(data, 'locale template variables expected expected_diagnostics');
  const expected = text(d.expected, 8192, 'expected_output_limit');
  const errors = list(d.expected_diagnostics, 64).map(item => text(item, 64));
  const result = format(d.locale, d.template, d.variables);
  const matches = result.actual === expected &&
    JSON.stringify(result.diagnostics) === JSON.stringify(errors);
  return matches ? [] : [finding('mf2_contract_mismatch', 'project_policy',
    { outputMatches: result.actual === expected, diagnostics: result.diagnostics })];
}

function selfTest() {
  const sample = { locale: 'en', template: 'Hello {$name}', variables: { name: 'Nora' },
    expected: 'Hello \u2068Nora\u2069', expected_diagnostics: [] };
  assert.deepEqual(inspect(sample), []);
  const missing = inspect({ ...sample, variables: { other: 'Nora' } })[0];
  assert.equal(missing.code, 'mf2_contract_mismatch');
  assert.ok(missing.diagnostics.includes('unresolved-variable'));
  const plural = '.input {$n :number}\n.match $n\none {{One file}}\n* {{Many files}}';
  assert.equal(format('en', plural, { n: 1 }).actual, 'One file');
  assert.equal(format('en', plural, { n: 2 }).actual, 'Many files');
  expectError('invalid_mf2_pattern', () => compile('en', 'Hello {$name'));
  expectError('template_structure_limit', () => compile('en', '{'.repeat(100)));
  return ['positive', 'negative', 'plural_one_and_fallback', 'malformed', 'resource_limit'];
}

main(process.argv.slice(2));
```
