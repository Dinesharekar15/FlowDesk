/**
 * task.validator.js — Zod validation schemas for Task endpoints
 *
 * These schemas define exactly what each endpoint accepts.
 * Used by validateRequest middleware in the route definitions.
 *
 * Zod handles:
 *   - Type coercion (string dates → Date objects)
 *   - Default values
 *   - Optional vs required fields
 *   - Enum validation
 *   - String trimming
 */

"use strict";

const { z } = require("zod");
const { STATUS_VALUES, PRIORITY_VALUES } = require("../models/Task");

// ─── Reusable Field Schemas ────────────────────────────────────────────────────

const titleSchema = z
  .string({ required_error: "Task title is required" })
  .trim()
  .min(1, "Title cannot be empty")
  .max(200, "Title cannot exceed 200 characters");

const descriptionSchema = z
  .string()
  .trim()
  .max(2000, "Description cannot exceed 2000 characters")
  .optional()
  .default("");

const statusSchema = z
  .enum(STATUS_VALUES, {
    errorMap: () => ({
      message: `Status must be one of: ${STATUS_VALUES.join(", ")}`,
    }),
  })
  .optional()
  .default("todo");

const prioritySchema = z
  .enum(PRIORITY_VALUES, {
    errorMap: () => ({
      message: `Priority must be one of: ${PRIORITY_VALUES.join(", ")}`,
    }),
  })
  .optional()
  .default("medium");

const tagsSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1)
      .max(30, "Each tag cannot exceed 30 characters")
      .toLowerCase()
  )
  .max(10, "Cannot have more than 10 tags")
  .optional()
  .default([]);

const dueDateSchema = z
  .string()
  .datetime({ message: "Due date must be a valid ISO 8601 date string" })
  .nullable()
  .optional()
  .default(null);

// ─── MongoDB ObjectId Validation ───────────────────────────────────────────────

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid task ID format");

// ─── Route-Level Schemas ───────────────────────────────────────────────────────

/**
 * POST /api/tasks — Create a new task
 * Title is required. All other fields are optional with sensible defaults.
 */
const createTaskSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  status: statusSchema,
  priority: prioritySchema,
  tags: tagsSchema,
  dueDate: dueDateSchema,
});

/**
 * PATCH /api/tasks/:id — Update an existing task
 * All fields are optional (partial update / PATCH semantics).
 */
const updateTaskSchema = z.object({
  title: titleSchema.optional(),
  description: descriptionSchema.optional(),
  status: z.enum(STATUS_VALUES).optional(),
  priority: z.enum(PRIORITY_VALUES).optional(),
  tags: tagsSchema.optional(),
  dueDate: dueDateSchema.optional(),
});

/**
 * Route params schema — validates :id param is a valid MongoDB ObjectId.
 * Used for GET /:id, PATCH /:id, DELETE /:id
 */
const taskIdParamSchema = z.object({
  id: objectIdSchema,
});

/**
 * GET /api/tasks — Query parameters for filtering and sorting
 * All fields are optional — no filters = return all tasks.
 */
const getTasksQuerySchema = z.object({
  // Filter by status
  status: z.enum(STATUS_VALUES).optional(),

  // Filter by priority
  priority: z.enum(PRIORITY_VALUES).optional(),

  // Filter by due date range
  dueDate: z.enum(["today", "this-week", "overdue"]).optional(),

  // Sort order
  sort: z
    .enum(["createdAt", "-createdAt", "dueDate", "-dueDate", "priority"])
    .optional()
    .default("-createdAt"),

  // Full-text search on title and description
  search: z.string().trim().max(100).optional(),
});

module.exports = {
  createTaskSchema,
  updateTaskSchema,
  taskIdParamSchema,
  getTasksQuerySchema,
};
