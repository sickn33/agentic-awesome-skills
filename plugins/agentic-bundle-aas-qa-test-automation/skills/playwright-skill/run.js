#!/usr/bin/env node
/**
 * Universal Playwright Executor for Claude Code
 *
 * Executes Playwright automation code from:
 * - File path: node run.js script.js
 * - Inline code: node run.js 'await page.goto("...")'
 * - Stdin: cat script.js | node run.js
 *
 * Runs each invocation in a private temporary directory while preserving
 * module resolution from the skill directory.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { randomUUID } = require('crypto');
const callerDir = process.cwd();

function inputFile(pathValue) {
  const target = path.resolve(callerDir, pathValue);
  const stat = fs.lstatSync(target);
  if (stat.isSymbolicLink() || !stat.isFile()) throw new Error('Script must be a regular file');
  return target;
}

/**
 * Check if Playwright is installed
 */
function checkPlaywrightInstalled() {
  try {
    require.resolve('playwright');
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Get code to execute from various sources
 */
function getCodeToExecute() {
  const args = process.argv.slice(2);

  // Case 1: File path provided
  if (args.length > 0 && fs.existsSync(path.resolve(callerDir, args[0]))) {
    const filePath = inputFile(args[0]);
    console.log(`📄 Executing file: ${filePath}`);
    return fs.readFileSync(filePath, 'utf8');
  }

  // Case 2: Inline code provided as argument
  if (args.length > 0) {
    console.log('⚡ Executing inline code');
    return args.join(' ');
  }

  // Case 3: Code from stdin
  if (!process.stdin.isTTY) {
    console.log('📥 Reading from stdin');
    return fs.readFileSync(0, 'utf8');
  }

  // No input
  console.error('❌ No code to execute');
  console.error('Usage:');
  console.error('  node run.js script.js          # Execute file');
  console.error('  node run.js "code here"        # Execute inline');
  console.error('  cat script.js | node run.js    # Execute from stdin');
  process.exit(1);
}

/**
 * Wrap code in async IIFE if not already wrapped
 */
function wrapCodeIfNeeded(code) {
  // Check if code already has require() and async structure
  const hasRequire = code.includes('require(');
  const hasAsyncIIFE = code.includes('(async () => {') || code.includes('(async()=>{');

  // If it's already a complete script, return as-is
  if (hasRequire && hasAsyncIIFE) {
    return code;
  }

  // If it's just Playwright commands, wrap in full template
  if (!hasRequire) {
    return `
const { chromium, firefox, webkit, devices } = require('playwright');
const helpers = require(${JSON.stringify(path.join(__dirname, 'lib', 'helpers'))});

// Extra headers from environment variables (if configured)
const __extraHeaders = helpers.getExtraHeadersFromEnv();

/**
 * Utility to merge environment headers into context options.
 * Use when creating contexts with raw Playwright API instead of helpers.createContext().
 * @param {Object} options - Context options
 * @returns {Object} Options with extraHTTPHeaders merged in
 */
function getContextOptionsWithHeaders(options = {}) {
  if (!__extraHeaders) return options;
  return {
    ...options,
    extraHTTPHeaders: {
      ...__extraHeaders,
      ...(options.extraHTTPHeaders || {})
    }
  };
}

(async () => {
  try {
    ${code}
  } catch (error) {
    console.error('❌ Automation error:', error.message);
    if (error.stack) {
      console.error(error.stack);
    }
    process.exit(1);
  }
})();
`;
  }

  // If has require but no async wrapper
  if (!hasAsyncIIFE) {
    return `
(async () => {
  try {
    ${code}
  } catch (error) {
    console.error('❌ Automation error:', error.message);
    if (error.stack) {
      console.error(error.stack);
    }
    process.exit(1);
  }
})();
`;
  }

  return code;
}

/**
 * Main execution
 */
async function main() {
  console.log('🎭 Playwright Skill - Universal Executor\n');

  // Check Playwright installation
  if (!checkPlaywrightInstalled()) {
    throw new Error('Playwright missing: review and run npm run setup explicitly first.');
  }

  // Get code to execute
  const rawCode = getCodeToExecute();
  const code = wrapCodeIfNeeded(rawCode);

  // Private per-invocation workspace: code, relative screenshots and other
  // default outputs stay outside the skill directory and never use fixed names.
  const runDir = fs.mkdtempSync(path.join(os.tmpdir(), 'playwright-skill-'));
  fs.chmodSync(runDir, 0o700);
  const tempFile = path.join(runDir, `.temp-execution-${randomUUID()}.js`);

  // Scope module lookup to this invocation. Do not patch Node's global loader
  // or let packages next to the temporary directory shadow the reviewed skill.
  const source = `require = require("node:module").createRequire(${JSON.stringify(__filename)});\n${code}`;

  const cleanup = () => {
    try { fs.unlinkSync(tempFile); } catch (_) {}
    try {
      if (fs.readdirSync(runDir).length === 0) fs.rmdirSync(runDir);
    } catch (_) {}
  };
  process.once('exit', cleanup);

  try {
    // Write code to the private temporary file
    fs.writeFileSync(tempFile, source, { encoding: 'utf8', mode: 0o600, flag: 'wx' });

    // Run with the private invocation directory as cwd; explicit absolute
    // output destinations in scripts are unaffected.
    process.chdir(runDir);
    process.env.PW_INVOCATION_DIR = runDir;
    process.env.PW_OUTPUT_DIR = process.env.PW_OUTPUT_DIR
      ? path.resolve(callerDir, process.env.PW_OUTPUT_DIR)
      : runDir;
    process.env.PW_SKILL_DIR = __dirname;
    console.log(`📁 Private invocation directory: ${runDir}`);
    console.log(`   Output directory (PW_OUTPUT_DIR): ${process.env.PW_OUTPUT_DIR}`);

    // Execute only the reviewed input script.
    console.log('🚀 Starting automation...\n');
    require(tempFile);

  } catch (error) {
    console.error('❌ Execution failed:', error.message);
    if (error.stack) {
      console.error('\n📋 Stack trace:');
      console.error(error.stack);
    }
    process.exit(1);
  }
}

// Run main function
main().catch(error => {
  console.error('❌ Fatal error:', error.message);
  process.exit(1);
});
