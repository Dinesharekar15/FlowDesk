/**
 * apiError.js — Custom error class hierarchy
 *
 * All application errors extend AppError, which extends the native Error.
 * This gives us:
 *  - Machine-readable codes for the frontend to switch on
 *  - HTTP status codes bundled with the error
 *  - A consistent structure for the global error handler
 *  - Distinction between operational errors (expected) and bugs (unexpected)
 *
 * Usage:
 *   throw new NotFoundError("Task", id)
 *   throw new ValidationError([{ field: "title", message: "Required" }])
 */

"use strict";

// ─── Base Error Class ──────────────────────────────────────────────────────────

class AppError extends Error {
  /**
   * @param {string} message - Human-readable description
   * @param {number} statusCode - HTTP status code
   * @param {string} code - Machine-readable error identifier
   */
  constructor(message, statusCode, code) {
    super(message);

    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;

    // Operational = expected error (bad input, not found, etc.)
    // Non-operational = programmer error (will be logged differently)
    this.isOperational = true;

    // Capture stack trace (excludes constructor call)
    Error.captureStackTrace(this, this.constructor);
  }
}

// ─── HTTP 400 — Bad Request / Validation ──────────────────────────────────────

class ValidationError extends AppError {
  /**
   * @param {Array<{field: string, message: string}>} details - Field-level errors
   */
  constructor(details = []) {
    super("Request validation failed", 400, "VALIDATION_ERROR");
    this.details = details;
  }
}

// ─── HTTP 400 — Invalid MongoDB ObjectId ──────────────────────────────────────

class InvalidIdError extends AppError {
  constructor(id) {
    super(`"${id}" is not a valid task ID`, 400, "INVALID_ID");
  }
}

// ─── HTTP 404 — Resource Not Found ────────────────────────────────────────────

class NotFoundError extends AppError {
  /**
   * @param {string} resource - The resource type (e.g., "Task")
   * @param {string} [id] - Optional ID for context
   */
  constructor(resource = "Resource", id = null) {
    const message = id
      ? `${resource} with ID "${id}" was not found`
      : `${resource} not found`;

    super(message, 404, `${resource.toUpperCase()}_NOT_FOUND`);
  }
}

// ─── HTTP 409 — Conflict ──────────────────────────────────────────────────────

class ConflictError extends AppError {
  constructor(message = "A conflict occurred with the existing data") {
    super(message, 409, "CONFLICT");
  }
}

// ─── HTTP 429 — Rate Limit Exceeded ───────────────────────────────────────────

class RateLimitError extends AppError {
  constructor() {
    super(
      "Too many requests. Please wait a moment before trying again.",
      429,
      "RATE_LIMIT_EXCEEDED"
    );
  }
}

// ─── HTTP 500 — Internal Server Error ─────────────────────────────────────────

class InternalError extends AppError {
  constructor(message = "An unexpected error occurred") {
    super(message, 500, "INTERNAL_ERROR");
    // Internal errors are NOT operational — they indicate a bug
    this.isOperational = false;
  }
}

module.exports = {
  AppError,
  ValidationError,
  InvalidIdError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  InternalError,
};
