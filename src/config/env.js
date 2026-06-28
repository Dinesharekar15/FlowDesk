/**
 * env.js — Centralized environment variable configuration
 *
 * All environment variables are parsed, validated, and exported
 * from this single file. No component or module should ever call
 * process.env directly — they import from here instead.
 *
 * If a required variable is missing, the server crashes immediately
 * with a descriptive error rather than failing silently at runtime.
 */

"use strict";

const dotenv = require("dotenv");

// Load .env file into process.env
dotenv.config();

// ─── Validation ────────────────────────────────────────────────────────────────

/**
 * Asserts that a required environment variable exists and is non-empty.
 * Crashes the process with a helpful message if missing.
 *
 * @param {string} key - The environment variable name
 * @param {string} [fallback] - Optional default value
 * @returns {string} The value
 */
function requireEnv(key, fallback) {
  const value = process.env[key] || fallback;

  if (!value) {
    console.error(`\n[FATAL] Missing required environment variable: ${key}`);
    console.error(`  → Check your .env file and add: ${key}=<your_value>\n`);
    process.exit(1);
  }

  return value;
}

// ─── Config Object ─────────────────────────────────────────────────────────────

const env = {
  /** Runtime environment: 'development' | 'production' | 'test' */
  NODE_ENV: requireEnv("NODE_ENV", "development"),

  /** Port the Express server listens on */
  PORT: parseInt(requireEnv("PORT", "5000"), 10),

  /** MongoDB Atlas connection string */
  MONGODB_URI: requireEnv("MONGODB_URI"),

  /** Frontend origin — used by CORS to allow cross-origin requests */
  CLIENT_URL: requireEnv("CLIENT_URL", "http://localhost:5173"),

  /** Convenience booleans */
  isDevelopment: (process.env.NODE_ENV || "development") === "development",
  isProduction: process.env.NODE_ENV === "production",
  isTest: process.env.NODE_ENV === "test",
};

module.exports = env;
