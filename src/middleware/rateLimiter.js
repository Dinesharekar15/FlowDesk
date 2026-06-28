/**
 * rateLimiter.js — IP-based rate limiting middleware
 *
 * Protects the API from abuse and DoS attempts by limiting
 * the number of requests a single IP can make in a time window.
 *
 * Applied globally in app.js (all routes are protected).
 *
 * Configuration:
 *   - Window: 15 minutes
 *   - Max: 200 requests per window per IP
 *   - On exceed: 429 JSON response (not Express's default HTML)
 */

"use strict";

const rateLimit = require("express-rate-limit");
const { sendError } = require("../utils/apiResponse");

const rateLimiter = rateLimit({
  // Time window: 15 minutes
  windowMs: 15 * 60 * 1000,

  // Maximum requests per window per IP
  max: 200,

  // Use the standard X-RateLimit headers
  standardHeaders: true,

  // Disable the legacy X-RateLimit-* headers
  legacyHeaders: false,

  // Custom JSON response instead of default plain-text
  handler: (req, res) => {
    return sendError(
      res,
      "RATE_LIMIT_EXCEEDED",
      "Too many requests. Please wait a moment and try again.",
      429
    );
  },

  // Use X-Forwarded-For header (required when behind a reverse proxy/load balancer)
  // Set to 1 when behind 1 proxy (Nginx, Vercel, Railway, etc.)
  // Set to 0 in local development if not behind a proxy
  skip: (req) => {
    // Skip rate limiting in test environment
    return process.env.NODE_ENV === "test";
  },
});

module.exports = rateLimiter;
