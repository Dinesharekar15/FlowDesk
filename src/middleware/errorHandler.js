/**
 * errorHandler.js — Global centralized error handling middleware
 *
 * This is the LAST middleware registered in app.js.
 * It catches every error forwarded via next(err) and converts it
 * into a standardized JSON response.
 *
 * Error classification:
 *   AppError (isOperational: true)  → Expected errors (4xx) — formatted and returned
 *   Mongoose ValidationError        → Converted to our ValidationError format
 *   Mongoose CastError              → Invalid ObjectId → 400 response
 *   Mongoose duplicate key (11000)  → 409 Conflict
 *   Unknown errors                  → Logged in full, generic 500 returned
 *
 * In development: stack trace included in response
 * In production:  stack trace hidden — only code + message returned
 */

"use strict";

const mongoose = require("mongoose");
const { AppError, ValidationError } = require("../utils/apiError");
const { sendError } = require("../utils/apiResponse");
const env = require("../config/env");

/**
 * Converts a Mongoose ValidationError into our ValidationError format.
 *
 * @param {mongoose.Error.ValidationError} err
 * @returns {ValidationError}
 */
const handleMongooseValidationError = (err) => {
  const details = Object.values(err.errors).map((e) => ({
    field: e.path,
    message: e.message,
  }));
  return new ValidationError(details);
};

/**
 * Converts a Mongoose CastError (invalid ObjectId) to our InvalidIdError.
 *
 * @param {mongoose.Error.CastError} err
 * @returns {ValidationError}
 */
const handleCastError = (err) => {
  return new ValidationError([
    {
      field: err.path,
      message: `"${err.value}" is not a valid ID`,
    },
  ]);
};

/**
 * Handles MongoDB duplicate key errors (error code 11000).
 * Example: creating a task with a unique field that already exists.
 *
 * @param {object} err - MongoDB driver error
 * @returns {ValidationError}
 */
const handleDuplicateKeyError = (err) => {
  const field = Object.keys(err.keyValue || {})[0] || "field";
  return new ValidationError([
    {
      field,
      message: `This ${field} already exists`,
    },
  ]);
};

/**
 * Global Express error handler.
 * Must have exactly 4 parameters (err, req, res, next) to be recognized by Express.
 */
const errorHandler = (err, req, res, next) => {
  let error = err;

  // ── Convert known Mongoose errors to our AppError format ──────────────────

  if (err instanceof mongoose.Error.ValidationError) {
    error = handleMongooseValidationError(err);
  } else if (err instanceof mongoose.Error.CastError) {
    error = handleCastError(err);
  } else if (err.code === 11000) {
    error = handleDuplicateKeyError(err);
  }

  // ── Operational errors: send structured response ──────────────────────────

  if (error instanceof AppError) {
    // Log 5xx operational errors (shouldn't happen but good to track)
    if (error.statusCode >= 500) {
      console.error("[Error]", {
        code: error.code,
        message: error.message,
        path: req.path,
        method: req.method,
        stack: env.isDevelopment ? error.stack : undefined,
      });
    }

    return sendError(
      res,
      error.code,
      error.message,
      error.statusCode,
      error.details || []
    );
  }

  // ── Unknown/programmer errors: log full details, send generic 500 ─────────

  console.error("[Unhandled Error]", {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    body: req.body,
  });

  // Never expose internal error details in production
  const message = env.isDevelopment
    ? err.message
    : "An unexpected error occurred. Please try again.";

  return sendError(res, "INTERNAL_ERROR", message, 500);
};

module.exports = errorHandler;
