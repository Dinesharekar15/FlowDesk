/**
 * Task.js — Mongoose Task Schema and Model
 *
 * This is the single source of truth for task data structure.
 * The schema enforces data integrity at the database level —
 * the last line of defense even if validation middleware is bypassed.
 *
 * Fields:
 *   title        - Required. The task name.
 *   description  - Optional. Rich context for the task.
 *   status       - Workflow state: todo → in-progress → in-review → done
 *   priority     - Urgency level: urgent | high | medium | low
 *   tags         - Array of label strings for categorization
 *   dueDate      - Optional deadline
 *   completedAt  - Auto-set when status changes to 'done'
 *
 * Middleware:
 *   pre('save') - Automatically manages completedAt based on status changes
 *
 * Transforms:
 *   toJSON - Renames _id → id and removes __v from all responses
 */

"use strict";

const mongoose = require("mongoose");

// ─── Enum Values ───────────────────────────────────────────────────────────────

const TASK_STATUS = {
  TODO: "todo",
  IN_PROGRESS: "in-progress",
  IN_REVIEW: "in-review",
  DONE: "done",
  CANCELLED: "cancelled",
};

const TASK_PRIORITY = {
  URGENT: "urgent",
  HIGH: "high",
  MEDIUM: "medium",
  LOW: "low",
};

const STATUS_VALUES = Object.values(TASK_STATUS);
const PRIORITY_VALUES = Object.values(TASK_PRIORITY);

// ─── Schema Definition ─────────────────────────────────────────────────────────

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
      minlength: [1, "Title cannot be empty"],
      maxlength: [200, "Title cannot exceed 200 characters"],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
      default: "",
    },

    status: {
      type: String,
      enum: {
        values: STATUS_VALUES,
        message: `Status must be one of: ${STATUS_VALUES.join(", ")}`,
      },
      default: TASK_STATUS.TODO,
      index: true,
    },

    priority: {
      type: String,
      enum: {
        values: PRIORITY_VALUES,
        message: `Priority must be one of: ${PRIORITY_VALUES.join(", ")}`,
      },
      default: TASK_PRIORITY.MEDIUM,
      index: true,
    },

    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (tags) => tags.length <= 10,
        message: "A task cannot have more than 10 tags",
      },
    },

    dueDate: {
      type: Date,
      default: null,
      index: true,
    },

    // Automatically set when status changes to 'done', cleared when uncompleted
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    // Automatically adds createdAt and updatedAt fields
    timestamps: true,

    // Index on createdAt for default sort (newest first)
    // Defined at schema level so Mongoose creates it automatically
  }
);

// ─── Indexes ───────────────────────────────────────────────────────────────────

// Compound index for the most common query: filter by status, sort by createdAt
taskSchema.index({ status: 1, createdAt: -1 });

// Compound index: filter by priority, sort by due date
taskSchema.index({ priority: 1, dueDate: 1 });

// Text index for search functionality
taskSchema.index(
  { title: "text", description: "text" },
  { weights: { title: 10, description: 5 } } // Title matches rank higher
);

// ─── Virtuals ──────────────────────────────────────────────────────────────────

/**
 * isOverdue — computed field
 * True when dueDate is in the past and task is not completed or cancelled.
 */
taskSchema.virtual("isOverdue").get(function () {
  if (!this.dueDate) return false;
  if (
    this.status === TASK_STATUS.DONE ||
    this.status === TASK_STATUS.CANCELLED
  ) {
    return false;
  }
  return new Date(this.dueDate) < new Date();
});

// ─── Pre-save Middleware ───────────────────────────────────────────────────────

/**
 * Automatically manages completedAt timestamp:
 *   - Sets completedAt when status changes TO 'done'
 *   - Clears completedAt when status changes FROM 'done'
 */
taskSchema.pre("save", function (next) {
  if (this.isModified("status")) {
    if (this.status === TASK_STATUS.DONE && !this.completedAt) {
      this.completedAt = new Date();
    } else if (this.status !== TASK_STATUS.DONE) {
      this.completedAt = null;
    }
  }
  next();
});

/**
 * Ensures tags are trimmed and lowercased for consistency.
 */
taskSchema.pre("save", function (next) {
  if (this.isModified("tags")) {
    this.tags = this.tags
      .map((tag) => tag.trim().toLowerCase())
      .filter((tag) => tag.length > 0);
  }
  next();
});

// ─── JSON Transform ────────────────────────────────────────────────────────────

/**
 * When a Task document is converted to JSON (for API responses):
 *   - _id is exposed as 'id' (no underscore — cleaner for frontend)
 *   - __v (version key) is removed
 *   - Virtual fields (isOverdue) are included
 */
taskSchema.set("toJSON", {
  virtuals: true,
  transform: (_, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

// ─── Model Export ──────────────────────────────────────────────────────────────

const Task = mongoose.model("Task", taskSchema);

module.exports = { Task, TASK_STATUS, TASK_PRIORITY, STATUS_VALUES, PRIORITY_VALUES };
