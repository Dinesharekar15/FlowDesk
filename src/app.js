/**
 * app.js — Express application factory
 *
 * Creates and configures the Express app WITHOUT starting the server.
 * The actual listen() call lives in server.js.
 *
 * Why separate?
 *   app.js can be imported in tests to create a supertest server
 *   without actually binding to a port. server.js is never imported by tests.
 *
 * Middleware order matters in Express:
 *   1. Security (helmet)
 *   2. CORS
 *   3. Body parsing
 *   4. Request logging
 *   5. Rate limiting
 *   6. Application routes
 *   7. 404 handler (after all routes)
 *   8. Error handler (always last, exactly 4 params)
 */

"use strict";

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const env = require("./config/env");
const apiRouter = require("./routes/index");
const errorHandler = require("./middleware/errorHandler");
const notFound = require("./middleware/notFound");
const rateLimiter = require("./middleware/rateLimiter");

const app = express();

// ── 1. Security Headers ─────────────────────────────────────────────────────────
// Helmet sets 11 security-related HTTP response headers automatically
// Prevents: clickjacking, XSS, MIME sniffing, and more
app.use(helmet());

// ── 2. CORS ─────────────────────────────────────────────────────────────────────
// Allow requests from the React frontend origin
app.use(
  cors({
    origin: env.CLIENT_URL,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

// ── 3. Body Parsing ─────────────────────────────────────────────────────────────
// Parse JSON request bodies (limit prevents oversized payload attacks)
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));

// ── 4. Request Logging ──────────────────────────────────────────────────────────
// Morgan logs: method, url, status, response time
// 'dev' format in development, 'combined' in production (more info)
if (!env.isTest) {
  app.use(morgan(env.isDevelopment ? "dev" : "combined"));
}

// ── 5. Rate Limiting ────────────────────────────────────────────────────────────
// 200 requests per 15 minutes per IP address
app.use("/api", rateLimiter);

// ── 6. Application Routes ───────────────────────────────────────────────────────
// All API routes are mounted under /api
app.use("/api", apiRouter);

// ── 7. 404 Handler ─────────────────────────────────────────────────────────────
// Must come AFTER all routes — catches anything that didn't match
app.use(notFound);

// ── 8. Global Error Handler ─────────────────────────────────────────────────────
// Must be LAST and must have exactly 4 parameters (err, req, res, next)
app.use(errorHandler);

module.exports = app;
