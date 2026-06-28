/**
 * database.js — MongoDB connection manager
 *
 * Handles:
 * - Initial connection to MongoDB Atlas via Mongoose
 * - Retry logic with exponential backoff (up to 5 attempts)
 * - Graceful disconnection on process termination
 * - Connection event logging
 */

"use strict";

const mongoose = require("mongoose");
const env = require("./env");

// ─── Connection Options ────────────────────────────────────────────────────────

const MONGOOSE_OPTIONS = {
  // Maximum time (ms) to wait for initial connection
  serverSelectionTimeoutMS: 10000,
  // Maximum time (ms) a socket stays inactive before being closed
  socketTimeoutMS: 45000,
};

// ─── Retry Configuration ───────────────────────────────────────────────────────

const MAX_RETRIES = 5;
const INITIAL_RETRY_DELAY_MS = 2000;

// ─── Connection Logic ──────────────────────────────────────────────────────────

/**
 * Establishes a connection to MongoDB Atlas.
 * Retries with exponential backoff if the initial connection fails.
 *
 * @param {number} [attempt=1] - Current retry attempt number
 * @returns {Promise<void>}
 */
async function connectDB(attempt = 1) {
  try {
    console.log(
      `[Database] Connecting to MongoDB... (attempt ${attempt}/${MAX_RETRIES})`
    );

    await mongoose.connect(env.MONGODB_URI, MONGOOSE_OPTIONS);

    console.log(
      `[Database] ✓ Connected to MongoDB: ${mongoose.connection.name}`
    );
  } catch (error) {
    console.error(`[Database] ✗ Connection failed: ${error.message}`);

    if (attempt < MAX_RETRIES) {
      // Exponential backoff: 2s, 4s, 8s, 16s ...
      const delay = INITIAL_RETRY_DELAY_MS * Math.pow(2, attempt - 1);
      console.log(`[Database] Retrying in ${delay / 1000}s...`);

      await new Promise((resolve) => setTimeout(resolve, delay));
      return connectDB(attempt + 1);
    }

    // All retries exhausted — terminate the process
    console.error(
      "[Database] ✗ Maximum retries exceeded. Shutting down server."
    );
    process.exit(1);
  }
}

// ─── Connection Events ─────────────────────────────────────────────────────────

mongoose.connection.on("disconnected", () => {
  console.warn("[Database] ⚠ MongoDB disconnected");
});

mongoose.connection.on("error", (err) => {
  console.error("[Database] ✗ MongoDB error:", err.message);
});

// ─── Graceful Shutdown ─────────────────────────────────────────────────────────

/**
 * Closes the Mongoose connection cleanly.
 * Called during process termination signals.
 *
 * @returns {Promise<void>}
 */
async function disconnectDB() {
  try {
    await mongoose.connection.close();
    console.log("[Database] ✓ MongoDB connection closed gracefully");
  } catch (error) {
    console.error("[Database] ✗ Error closing connection:", error.message);
  }
}

// Handle termination signals for graceful shutdown
process.on("SIGINT", async () => {
  await disconnectDB();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await disconnectDB();
  process.exit(0);
});

module.exports = { connectDB, disconnectDB };
