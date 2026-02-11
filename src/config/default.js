/**
 * Central configuration — single source of truth for paths and settings.
 * Override via environment variables where noted.
 */

import path from 'node:path';

const ROOT = process.cwd();

const config = {
  // ── Paths ──────────────────────────────────────────────────────────
  paths: {
    root:    ROOT,
    input:   path.join(ROOT, 'input'),
    results: path.join(ROOT, 'results'),
    logs:    path.join(ROOT, 'logs'),
    jobs:    path.join(ROOT, 'jobs'),
  },

  // ── App settings ───────────────────────────────────────────────────
  // Add project-specific configuration here, e.g.:
  // api: {
  //   key:   process.env.API_KEY,
  //   model: process.env.MODEL || 'default-model',
  // },

  // ── Processing limits ──────────────────────────────────────────────
  processing: {
    delayBetweenCallsMs: Number(process.env.RATE_LIMIT_MS) || 2000,
    maxRetries:          Number(process.env.MAX_RETRIES)    || 3,
    retryBackoffMs:      Number(process.env.RETRY_BACKOFF)  || 5000,
  },
};

export default config;
