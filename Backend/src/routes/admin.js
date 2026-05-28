const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const TeacherAttendance = require('../models/TeacherAttendance');
const Task = require('../models/Task');
const Notification = require('../models/Notification');
const { verifyToken, authorizeRole } = require('../middleware/auth');
const { createUserValidation, updateUserValidation, mongoIdParam } = require('../middleware/validators');
const handleValidation = require('../middleware/handleValidation');

// All admin routes require authentication and admin role
router.use(verifyToken);
router.use(authorizeRole('admin'));

// ==================== DASHBOARD ====================

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Admin only
router.get('/dashboard', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Count totals
    const [totalStudents, totalTeachers, todayAttendance, pendingTasks] = await Promise.all([
      User.countDocuments({ role: 'student', isActive: true }),
      User.countDocuments({ role: 'teacher', isActive: true }),
      Attendance.find({ date: { $gte: today, $lt: tomorrow }, status: 'completed' }),
      Task.countDocuments({ status: 'published', dueDate: { $gte: today } })
    ]);

    // Calculate today's attendance stats
    let presentToday = 0;
    let absentToday = 0;
    todayAttendance.forEach(att => {
      presentToday += att.presentCount || 0;
      absentToday += att.absentCount || 0;
    });

    // Teacher attendance today
    const teacherAttendance = await TeacherAttendance.aggregate([
      { $match: { date: { $gte: today, $lt: tomorrow } } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const teacherStats = {
      present: 0,
      absent: 0,
      leave: 0
    };
    teacherAttendance.forEach(t => {
      if (t._id === 'present') teacherStats.present = t.count;
      else if (t._id === 'absent') teacherStats.absent = t.count;
      else if (t._id === 'leave') teacherStats.leave = t.count;
    });

    // Recent activity
    const recentNotifications = await Notification.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title type createdAt');

    res.json({
      success: true,
      data: {
        totalStudents,
        totalTeachers,
        todayStudentAttendance: {
          present: presentToday,
          absent: absentToday,
          total: presentToday + absentToday
        },
        todayTeacherAttendance: teacherStats,
        pendingTasks,
        recentNotifications
      }
    });

  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ success: false, message: 'Failed to load dashboard' });
  }
});

// ==================== TEACHER MANAGEMENT ====================

// @route   GET /api/admin/teachers
// @desc    Get all teachers
// @access  Admin only
router.get('/teachers', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, department, isActive } = req.query;
    const query = { role: 'teacher' };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { teacherId: { $regex: search, $options: 'i' } }
      ];
    }
    if (department) query.department = department;
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const [teachers, total] = await Promise.all([
      User.find(query)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit)),
      User.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        teachers,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get teachers error:', error);
    res.status(500).json({ success: false, message: 'Failed to get teachers' });
  }
});

// @route   POST /api/admin/teachers
// @desc    Create new teacher
// @access  Admin only
router.post('/teachers', createUserValidation, handleValidation, async (req, res) => {
  try {
    const { email } = req.body;

    // Check if email exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const teacher = new User({
      ...req.body,
      role: 'teacher'
    });

    await teacher.save();

    // Emit event
    const io = req.app.get('io');
    if (io) {
      io.to('role:admin').emit('teacher:created', { teacherId: teacher.teacherId });
    }

    res.status(201).json({
      success: true,
      message: 'Teacher created successfully',
      data: { teacher: teacher.toPublicJSON() }
    });

  } catch (error) {
    console.error('Create teacher error:', error);
    res.status(500).json({ success: false, message: 'Failed to create teacher' });
  }
});

// @route   GET /api/admin/teachers/:id
// @desc    Get teacher by ID
// @access  Admin only
router.get('/teachers/:id', mongoIdParam, handleValidation, async (req, res) => {
  try {
    const teacher = await User.findOne({ _id: req.params.id, role: 'teacher' })
      .select('-password');

    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }

    res.json({ success: true, data: { teacher } });

  } catch (error) {
    console.error('Get teacher error:', error);
    res.status(500).json({ success: false, message: 'Failed to get teacher' });
  }
});

// @route   PUT /api/admin/teachers/:id
// @desc    Update teacher
// @access  Admin only
router.put('/teachers/:id', mongoIdParam, updateUserValidation, handleValidation, async (req, res) => {
  try {
    const updates = { ...req.body };
    delete updates.role; // Can't change role
    delete updates.teacherId; // Can't change ID

    // If password provided, it will be hashed by pre-save hook
    const teacher = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'teacher' },
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password');

    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }

    res.json({
      success: true,
      message: 'Teacher updated successfully',
      data: { teacher }
    });

  } catch (error) {
    console.error('Update teacher error:', error);
    res.status(500).json({ success: false, message: 'Failed to update teacher' });
  }
});

// @route   DELETE /api/admin/teachers/:id
// @desc    Delete (deactivate) teacher
// @access  Admin only
router.delete('/teachers/:id', mongoIdParam, handleValidation, async (req, res) => {
  try {
    const teacher = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'teacher' },
      { $set: { isActive: false } },
      { new: true }
    );

    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }

    res.json({
      success: true,
      message: 'Teacher deactivated successfully'
    });

  } catch (error) {
    console.error('Delete teacher error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete teacher' });
  }
});

// ==================== STUDENT MANAGEMENT ====================

// @route   GET /api/admin/students
// @desc    Get all students
// @access  Admin only
router.get('/students', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, class: className, section, isActive } = req.query;
    const query = { role: 'student' };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { studentId: { $regex: search, $options: 'i' } },
        { rollNumber: { $regex: search, $options: 'i' } }
      ];
    }
    if (className) query.class = className;
    if (section) query.section = section;
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const [students, total] = await Promise.all([
      User.find(query)
        .select('-password')
        .sort({ class: 1, rollNumber: 1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit)),
      User.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        students,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({ success: false, message: 'Failed to get students' });
  }
});

// @route   POST /api/admin/students
// @desc    Create new student
// @access  Admin only
router.post('/students', createUserValidation, handleValidation, async (req, res) => {
  try {
    const { email } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const student = new User({
      ...req.body,
      role: 'student'
    });

    await student.save();

    res.status(201).json({
      success: true,
      message: 'Student created successfully',
      data: { student: student.toPublicJSON() }
    });

  } catch (error) {
    console.error('Create student error:', error);
    res.status(500).json({ success: false, message: 'Failed to create student' });
  }
});

// @route   PUT /api/admin/students/:id
// @desc    Update student
// @access  Admin only
router.put('/students/:id', mongoIdParam, updateUserValidation, handleValidation, async (req, res) => {
  try {
    const updates = { ...req.body };
    delete updates.role;
    delete updates.studentId;

    const student = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'student' },
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password');

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    res.json({
      success: true,
      message: 'Student updated successfully',
      data: { student }
    });

  } catch (error) {
    console.error('Update student error:', error);
    res.status(500).json({ success: false, message: 'Failed to update student' });
  }
});

// @route   DELETE /api/admin/students/:id
// @desc    Delete (deactivate) student
// @access  Admin only
router.delete('/students/:id', mongoIdParam, handleValidation, async (req, res) => {
  try {
    const student = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'student' },
      { $set: { isActive: false } },
      { new: true }
    );

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    res.json({
      success: true,
      message: 'Student deactivated successfully'
    });

  } catch (error) {
    console.error('Delete student error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete student' });
  }
});

// ==================== TEACHER ATTENDANCE ====================

// @route   GET /api/admin/teacher-attendance
// @desc    Get teacher attendance records
// @access  Admin only
router.get('/teacher-attendance', async (req, res) => {
  try {
    const { date, startDate, endDate, teacherId } = req.query;
    const query = {};

    if (date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      const nextDay = new Date(d);
      nextDay.setDate(nextDay.getDate() + 1);
      query.date = { $gte: d, $lt: nextDay };
    } else if (startDate && endDate) {
      query.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }

    if (teacherId) query.teacher = teacherId;

    const attendance = await TeacherAttendance.find(query)
      .populate('teacher', 'name email teacherId')
      .populate('markedBy', 'name')
      .sort({ date: -1 });

    res.json({ success: true, data: { attendance } });

  } catch (error) {
    console.error('Get teacher attendance error:', error);
    res.status(500).json({ success: false, message: 'Failed to get attendance' });
  }
});

// @route   POST /api/admin/teacher-attendance
// @desc    Mark teacher attendance
// @access  Admin only
router.post('/teacher-attendance', async (req, res) => {
  try {
    const { teacherId, date, status, checkInTime, checkOutTime, leaveType, leaveReason, remarks } = req.body;

    // Validate teacher
    const teacher = await User.findOne({ _id: teacherId, role: 'teacher' });
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }

    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);

    // Check for existing record
    let attendance = await TeacherAttendance.findOne({
      teacher: teacherId,
      date: attendanceDate
    });

    if (attendance) {
      // Update existing
      attendance.status = status;
      attendance.checkInTime = checkInTime;
      attendance.checkOutTime = checkOutTime;
      attendance.leaveType = leaveType;
      attendance.leaveReason = leaveReason;
      attendance.remarks = remarks;
      attendance.markedBy = req.user._id;
    } else {
      // Create new
      attendance = new TeacherAttendance({
        teacher: teacherId,
        date: attendanceDate,
        status,
        checkInTime,
        checkOutTime,
        leaveType,
        leaveReason,
        remarks,
        markedBy: req.user._id
      });
    }

    await attendance.save();

    res.json({
      success: true,
      message: 'Attendance marked successfully',
      data: { attendance }
    });

  } catch (error) {
    console.error('Mark teacher attendance error:', error);
    res.status(500).json({ success: false, message: 'Failed to mark attendance' });
  }
});

// @route   POST /api/admin/teacher-attendance/bulk
// @desc    Mark attendance for multiple teachers
// @access  Admin only
router.post('/teacher-attendance/bulk', async (req, res) => {
  try {
    const { date, records } = req.body;

    if (!records || !Array.isArray(records)) {
      return res.status(400).json({ success: false, message: 'Records array is required' });
    }

    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);

    const operations = records.map(record => ({
      updateOne: {
        filter: { teacher: record.teacherId, date: attendanceDate },
        update: {
          $set: {
            status: record.status,
            checkInTime: record.checkInTime,
            checkOutTime: record.checkOutTime,
            leaveType: record.leaveType,
            remarks: record.remarks,
            markedBy: req.user._id
          }
        },
        upsert: true
      }
    }));

    await TeacherAttendance.bulkWrite(operations);

    res.json({
      success: true,
      message: `Attendance marked for ${records.length} teachers`
    });

  } catch (error) {
    console.error('Bulk teacher attendance error:', error);
    res.status(500).json({ success: false, message: 'Failed to mark attendance' });
  }
});

// ==================== ATTENDANCE REPORTS ====================

// @route   GET /api/admin/attendance/reports
// @desc    Get attendance reports
// @access  Admin only
router.get('/attendance/reports', async (req, res) => {
  try {
    const { startDate, endDate, class: className, type = 'student' } = req.query;

    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    if (type === 'teacher') {
      const report = await TeacherAttendance.aggregate([
        { $match: { date: { $gte: start, $lte: end } } },
        {
          $group: {
            _id: { teacher: '$teacher', status: '$status' },
            count: { $sum: 1 }
          }
        },
        {
          $group: {
            _id: '$_id.teacher',
            stats: {
              $push: { status: '$_id.status', count: '$count' }
            }
          }
        },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'teacher'
          }
        },
        { $unwind: '$teacher' },
        {
          $project: {
            teacherId: '$teacher.teacherId',
            name: '$teacher.name',
            email: '$teacher.email',
            stats: 1
          }
        }
      ]);

      return res.json({ success: true, data: { report, type: 'teacher' } });
    }

    // Student attendance report
    const match = { date: { $gte: start, $lte: end } };
    if (className) match.class = className;

    const report = await Attendance.aggregate([
      { $match: match },
      { $unwind: '$records' },
      {
        $group: {
          _id: { student: '$records.student', status: '$records.status' },
          count: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: '$_id.student',
          stats: { $push: { status: '$_id.status', count: '$count' } }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'student'
        }
      },
      { $unwind: '$student' },
      {
        $project: {
          studentId: '$student.studentId',
          name: '$student.name',
          rollNumber: '$student.rollNumber',
          class: '$student.class',
          stats: 1
        }
      },
      { $sort: { class: 1, rollNumber: 1 } }
    ]);

    res.json({ success: true, data: { report, type: 'student' } });

  } catch (error) {
    console.error('Attendance report error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate report' });
  }
});

// @route   GET /api/admin/attendance/export
// @desc    Export attendance data as CSV
// @access  Admin only
router.get('/attendance/export', async (req, res) => {
  try {
    const { startDate, endDate, class: className, type = 'student' } = req.query;

    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    let csvData = '';

    if (type === 'teacher') {
      csvData = 'Teacher ID,Name,Email,Date,Status,Check In,Check Out,Remarks\n';
      
      const attendance = await TeacherAttendance.find({ date: { $gte: start, $lte: end } })
        .populate('teacher', 'teacherId name email')
        .sort({ date: -1, 'teacher.name': 1 });

      attendance.forEach(a => {
        csvData += `${a.teacher?.teacherId || ''},${a.teacher?.name || ''},${a.teacher?.email || ''},${a.date.toISOString().split('T')[0]},${a.status},${a.checkInTime || ''},${a.checkOutTime || ''},${a.remarks || ''}\n`;
      });
    } else {
      csvData = 'Student ID,Name,Roll No,Class,Date,Subject,Status\n';
      
      const match = { date: { $gte: start, $lte: end } };
      if (className) match.class = className;

      const attendance = await Attendance.find(match)
        .populate('records.student', 'studentId name rollNumber class')
        .sort({ date: -1 });

      attendance.forEach(a => {
        a.records.forEach(r => {
          if (r.student) {
            csvData += `${r.student.studentId},${r.student.name},${r.student.rollNumber},${a.class},${a.date.toISOString().split('T')[0]},${a.subject},${r.status}\n`;
          }
        });
      });
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=attendance_${type}_${start.toISOString().split('T')[0]}_${end.toISOString().split('T')[0]}.csv`);
    res.send(csvData);

  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ success: false, message: 'Failed to export data' });
  }
});

// ==================== NOTIFICATIONS ====================

// @route   POST /api/admin/notifications
// @desc    Create and broadcast notification
// @access  Admin only
router.post('/notifications', async (req, res) => {
  try {
    const { title, message, type, recipientType, recipientRole, recipientClass, recipientUsers, priority } = req.body;

    const io = req.app.get('io');

    const notification = await Notification.createAndEmit(io, {
      title,
      message,
      type: type || 'announcement',
      sender: req.user._id,
      senderRole: 'admin',
      recipientType,
      recipientRole,
      recipientClass,
      recipientUsers,
      priority: priority || 'normal'
    });

    res.status(201).json({
      success: true,
      message: 'Notification sent successfully',
      data: { notification }
    });

  } catch (error) {
    console.error('Create notification error:', error);
    res.status(500).json({ success: false, message: 'Failed to send notification' });
  }
});

// ==================== STATISTICS ====================

// @route   GET /api/admin/stats/classes
// @desc    Get list of all classes
// @access  Admin only
router.get('/stats/classes', async (req, res) => {
  try {
    const classes = await User.distinct('class', { role: 'student', isActive: true });
    res.json({ success: true, data: { classes: classes.filter(c => c) } });
  } catch (error) {
    console.error('Get classes error:', error);
    res.status(500).json({ success: false, message: 'Failed to get classes' });
  }
});

// @route   GET /api/admin/stats/departments
// @desc    Get list of all departments
// @access  Admin only
router.get('/stats/departments', async (req, res) => {
  try {
    const departments = await User.distinct('department', { role: 'teacher', isActive: true });
    res.json({ success: true, data: { departments: departments.filter(d => d) } });
  } catch (error) {
    console.error('Get departments error:', error);
    res.status(500).json({ success: false, message: 'Failed to get departments' });
  }
});

module.exports = router;
