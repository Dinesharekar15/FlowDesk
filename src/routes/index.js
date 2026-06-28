/**
 * index.js — Root API router
 *
 * Combines all feature routers and mounts them at their base paths.
 * This router is mounted at '/api' in app.js.
 *
 * Result:
 *   /api/tasks/*  → task.routes.js
 *   /api/health   → inline health check
 */

"use strict";

const { Router } = require("express");
const mongoose = require("mongoose");
const taskRoutes = require("./task.routes");

const router = Router();

// ── Health Check ───────────────────────────────────────────────────────────────

/**
 * GET /api/health
 * Returns server uptime and database connection status.
 * Used by deployment platforms and monitoring tools.
 */
router.get("/health", (req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStatus = ["disconnected", "connected", "connecting", "disconnecting"][dbState] || "unknown";

  res.status(200).json({
    success: true,
    data: {
      status: "ok",
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || "development",
      database: dbStatus,
    },
  });
});

// ── Feature Routes ─────────────────────────────────────────────────────────────

router.use("/tasks", taskRoutes);

module.exports = router;
