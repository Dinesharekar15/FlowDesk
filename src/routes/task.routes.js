/**
 * task.routes.js — Task API route definitions
 *
 * Maps HTTP methods + paths to middleware and controller handlers.
 * Validation middleware runs before the controller on every route
 * that accepts user input.
 *
 * Route order matters:
 *   /stats must come before /:id to prevent "stats" being
 *   interpreted as a MongoDB ObjectId parameter.
 */

"use strict";

const { Router } = require("express");
const taskController = require("../controllers/task.controller");
const validateRequest = require("../middleware/validateRequest");
const {
  createTaskSchema,
  updateTaskSchema,
  taskIdParamSchema,
  getTasksQuerySchema,
} = require("../validators/task.validator");

const router = Router();

// ── GET /api/tasks ─────────────────────────────────────────────────────────────
// Fetch all tasks with optional filtering and sorting
router.get(
  "/",
  validateRequest(getTasksQuerySchema, "query"),
  taskController.getAllTasks
);

// ── GET /api/tasks/stats ───────────────────────────────────────────────────────
// Dashboard statistics — MUST be before /:id
router.get("/stats", taskController.getTaskStats);

// ── GET /api/tasks/:id ─────────────────────────────────────────────────────────
// Fetch a single task by ID
router.get(
  "/:id",
  validateRequest(taskIdParamSchema, "params"),
  taskController.getTaskById
);

// ── POST /api/tasks ────────────────────────────────────────────────────────────
// Create a new task
router.post(
  "/",
  validateRequest(createTaskSchema, "body"),
  taskController.createTask
);

// ── PATCH /api/tasks/:id ───────────────────────────────────────────────────────
// Partially update an existing task (PATCH, not PUT — sends only changed fields)
router.patch(
  "/:id",
  validateRequest(taskIdParamSchema, "params"),
  validateRequest(updateTaskSchema, "body"),
  taskController.updateTask
);

// ── DELETE /api/tasks/:id ──────────────────────────────────────────────────────
// Delete a task permanently
router.delete(
  "/:id",
  validateRequest(taskIdParamSchema, "params"),
  taskController.deleteTask
);

module.exports = router;
