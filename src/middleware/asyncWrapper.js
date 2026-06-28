/**
 * asyncWrapper.js — Async controller wrapper middleware
 *
 * Eliminates the need for try/catch blocks in every async controller.
 * Any thrown error (including AppError subclasses) is automatically
 * forwarded to Express's centralized error handler via next(err).
 *
 * Without this:
 *   async function getTask(req, res, next) {
 *     try { ... } catch (err) { next(err) }  ← repeated everywhere
 *   }
 *
 * With this:
 *   const getTask = asyncWrapper(async (req, res) => { ... })
 *   ← errors are caught and forwarded automatically
 *
 * @param {Function} fn - An async Express route handler
 * @returns {Function} A new handler that catches errors and calls next(err)
 */

"use strict";

const asyncWrapper = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = asyncWrapper;
