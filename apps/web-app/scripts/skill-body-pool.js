import path from 'node:path';
import os from 'node:os';
import { Worker } from 'node:worker_threads';
import { renderSkillBody } from './render-skill-body.js';

// Each lane owns one worker and awaits its route write before taking another job.
export async function renderSkillRoutes(routes, visit, concurrency = os.availableParallelism()) {
  const size = Math.min(8, concurrency, Math.floor(routes.length / 4));
  if (size < 2) {
    for (const route of routes) await visit(route, renderSkillBody);
    return;
  }

  const queue = routes.values();
  const workers = [];
  let stopped = false;
  async function lane() {
    const worker = new Worker(path.join(import.meta.dirname, 'skill-body-worker.js'));
    workers.push(worker);
    let resolveBody;
    let rejectBody;
    let failure;
    function fail(error) {
      failure = error;
      rejectBody?.(error);
    }
    worker.on('error', fail);
    worker.on('exit', (code) => fail(new Error(`Skill renderer exited unexpectedly (${code})`)));
    worker.on('message', (body) => resolveBody(body));
    function render(...args) {
      if (failure) throw failure;
      return new Promise((resolve, reject) => {
        resolveBody = resolve;
        rejectBody = reject;
        worker.postMessage(args);
      });
    }
    for (const route of queue) {
      if (stopped) return;
      await visit(route, render);
    }
  }

  const lanes = Array.from({ length: size }, lane);
  try {
    await Promise.all(lanes);
  } finally {
    stopped = true;
    await Promise.all(workers.map((worker) => worker.terminate()));
    await Promise.allSettled(lanes);
  }
}
