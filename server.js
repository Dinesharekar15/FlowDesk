/**
 * server.js — Application entry point
 *
 * This is the ONLY file that calls app.listen().
 * It imports the app factory, connects to the database,
 * then starts listening for HTTP requests.
 *
 * Separation from app.js allows:
 *   - Tests to import app.js without starting a server
 *   - Clean startup sequence: DB → Server
 *   - Graceful shutdown handling
 */

"use strict";

const app = require("./src/app");
const { connectDB } = require("./src/config/database");
const env = require("./src/config/env");

// ─── Startup Sequence ──────────────────────────────────────────────────────────

const startServer = async () => {
  try {
    // 1. Connect to MongoDB before accepting requests
    await connectDB();

    // 2. Start listening for HTTP connections
    const server = app.listen(env.PORT, () => {
      console.log("\n┌─────────────────────────────────────────┐");
      console.log("│         Flowdesk API Server              │");
      console.log("├─────────────────────────────────────────┤");
      console.log(`│  Status:      Running ✓                  │`);
      console.log(`│  Environment: ${env.NODE_ENV.padEnd(26)}│`);
      console.log(`│  Port:        ${String(env.PORT).padEnd(26)}│`);
      console.log(`│  URL:         http://localhost:${env.PORT}       │`);
      console.log("└─────────────────────────────────────────┘\n");
    });

    // ─── Graceful Shutdown ────────────────────────────────────────────────────

    /**
     * Gracefully stops the server on termination signals.
     * - Stops accepting new connections
     * - Waits for active requests to finish
     * - Then disconnects from MongoDB
     */
    const gracefulShutdown = (signal) => {
      console.log(`\n[Server] ${signal} received. Shutting down gracefully...`);

      server.close(async () => {
        console.log("[Server] HTTP server closed");
        // MongoDB disconnection is handled in database.js via process signals
        process.exit(0);
      });

      // Force-exit if graceful shutdown takes too long
      setTimeout(() => {
        console.error("[Server] Forced shutdown after timeout");
        process.exit(1);
      }, 10000); // 10 second timeout
    };

    process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
    process.on("SIGINT", () => gracefulShutdown("SIGINT"));

    // ─── Unhandled Errors ─────────────────────────────────────────────────────

    process.on("unhandledRejection", (reason) => {
      console.error("[Server] Unhandled Promise Rejection:", reason);
      // Don't crash immediately — give in-flight requests a chance to finish
      gracefulShutdown("UNHANDLED_REJECTION");
    });

    process.on("uncaughtException", (error) => {
      console.error("[Server] Uncaught Exception:", error);
      gracefulShutdown("UNCAUGHT_EXCEPTION");
    });
  } catch (error) {
    console.error("[Server] Failed to start:", error.message);
    process.exit(1);
  }
};

// Boot the application
startServer();
