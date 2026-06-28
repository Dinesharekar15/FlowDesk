/**
 * task.controller.js — HTTP request handlers for Task endpoints
 *
 * Controllers are thin. Their only job is:
 *   1. Extract data from the request (using req.validated from middleware)
 *   2. Call the appropriate service method
 *   3. Send the standardized response
 *
 * No business logic lives here. No database calls.
 * All errors propagate via asyncWrapper → errorHandler.
 */

"use strict";

const asyncWrapper = require("../middleware/asyncWrapper");
const taskService = require("../services/task.service");
const { sendSuccess, sendCreated } = require("../utils/apiResponse");

// ─── GET /api/tasks ────────────────────────────────────────────────────────────

/**
 * Retrieves all tasks.
 * Supports filtering by status, priority, dueDate, and full-text search.
 * Supports sorting by various fields.
 */
const getAllTasks = asyncWrapper(async (req, res) => {
  const queryParams = req.validated?.query || {};

  const { tasks, total, filtered } = await taskService.getAllTasks(queryParams);

  return sendSuccess(res, tasks, 200, { total, filtered });
});

// ─── GET /api/tasks/stats ──────────────────────────────────────────────────────

/**
 * Returns aggregated statistics across all tasks.
 * Used by the dashboard stats row.
 *
 * NOTE: This route must be registered BEFORE /:id in the router
 * to prevent "stats" being matched as an ObjectId.
 */
const getTaskStats = asyncWrapper(async (req, res) => {
  const stats = await taskService.getTaskStats();
  return sendSuccess(res, stats);
});

// ─── GET /api/tasks/:id ────────────────────────────────────────────────────────

/**
 * Retrieves a single task by ID.
 * Returns 404 if the task doesn't exist.
 */
const getTaskById = asyncWrapper(async (req, res) => {
  const { id } = req.validated?.params || req.params;

  const task = await taskService.getTaskById(id);
  return sendSuccess(res, task);
});

// ─── POST /api/tasks ───────────────────────────────────────────────────────────

/**
 * Creates a new task.
 * Returns 201 Created with the new task document.
 */
const createTask = asyncWrapper(async (req, res) => {
  const taskData = req.validated?.body || req.body;

  const task = await taskService.createTask(taskData);
  return sendCreated(res, task);
});

// ─── PATCH /api/tasks/:id ──────────────────────────────────────────────────────

/**
 * Partially updates an existing task.
 * Only fields included in the request body are updated.
 * Returns the complete updated task document.
 */
const updateTask = asyncWrapper(async (req, res) => {
  const { id } = req.validated?.params || req.params;
  const updates = req.validated?.body || req.body;

  const task = await taskService.updateTask(id, updates);
  return sendSuccess(res, task);
});

// ─── DELETE /api/tasks/:id ─────────────────────────────────────────────────────

/**
 * Deletes a task by ID.
 * Returns the deleted task's ID so the frontend can remove it from cache.
 */
const deleteTask = asyncWrapper(async (req, res) => {
  const { id } = req.validated?.params || req.params;

  const result = await taskService.deleteTask(id);
  return sendSuccess(res, result);
});

module.exports = {
  getAllTasks,
  getTaskStats,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
};
