/**
 * apiResponse.js — Standardized HTTP response builder
 *
 * Every API response — success or error — is structured the same way.
 * This consistency lets the frontend handle responses predictably
 * without guessing the shape of each endpoint's response.
 *
 * Success shape:  { success: true,  data: <payload>, meta?: <metadata> }
 * Error shape:    { success: false, error: { code, message, details? } }
 */

"use strict";

/**
 * Sends a standardized success response.
 *
 * @param {import('express').Response} res - Express response object
 * @param {*} data - The payload to send
 * @param {number} [statusCode=200] - HTTP status code
 * @param {object} [meta] - Optional metadata (e.g., pagination counts)
 */
const sendSuccess = (res, data, statusCode = 200, meta = null) => {
  const response = {
    success: true,
    data,
  };

  // Only include meta if it has content
  if (meta && Object.keys(meta).length > 0) {
    response.meta = meta;
  }

  return res.status(statusCode).json(response);
};

/**
 * Sends a standardized created (201) response.
 *
 * @param {import('express').Response} res - Express response object
 * @param {*} data - The created resource
 */
const sendCreated = (res, data) => {
  return sendSuccess(res, data, 201);
};

/**
 * Sends a standardized error response.
 * Prefer throwing an AppError and letting the global error handler call this.
 *
 * @param {import('express').Response} res - Express response object
 * @param {string} code - Machine-readable error code (e.g., 'TASK_NOT_FOUND')
 * @param {string} message - Human-readable error message
 * @param {number} [statusCode=500] - HTTP status code
 * @param {Array} [details=[]] - Field-level validation errors
 */
const sendError = (res, code, message, statusCode = 500, details = []) => {
  const response = {
    success: false,
    error: {
      code,
      message,
    },
  };

  // Only include details array if it has content
  if (details && details.length > 0) {
    response.error.details = details;
  }

  return res.status(statusCode).json(response);
};

module.exports = { sendSuccess, sendCreated, sendError };
