const mongoose = require('mongoose');

const taskSubmissionSchema = new mongoose.Schema({
  task: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    required: true
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Submission content
  submissionText: {
    type: String,
    trim: true
  },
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

  // Submission status
  status: {
    type: String,
    enum: ['pending', 'submitted', 'late', 'graded', 'returned', 'resubmitted'],
    default: 'pending'
  },
  submittedAt: {
    type: Date
  },
  isLate: {
    type: Boolean,
    default: false
  },

  // Grading
  grade: {
    type: Number,
    min: 0
  },
  feedback: {
    type: String,
    trim: true
  },
  gradedAt: {
    type: Date
  },
  gradedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Resubmission tracking
  resubmissionCount: {
    type: Number,
    default: 0
  },
  previousSubmissions: [{
    submissionText: String,
    attachments: [{
      filename: String,
      originalName: String,
      path: String
    }],
    submittedAt: Date,
    grade: Number,
    feedback: String
  }]
}, {
  timestamps: true
});

// Indexes
taskSubmissionSchema.index({ task: 1, student: 1 }, { unique: true });
taskSubmissionSchema.index({ student: 1, status: 1 });
taskSubmissionSchema.index({ task: 1, status: 1 });

// Method to mark as submitted
taskSubmissionSchema.methods.submit = async function(task) {
  this.status = 'submitted';
  this.submittedAt = new Date();
  
  // Check if late
  if (task.dueDate && new Date() > task.dueDate) {
    this.isLate = true;
    if (!task.allowLateSubmission) {
      throw new Error('Late submissions are not allowed for this task');
    }
    this.status = 'late';
  }
  
  return this.save();
};

module.exports = mongoose.model('TaskSubmission', taskSubmissionSchema);
