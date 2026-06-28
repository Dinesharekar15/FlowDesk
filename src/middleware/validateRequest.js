/**
 * validateRequest.js — Zod-based request validation middleware factory
 *
 * A middleware factory that accepts a Zod schema and validates
 * the specified part of the request (body, params, or query).
 *
 * On validation failure: forwards a ValidationError to the error handler.
 * On validation success: attaches the validated + coerced data to req.validated
 *                        so controllers always receive clean, typed data.
 *
 * Usage in routes:
 *   router.post('/', validateRequest(createTaskSchema), taskController.create)
 *   router.get('/:id', validateRequest(taskIdSchema, 'params'), taskController.getById)
 *   router.get('/', validateRequest(getTasksSchema, 'query'), taskController.getAll)
 */

"use strict";

const { ValidationError } = require("../utils/apiError");

/**
 * Creates an Express middleware that validates req[source] against a Zod schema.
 *
 * @param {import('zod').ZodSchema} schema - The Zod schema to validate against
 * @param {'body'|'params'|'query'} [source='body'] - Which part of the request to validate
 * @returns {import('express').RequestHandler}
 */
const validateRequest = (schema, source = "body") => {
  return (req, res, next) => {
    // Parse the target section of the request
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      // Convert Zod's error format to our field-error array format
      const details = result.error.errors.map((err) => ({
        field: err.path.join(".") || source,
        message: err.message,
      }));

      return next(new ValidationError(details));
    }

    // Attach validated + coerced data to request
    // Controllers use req.validated instead of req.body directly
    if (!req.validated) req.validated = {};
    req.validated[source] = result.data;

    next();
  };
};

module.exports = validateRequest;
