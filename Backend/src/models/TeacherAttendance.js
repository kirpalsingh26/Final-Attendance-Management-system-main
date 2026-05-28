const mongoose = require('mongoose');

// Teacher-specific attendance (different from student attendance)
const teacherAttendanceSchema = new mongoose.Schema({
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['present', 'absent', 'leave', 'half_day', 'work_from_home'],
    required: true
  },
  
  // Check-in/out times
  checkInTime: {
    type: String // HH:MM format
  },
  checkOutTime: {
    type: String // HH:MM format
  },
  
  // Leave details
  leaveType: {
    type: String,
    enum: ['sick', 'casual', 'earned', 'maternity', 'paternity', 'unpaid', 'other']
  },
  leaveReason: {
    type: String,
    trim: true
  },
  
  // Marked by (admin)
  markedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  remarks: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Compound index for unique daily attendance
teacherAttendanceSchema.index({ teacher: 1, date: 1 }, { unique: true });
teacherAttendanceSchema.index({ date: 1, status: 1 });

module.exports = mongoose.model('TeacherAttendance', teacherAttendanceSchema);
