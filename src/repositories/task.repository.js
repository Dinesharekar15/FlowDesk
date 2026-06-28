/**
 * task.repository.js — Database access layer for Tasks
 *
 * This is the ONLY layer that directly calls Mongoose methods.
 * All other layers (service, controller) go through here.
 *
 * Benefits of this pattern:
 *   - Database queries are centralized and easy to find
 *   - Swapping Mongoose for another ORM = only this file changes
 *   - Unit tests can mock this layer without touching the DB
 *   - Query complexity is hidden from the service layer
 */

"use strict";

const mongoose = require("mongoose");
const { Task, TASK_STATUS } = require("../models/Task");

// ─── Query Builders ────────────────────────────────────────────────────────────

/**
 * Builds a Mongoose filter object from query parameters.
 *
 * @param {object} params - Validated query parameters
 * @param {string} [params.status]
 * @param {string} [params.priority]
 * @param {string} [params.dueDate] - 'today' | 'this-week' | 'overdue'
 * @param {string} [params.search] - Full-text search string
 * @returns {object} Mongoose filter object
 */
const buildFilter = ({ status, priority, dueDate, search } = {}) => {
  const filter = {};

  if (status) filter.status = status;
  if (priority) filter.priority = priority;

  // Due date range filters
  if (dueDate) {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart);
    todayEnd.setDate(todayEnd.getDate() + 1);

    const weekEnd = new Date(todayStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    if (dueDate === "today") {
      filter.dueDate = { $gte: todayStart, $lt: todayEnd };
    } else if (dueDate === "this-week") {
      filter.dueDate = { $gte: todayStart, $lt: weekEnd };
    } else if (dueDate === "overdue") {
      filter.dueDate = { $lt: todayStart };
      filter.status = { $nin: [TASK_STATUS.DONE, TASK_STATUS.CANCELLED] };
    }
  }

  // Full-text search using MongoDB text index
  if (search && search.trim()) {
    filter.$text = { $search: search.trim() };
  }

  return filter;
};

/**
 * Converts our sort string format into a Mongoose sort object.
 * Leading '-' means descending order.
 *
 * @param {string} [sort='-createdAt'] - Sort string
 * @returns {object} Mongoose sort object
 */
const buildSort = (sort = "-createdAt") => {
  const sortMap = {
    createdAt: { createdAt: 1 },
    "-createdAt": { createdAt: -1 },
    dueDate: { dueDate: 1 },
    "-dueDate": { dueDate: -1 },
    // Priority: urgent(4) > high(3) > medium(2) > low(1)
    // We use a computed sort via aggregation for priority weight
    priority: { priority: 1 }, // fallback for simple sort
  };

  return sortMap[sort] || { createdAt: -1 };
};

// ─── Repository Methods ────────────────────────────────────────────────────────

/**
 * Retrieves all tasks matching the given filters.
 *
 * @param {object} queryParams - Validated query parameters
 * @returns {Promise<{tasks: Task[], total: number, filtered: number}>}
 */
const findAll = async (queryParams = {}) => {
  const filter = buildFilter(queryParams);
  const sort = buildSort(queryParams.sort);

  // Run count queries in parallel for efficiency
  const [tasks, total, filtered] = await Promise.all([
    Task.find(filter).sort(sort).lean({ virtuals: true }),
    Task.countDocuments({}),
    Task.countDocuments(filter),
  ]);

  return { tasks, total, filtered };
};

/**
 * Finds a single task by its MongoDB ObjectId.
 * Returns null if not found (caller decides how to handle).
 *
 * @param {string} id - MongoDB ObjectId string
 * @returns {Promise<Task|null>}
 */
const findById = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return Task.findById(id).lean({ virtuals: true });
};

/**
 * Creates a new task in the database.
 *
 * @param {object} data - Validated task data
 * @returns {Promise<Task>} The created task document
 */
const create = async (data) => {
  const task = new Task(data);
  await task.save();
  // Return as plain object with virtuals (toJSON applied)
  return task.toJSON();
};

/**
 * Updates a task by ID with partial data (PATCH semantics).
 * Returns the updated document or null if not found.
 *
 * @param {string} id - MongoDB ObjectId string
 * @param {object} data - Partial task data to update
 * @returns {Promise<Task|null>}
 */
const updateById = async (id, data) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;

  const task = await Task.findById(id);
  if (!task) return null;

  // Apply updates to the document instance so pre-save middleware runs
  // (findByIdAndUpdate bypasses middleware — we avoid it for status tracking)
  Object.assign(task, data);
  await task.save();

  return task.toJSON();
};

/**
 * Deletes a task by ID.
 * Returns the deleted document's ID or null if not found.
 *
 * @param {string} id - MongoDB ObjectId string
 * @returns {Promise<string|null>} The deleted task ID or null
 */
const deleteById = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;

  const deleted = await Task.findByIdAndDelete(id);
  return deleted ? deleted._id.toString() : null;
};

/**
 * Computes aggregated statistics across all tasks.
 * Uses MongoDB aggregation pipeline for efficiency (single DB round-trip).
 *
 * @returns {Promise<object>} Task statistics
 */
const getStats = async () => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const [statusCounts, priorityCounts, overdueCount, completedToday, total] =
    await Promise.all([
      // Count tasks grouped by status
      Task.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),

      // Count tasks grouped by priority
      Task.aggregate([
        { $group: { _id: "$priority", count: { $sum: 1 } } },
      ]),

      // Count overdue tasks (past due, not done/cancelled)
      Task.countDocuments({
        dueDate: { $lt: now },
        status: { $nin: [TASK_STATUS.DONE, TASK_STATUS.CANCELLED] },
      }),

      // Count tasks completed today
      Task.countDocuments({
        completedAt: { $gte: todayStart },
        status: TASK_STATUS.DONE,
      }),

      // Total task count
      Task.countDocuments({}),
    ]);

  // Convert aggregation arrays to flat objects
  const byStatus = statusCounts.reduce((acc, { _id, count }) => {
    acc[_id] = count;
    return acc;
  }, {});

  const byPriority = priorityCounts.reduce((acc, { _id, count }) => {
    acc[_id] = count;
    return acc;
  }, {});

  return {
    total,
    byStatus,
    byPriority,
    overdue: overdueCount,
    completedToday,
  };
};

module.exports = {
  findAll,
  findById,
  create,
  updateById,
  deleteById,
  getStats,
};
