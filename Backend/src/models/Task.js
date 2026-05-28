const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Task title is required'],
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    required: [true, 'Task description is required'],
    trim: true
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  subject: {
    type: String,
    required: true,
    trim: true
  },
  
  // Assignment target - either specific students or entire class
  assignmentType: {
    type: String,
    enum: ['individual', 'class'],
    default: 'class'
  },
  assignedTo: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  assignedClass: {
    type: String,
    trim: true
  },
  assignedSection: {
    type: String,
    trim: true
  },

  // Task details
  taskType: {
    type: String,
    enum: ['assignment', 'homework', 'project', 'quiz', 'presentation', 'other'],
    default: 'assignment'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  maxMarks: {
    type: Number,
    default: 100
  },
  
  // Dates
  dueDate: {
    type: Date,
    required: [true, 'Due date is required']
  },
  publishedAt: {
    type: Date,
    default: Date.now
  },

  // Attachments
  attachments: [{
    filename: String,
    originalName: String,
    path: String,
    mimetype: String,
    size: Number,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Task settings
  allowLateSubmission: {
    type: Boolean,
    default: false
  },
  latePenaltyPercent: {
    type: Number,
    default: 0
  },
  allowResubmission: {
    type: Boolean,
    default: false
  },
  maxResubmissions: {
    type: Number,
    default: 1
  },

  // Instructions
  instructions: {
    type: String,
    trim: true
  },

  // Status
  status: {
    type: String,
    enum: ['draft', 'published', 'closed'],
    default: 'published'
  },

  // Statistics (updated via hooks or methods)
  totalAssigned: {
    type: Number,
    default: 0
  },
  totalSubmitted: {
    type: Number,
    default: 0
  },
  totalGraded: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Indexes
taskSchema.index({ teacher: 1, createdAt: -1 });
taskSchema.index({ assignedClass: 1, dueDate: 1 });
taskSchema.index({ assignedTo: 1 });
taskSchema.index({ status: 1, dueDate: 1 });

module.exports = mongoose.model('Task', taskSchema);
