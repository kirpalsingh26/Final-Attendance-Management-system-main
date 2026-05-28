const mongoose = require('mongoose');

const attendanceRecordSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['present', 'absent', 'late', 'excused'],
    required: true
  },
  markedAt: {
    type: Date,
    default: Date.now
  },
  markedBy: {
    type: String,
    enum: ['face_recognition', 'manual', 'system'],
    default: 'manual'
  },
  confidence: {
    type: Number,
    min: 0,
    max: 100,
    default: null
  },
  remarks: {
    type: String,
    trim: true
  }
});

const attendanceSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true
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
  subject: {
    type: String,
    required: true,
    trim: true
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Session info
  sessionType: {
    type: String,
    enum: ['regular', 'extra', 'lab', 'tutorial'],
    default: 'regular'
  },
  period: {
    type: Number,
    min: 1,
    max: 12
  },
  startTime: {
    type: String // HH:MM format
  },
  endTime: {
    type: String // HH:MM format
  },

  // Attendance records for all students
  records: [attendanceRecordSchema],

  // Statistics
  totalStudents: {
    type: Number,
    default: 0
  },
  presentCount: {
    type: Number,
    default: 0
  },
  absentCount: {
    type: Number,
    default: 0
  },
  lateCount: {
    type: Number,
    default: 0
  },

  // Session status
  status: {
    type: String,
    enum: ['in_progress', 'completed', 'cancelled'],
    default: 'in_progress'
  },
  
  // Whether face recognition was used
  usedFaceRecognition: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes
attendanceSchema.index({ date: 1, class: 1, subject: 1 });
attendanceSchema.index({ teacher: 1, date: -1 });
attendanceSchema.index({ 'records.student': 1, date: -1 });
attendanceSchema.index({ class: 1, date: -1 });

// Calculate statistics before saving
attendanceSchema.pre('save', function(next) {
  if (this.records && this.records.length > 0) {
    this.totalStudents = this.records.length;
    this.presentCount = this.records.filter(r => r.status === 'present').length;
    this.absentCount = this.records.filter(r => r.status === 'absent').length;
    this.lateCount = this.records.filter(r => r.status === 'late').length;
  }
  next();
});

// Static method to get student's attendance summary
attendanceSchema.statics.getStudentSummary = async function(studentId, startDate, endDate) {
  const match = {
    'records.student': new mongoose.Types.ObjectId(studentId)
  };
  
  if (startDate && endDate) {
    match.date = { $gte: startDate, $lte: endDate };
  }

  const result = await this.aggregate([
    { $match: match },
    { $unwind: '$records' },
    { $match: { 'records.student': new mongoose.Types.ObjectId(studentId) } },
    {
      $group: {
        _id: '$records.status',
        count: { $sum: 1 }
      }
    }
  ]);

  const summary = {
    total: 0,
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
    percentage: 0
  };

  result.forEach(r => {
    summary[r._id] = r.count;
    summary.total += r.count;
  });

  if (summary.total > 0) {
    summary.percentage = Math.round(((summary.present + summary.late) / summary.total) * 100);
  }

  return summary;
};

module.exports = mongoose.model('Attendance', attendanceSchema);
