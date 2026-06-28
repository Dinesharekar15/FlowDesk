/**
 * notFound.js — 404 handler for unmatched routes
 *
 * Registered after all routes in app.js.
 * Any request that reaches this middleware did not match any defined route.
 * Without this, Express returns an HTML 404 page — unacceptable for a JSON API.
 */

"use strict";

const { NotFoundError } = require("../utils/apiError");

/**
 * Catches all unmatched routes and forwards a NotFoundError
 * to the global error handler.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const notFound = (req, res, next) => {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl}`));
};

module.exports = notFound;
