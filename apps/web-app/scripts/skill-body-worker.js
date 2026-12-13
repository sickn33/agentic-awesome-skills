import { parentPort } from 'node:worker_threads';
import { renderSkillBody } from './render-skill-body.js';

parentPort.on('message', (args) => parentPort.postMessage(renderSkillBody(...args)));
