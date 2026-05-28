const mongoose = require('mongoose');

const academicRecordSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  academicYear: {
    type: String,
    required: true,
    trim: true // e.g., "2024-2025"
  },
  semester: {
    type: String,
    trim: true // e.g., "Fall", "Spring", "1", "2"
  },
  class: {
    type: String,
    required: true,
    trim: true
  },
  section: {
    type: String,
    trim: true
  },

  // Subject-wise records
  subjects: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    
    // Marks breakdown
    internalMarks: {
      type: Number,
      default: 0
    },
    midtermMarks: {
      type: Number,
      default: 0
    },
    finalMarks: {
      type: Number,
      default: 0
    },
    practicalMarks: {
      type: Number,
      default: 0
    },
    assignmentMarks: {
      type: Number,
      default: 0
    },
    totalMarks: {
      type: Number,
      default: 0
    },
    maxMarks: {
      type: Number,
      default: 100
    },
    
    // Grade
    grade: {
      type: String,
      trim: true
    },
    gradePoint: {
      type: Number
    },
    
    // Remarks
    teacherRemarks: {
      type: String,
      trim: true
    },
    
    // Attendance for this subject
    attendancePercentage: {
      type: Number,
      default: 0
    }
  }],

  // Overall performance
  totalMarksObtained: {
    type: Number,
    default: 0
  },
  totalMaxMarks: {
    type: Number,
    default: 0
  },
  overallPercentage: {
    type: Number,
    default: 0
  },
  overallGrade: {
    type: String,
    trim: true
  },
  cgpa: {
    type: Number
  },
  rank: {
    type: Number
  },
  totalStudentsInClass: {
    type: Number
  },

  // Overall attendance
  overallAttendancePercentage: {
    type: Number,
    default: 0
  },

  // Remarks
  principalRemarks: {
    type: String,
    trim: true
  },
  classTeacherRemarks: {
    type: String,
    trim: true
  },

  // Status
  status: {
    type: String,
    enum: ['in_progress', 'completed', 'published'],
    default: 'in_progress'
  },
  publishedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes
academicRecordSchema.index({ student: 1, academicYear: 1 });
academicRecordSchema.index({ class: 1, academicYear: 1 });

// Calculate overall performance before saving
academicRecordSchema.pre('save', function(next) {
  if (this.subjects && this.subjects.length > 0) {
    let totalObtained = 0;
    let totalMax = 0;
    
    this.subjects.forEach(subject => {
      subject.totalMarks = (subject.internalMarks || 0) + 
                          (subject.midtermMarks || 0) + 
                          (subject.finalMarks || 0) + 
                          (subject.practicalMarks || 0) +
                          (subject.assignmentMarks || 0);
      totalObtained += subject.totalMarks;
      totalMax += subject.maxMarks || 100;
    });

    this.totalMarksObtained = totalObtained;
    this.totalMaxMarks = totalMax;
    this.overallPercentage = totalMax > 0 ? Math.round((totalObtained / totalMax) * 100) : 0;
    
    // Calculate grade based on percentage
    this.overallGrade = this.calculateGrade(this.overallPercentage);
  }
  next();
});

// Method to calculate grade
academicRecordSchema.methods.calculateGrade = function(percentage) {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B+';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C';
  if (percentage >= 40) return 'D';
  return 'F';
};

module.exports = mongoose.model('AcademicRecord', academicRecordSchema);
