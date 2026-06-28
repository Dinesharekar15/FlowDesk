/**
 * task.service.js — Business logic layer for Tasks
 *
 * The service layer sits between the controller and repository.
 * It contains all business rules and orchestrates repository calls.
 *
 * What belongs here (not in controller, not in repository):
 *   - Business rule enforcement
 *   - Data transformation before sending to repo
 *   - Orchestrating multiple repository calls
 *   - Throwing domain-specific errors based on business conditions
 *
 * What does NOT belong here:
 *   - HTTP request/response handling (that's the controller)
 *   - Direct Mongoose/MongoDB calls (that's the repository)
 */

"use strict";

const taskRepository = require("../repositories/task.repository");
const { NotFoundError, InvalidIdError } = require("../utils/apiError");
const mongoose = require("mongoose");

// ─── Helper ────────────────────────────────────────────────────────────────────

/**
 * Validates that a string is a valid MongoDB ObjectId.
 * Throws InvalidIdError if not — before hitting the repository.
 *
 * @param {string} id
 */
const assertValidId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new InvalidIdError(id);
  }
};

// ─── Service Methods ───────────────────────────────────────────────────────────

/**
 * Retrieves all tasks with optional filtering and sorting.
 *
 * @param {object} queryParams - Validated query parameters from controller
 * @returns {Promise<{tasks: Task[], total: number, filtered: number}>}
 */
const getAllTasks = async (queryParams) => {
  return taskRepository.findAll(queryParams);
};

/**
 * Retrieves a single task by ID.
 * Throws NotFoundError if the task doesn't exist.
 *
 * @param {string} id - Task ID
 * @returns {Promise<Task>}
 */
const getTaskById = async (id) => {
  assertValidId(id);

  const task = await taskRepository.findById(id);
  if (!task) throw new NotFoundError("Task", id);

  return task;
};

/**
 * Creates a new task with the provided data.
 *
 * @param {object} taskData - Validated task creation data
 * @returns {Promise<Task>} The created task
 */
const createTask = async (taskData) => {
  return taskRepository.create(taskData);
};

/**
 * Updates an existing task with partial data.
 * Throws NotFoundError if the task doesn't exist.
 *
 * @param {string} id - Task ID
 * @param {object} updates - Partial task data
 * @returns {Promise<Task>} The updated task
 */
const updateTask = async (id, updates) => {
  assertValidId(id);

  const task = await taskRepository.updateById(id, updates);
  if (!task) throw new NotFoundError("Task", id);

  return task;
};

/**
 * Deletes a task by ID.
 * Throws NotFoundError if the task doesn't exist.
 *
 * @param {string} id - Task ID
 * @returns {Promise<{id: string, deleted: true}>}
 */
const deleteTask = async (id) => {
  assertValidId(id);

  const deletedId = await taskRepository.deleteById(id);
  if (!deletedId) throw new NotFoundError("Task", id);

  return { id: deletedId, deleted: true };
};

/**
 * Returns aggregated task statistics for the dashboard.
 *
 * @returns {Promise<object>} Statistics object
 */
const getTaskStats = async () => {
  return taskRepository.getStats();
};

module.exports = {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  getTaskStats,
};
