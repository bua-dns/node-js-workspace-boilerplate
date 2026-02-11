#!/usr/bin/env node
/**
 * CLI entry point — loads env, wires dependencies, and kicks off
 * the orchestrator.
 *
 * Usage:  node src/cli/run.js
 *         (or via npm script: npm start)
 */

import 'dotenv/config';
import { orchestrate } from '../core/orchestrator.js';
import logger from '../utils/logger.js';

async function main() {
  logger.info('=== Starting ===');

  try {
    await orchestrate();
  } catch (err) {
    logger.error('Fatal error', { error: err.message, stack: err.stack });
    process.exitCode = 1;
  }
}

main();
