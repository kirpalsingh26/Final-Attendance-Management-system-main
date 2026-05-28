const express = require('express');
const router = express.Router();
const axios = require('axios');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Task = require('../models/Task');
const TaskSubmission = require('../models/TaskSubmission');
const Notification = require('../models/Notification');
const { verifyToken, authorizeRole } = require('../middleware/auth');
const { markAttendanceValidation, createTaskValidation, mongoIdParam } = require('../middleware/validators');
const handleValidation = require('../middleware/handleValidation');

// All teacher routes require authentication and teacher role
router.use(verifyToken);
router.use(authorizeRole('teacher'));

// ==================== DASHBOARD ====================

// @route   GET /api/teacher/dashboard
// @desc    Get teacher dashboard data
// @access  Teacher only
router.get('/dashboard', async (req, res) => {
  try {
    const teacherId = req.user._id;
    const assignedClasses = req.user.assignedClasses || [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Total students across assigned classes
    const totalStudents = await User.countDocuments({
      role: 'student',
      class: { $in: assignedClasses },
      isActive: true
    });

    // Today's attendance summary
    const todaySessions = await Attendance.find({
      teacher: teacherId,
      date: { $gte: today, $lt: tomorrow }
    }).select('presentCount absentCount totalStudents');

    const todayPresent = todaySessions.reduce((s, a) => s + (a.presentCount || 0), 0);
    const todayAbsent = todaySessions.reduce((s, a) => s + (a.absentCount || 0), 0);
    const todayTotal = todayPresent + todayAbsent;
    const todayAttendance = {
      present: todayPresent,
      absent: todayAbsent,
      percentage: todayTotal > 0 ? Math.round((todayPresent / todayTotal) * 100) : 0
    };

    // Active tasks
    const activeTasks = await Task.countDocuments({
      teacher: teacherId,
      dueDate: { $gte: new Date() }
    });

    // Pending submissions (submitted but not graded)
    const teacherTaskIds = await Task.find({ teacher: teacherId }).distinct('_id');
    const pendingSubmissions = await TaskSubmission.countDocuments({
      task: { $in: teacherTaskIds },
      status: 'submitted'
    });

    // Recent attendance sessions (last 10)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentAttendanceDocs = await Attendance.find({
      teacher: teacherId,
      date: { $gte: thirtyDaysAgo }
    })
      .sort({ date: -1 })
      .limit(10)
      .select('class subject date presentCount absentCount totalStudents');

    const recentSessions = recentAttendanceDocs.map(a => {
      const total = (a.presentCount || 0) + (a.absentCount || 0) || a.totalStudents || 0;
      return {
        class: a.subject ? `${a.class} – ${a.subject}` : a.class,
        date: a.date,
        presentCount: a.presentCount || 0,
        totalCount: total,
        percentage: total > 0 ? Math.round(((a.presentCount || 0) / total) * 100) : 0
      };
    });

    // Low attendance students (below 75%)
    const allStudents = await User.find({
      role: 'student',
      class: { $in: assignedClasses },
      isActive: true
    }).select('name class rollNumber _id');

    const attendanceAgg = await Attendance.aggregate([
      { $match: { teacher: teacherId } },
      { $unwind: '$records' },
      { $group: {
        _id: '$records.student',
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $in: ['$records.status', ['present', 'late']] }, 1, 0] } }
      }}
    ]);

    const attMap = {};
    attendanceAgg.forEach(r => { attMap[r._id.toString()] = r; });

    const lowAttendanceStudents = allStudents
      .map(s => {
        const rec = attMap[s._id.toString()];
        if (!rec || rec.total === 0) return null;
        const pct = Math.round((rec.present / rec.total) * 100);
        return pct < 75 ? { name: s.name, class: s.class, rollNumber: s.rollNumber, percentage: pct } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.percentage - b.percentage)
      .slice(0, 9);

    res.json({
      success: true,
      data: {
        totalStudents,
        todayAttendance,
        activeTasks,
        pendingSubmissions,
        recentSessions,
        lowAttendanceStudents
      }
    });

  } catch (error) {
    console.error('Teacher dashboard error:', error);
    res.status(500).json({ success: false, message: 'Failed to load dashboard' });
  }
});

// ==================== STUDENT MANAGEMENT ====================

// @route   GET /api/teacher/students
// @desc    Get students in assigned classes
// @access  Teacher only
router.get('/students', async (req, res) => {
  try {
    const { class: className, section, search, page = 1, limit = 50 } = req.query;
    const assignedClasses = req.user.assignedClasses || [];

    // Teachers can only see students in their assigned classes
    const query = {
      role: 'student',
      isActive: true
    };

    if (assignedClasses.length > 0) {
      query.class = { $in: assignedClasses };
      if (className && assignedClasses.includes(className)) {
        query.class = className;
      }
    } else if (className) {
      query.class = className;
    }
    if (section) query.section = section;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { rollNumber: { $regex: search, $options: 'i' } }
      ];
    }

    const [students, total] = await Promise.all([
      User.find(query)
        .select('name email studentId rollNumber class section faceRegistered avatar')
        .sort({ class: 1, rollNumber: 1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit)),
      User.countDocuments(query)
    ]);

    // Attach attendance percentage for each student
    const studentIds = students.map(s => s._id);
    const attSummary = await Attendance.aggregate([
      { $match: { 'records.student': { $in: studentIds } } },
      { $unwind: '$records' },
      { $match: { 'records.student': { $in: studentIds } } },
      { $group: {
        _id: '$records.student',
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $in: ['$records.status', ['present', 'late']] }, 1, 0] } }
      }}
    ]);
    const attMap = {};
    attSummary.forEach(a => { attMap[a._id.toString()] = Math.round((a.present / a.total) * 100); });

    const enriched = students.map(s => ({
      ...s.toObject(),
      attendancePercentage: attMap[s._id.toString()] ?? 0
    }));

    res.json({
      success: true,
      data: {
        students: enriched,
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

// @route   POST /api/teacher/students
// @desc    Create new student (teacher can add students to their classes)
// @access  Teacher only
router.post('/students', async (req, res) => {
  try {
    const { name, email, password, rollNumber, class: className, section, phone, parentName, parentPhone, parentEmail, avatar } = req.body;
    const assignedClasses = req.user.assignedClasses || [];

    // Verify teacher is assigned to this class (skip if no assigned classes set)
    if (assignedClasses.length > 0 && !assignedClasses.includes(className)) {
      return res.status(403).json({
        success: false,
        message: 'You can only add students to your assigned classes'
      });
    }

    // Auto-generate credentials
    const roll = rollNumber || Math.floor(1000 + Math.random() * 9000).toString();
    const firstName = name.trim().split(/\s+/)[0].toLowerCase().replace(/[^a-z0-9]/g, '');
    const sec = (section || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const resolvedEmail = `${firstName}.${roll.toLowerCase()}@student.com`;
    const resolvedPassword = sec ? `${firstName}_${roll.toLowerCase()}_${sec}` : `${firstName}_${roll.toLowerCase()}`;

    const existingUser = await User.findOne({ email: resolvedEmail });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'A student with this name and roll number already exists' });
    }

    const student = new User({
      name,
      email: resolvedEmail,
      password: resolvedPassword,
      rollNumber: roll,
      role: 'student',
      class: className,
      section,
      phone,
      parentName,
      parentPhone,
      parentEmail,
      avatar
    });

    await student.save();

    res.status(201).json({
      success: true,
      message: 'Student created successfully',
      data: {
        student: student.toPublicJSON(),
        loginCredentials: { email: resolvedEmail, password: resolvedPassword }
      }
    });

  } catch (error) {
    console.error('Create student error:', error);
    res.status(500).json({ success: false, message: 'Failed to create student' });
  }
});

// @route   PUT /api/teacher/students/:id
// @desc    Update student
// @access  Teacher only
router.put('/students/:id', mongoIdParam, handleValidation, async (req, res) => {
  try {
    const assignedClasses = req.user.assignedClasses || [];
    
    // Find student and verify class
    const student = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    if (!assignedClasses.includes(student.class)) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this student' });
    }

    const updates = { ...req.body };
    delete updates.role;
    delete updates.studentId;
    delete updates.password; // Teachers can't change student passwords

    // If changing class, verify new class is assigned
    if (updates.class && !assignedClasses.includes(updates.class)) {
      return res.status(403).json({
        success: false,
        message: 'You can only move students to your assigned classes'
      });
    }

    const updatedStudent = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      success: true,
      message: 'Student updated successfully',
      data: { student: updatedStudent }
    });

  } catch (error) {
    console.error('Update student error:', error);
    res.status(500).json({ success: false, message: 'Failed to update student' });
  }
});

// @route   GET /api/teacher/students/:id/stats
// @desc    Get student attendance stats and task submissions for a teacher
// @access  Teacher only
router.get('/students/:id/stats', mongoIdParam, handleValidation, async (req, res) => {
  try {
    const { month, year } = req.query;
    const student = await User.findOne({ _id: req.params.id, role: 'student', isActive: true })
      .select('name email studentId rollNumber class section avatar phone faceRegistered');

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const assignedClasses = req.user.assignedClasses || [];
    if (!assignedClasses.includes(student.class)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const now = new Date();
    const targetYear = Number(year) || now.getFullYear();
    const targetMonth = Number(month) || (now.getMonth() + 1);
    const startDate = new Date(targetYear, targetMonth - 1, 1);
    const endDate = new Date(targetYear, targetMonth, 0, 23, 59, 59, 999);

    const attendanceDocs = await Attendance.find({
      'records.student': student._id,
      date: { $gte: startDate, $lte: endDate }
    }).select('date subject records').sort({ date: -1 });

    const attendanceRecords = attendanceDocs.map(att => {
      const studentRecord = att.records.find(r => r.student.toString() === student._id.toString());
      return {
        _id: att._id,
        date: att.date,
        subject: att.subject,
        status: studentRecord?.status || 'absent',
        markedAt: studentRecord?.markedAt || null,
        markedBy: studentRecord?.markedBy || 'manual'
      };
    });

    const summary = await Attendance.getStudentSummary(student._id, startDate, endDate);

    const submissions = await TaskSubmission.find({ student: student._id })
      .populate({ path: 'task', select: 'title subject maxMarks dueDate teacher' })
      .sort({ submittedAt: -1 });

    const filteredSubmissions = submissions.filter(s => s.task && s.task.teacher &&
      s.task.teacher.toString() === req.user._id.toString());

    res.json({
      success: true,
      data: {
        student,
        attendance: {
          month: targetMonth,
          year: targetYear,
          summary,
          records: attendanceRecords
        },
        submissions: filteredSubmissions
      }
    });
  } catch (error) {
    console.error('Get student stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to get student stats' });
  }
});

// @route   DELETE /api/teacher/students/:id
// @desc    Deactivate student
// @access  Teacher only
router.delete('/students/:id', mongoIdParam, handleValidation, async (req, res) => {
  try {
    const assignedClasses = req.user.assignedClasses || [];
    
    const student = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    if (!assignedClasses.includes(student.class)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    student.isActive = false;
    await student.save();

    res.json({ success: true, message: 'Student deactivated successfully' });

  } catch (error) {
    console.error('Delete student error:', error);
    res.status(500).json({ success: false, message: 'Failed to deactivate student' });
  }
});

// ==================== ATTENDANCE ====================

// @route   POST /api/teacher/attendance/start-session
// @desc    Start an attendance session
// @access  Teacher only
router.post('/attendance/start-session', async (req, res) => {
  try {
    const { class: className, section, subject, period, sessionType = 'regular' } = req.body;

    if (!req.user.assignedClasses?.includes(className)) {
      return res.status(403).json({ success: false, message: 'Not assigned to this class' });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check for existing session
    const existingSession = await Attendance.findOne({
      teacher: req.user._id,
      class: className,
      subject,
      date: today,
      status: 'in_progress'
    });

    if (existingSession) {
      return res.json({
        success: true,
        message: 'Existing session found',
        data: { attendance: existingSession }
      });
    }

    // Get all students in the class
    const students = await User.find({
      role: 'student',
      class: className,
      section: section || { $exists: true },
      isActive: true
    }).select('_id');

    // Create attendance with all students marked as absent initially
    const attendance = new Attendance({
      date: today,
      class: className,
      section,
      subject,
      teacher: req.user._id,
      sessionType,
      period,
      startTime: new Date().toTimeString().slice(0, 5),
      records: students.map(s => ({
        student: s._id,
        status: 'absent',
        markedAt: null,
        markedBy: 'system'
      })),
      status: 'in_progress'
    });

    await attendance.save();

    // Emit event for students
    const io = req.app.get('io');
    if (io) {
      io.emitToClass(className, 'attendance:session:active', {
        attendanceId: attendance._id,
        teacher: req.user.name,
        subject,
        startedAt: new Date()
      });
    }

    res.status(201).json({
      success: true,
      message: 'Attendance session started',
      data: { attendance }
    });

  } catch (error) {
    console.error('Start session error:', error);
    res.status(500).json({ success: false, message: 'Failed to start session' });
  }
});

// @route   POST /api/teacher/attendance/mark
// @desc    Mark attendance for students (manual or face recognition)
// @access  Teacher only
router.post('/attendance/mark', async (req, res) => {
  try {
    const { attendanceId, studentId, status, markedBy = 'manual', confidence, remarks } = req.body;

    const attendance = await Attendance.findOne({
      _id: attendanceId,
      teacher: req.user._id
    });

    if (!attendance) {
      return res.status(404).json({ success: false, message: 'Attendance session not found' });
    }

    // Find and update the student's record
    const recordIndex = attendance.records.findIndex(
      r => r.student.toString() === studentId
    );

    if (recordIndex === -1) {
      return res.status(404).json({ success: false, message: 'Student not in this session' });
    }

    attendance.records[recordIndex].status = status;
    attendance.records[recordIndex].markedAt = new Date();
    attendance.records[recordIndex].markedBy = markedBy;
    attendance.records[recordIndex].confidence = confidence;
    attendance.records[recordIndex].remarks = remarks;

    if (markedBy === 'face_recognition') {
      attendance.usedFaceRecognition = true;
    }

    await attendance.save();

    // Emit event
    const io = req.app.get('io');
    if (io) {
      io.emitToUser(studentId, 'attendance:marked', {
        subject: attendance.subject,
        status,
        date: attendance.date
      });
    }

    res.json({
      success: true,
      message: 'Attendance marked',
      data: { record: attendance.records[recordIndex] }
    });

  } catch (error) {
    console.error('Mark attendance error:', error);
    res.status(500).json({ success: false, message: 'Failed to mark attendance' });
  }
});

// @route   POST /api/teacher/attendance/recognize
// @desc    Process face recognition frame
// @access  Teacher only
router.post('/attendance/recognize', async (req, res) => {
  try {
    const { attendanceId, frame } = req.body;

    if (!frame) {
      return res.status(400).json({ success: false, message: 'Frame is required' });
    }

    const attendance = await Attendance.findOne({
      _id: attendanceId,
      teacher: req.user._id,
      status: 'in_progress'
    });

    if (!attendance) {
      return res.status(404).json({ success: false, message: 'Active session not found' });
    }

    // Call face recognition microservice
    try {
      const faceEngineUrl = process.env.FACE_ENGINE_URL || 'http://localhost:8000';
      const response = await axios.post(`${faceEngineUrl}/recognize`, {
        frame,
        class_id: attendance.class
      }, {
        timeout: 5000
      });

      const { student_id, confidence, liveness_passed } = response.data;

      if (!liveness_passed) {
        return res.json({
          success: false,
          message: 'Liveness check failed. Please face the camera directly.'
        });
      }

      if (!student_id) {
        return res.json({
          success: false,
          message: 'Face not recognized. Please try again or use manual attendance.'
        });
      }

      // Find student by studentId
      const student = await User.findOne({ studentId: student_id, role: 'student' });
      if (!student) {
        return res.json({
          success: false,
          message: 'Student not found in database'
        });
      }

      // Mark attendance
      const recordIndex = attendance.records.findIndex(
        r => r.student.toString() === student._id.toString()
      );

      if (recordIndex === -1) {
        return res.json({
          success: false,
          message: 'Student not enrolled in this class session'
        });
      }

      // Check if already marked present
      if (attendance.records[recordIndex].status === 'present') {
        return res.json({
          success: true,
          message: 'Student already marked present',
          data: {
            student: {
              id: student._id,
              name: student.name,
              rollNumber: student.rollNumber
            },
            alreadyMarked: true
          }
        });
      }

      attendance.records[recordIndex].status = 'present';
      attendance.records[recordIndex].markedAt = new Date();
      attendance.records[recordIndex].markedBy = 'face_recognition';
      attendance.records[recordIndex].confidence = confidence;
      attendance.usedFaceRecognition = true;

      await attendance.save();

      // Emit event
      const io = req.app.get('io');
      if (io) {
        io.emitToUser(student._id.toString(), 'attendance:marked', {
          subject: attendance.subject,
          status: 'present',
          date: attendance.date,
          markedBy: 'face_recognition'
        });
      }

      res.json({
        success: true,
        message: `Attendance marked for ${student.name}`,
        data: {
          student: {
            id: student._id,
            name: student.name,
            rollNumber: student.rollNumber
          },
          confidence
        }
      });

    } catch (faceError) {
      console.error('Face engine error:', faceError.message);
      return res.json({
        success: false,
        message: 'Face recognition service unavailable. Please use manual attendance.'
      });
    }

  } catch (error) {
    console.error('Recognize error:', error);
    res.status(500).json({ success: false, message: 'Recognition failed' });
  }
});

// @route   POST /api/teacher/attendance/end-session
// @desc    End attendance session
// @access  Teacher only
router.post('/attendance/end-session', async (req, res) => {
  try {
    const { attendanceId } = req.body;

    const attendance = await Attendance.findOneAndUpdate(
      { _id: attendanceId, teacher: req.user._id, status: 'in_progress' },
      {
        $set: {
          status: 'completed',
          endTime: new Date().toTimeString().slice(0, 5)
        }
      },
      { new: true }
    );

    if (!attendance) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    // Emit event
    const io = req.app.get('io');
    if (io) {
      io.emitToClass(attendance.class, 'attendance:session:ended', {
        attendanceId: attendance._id,
        subject: attendance.subject
      });
    }

    res.json({
      success: true,
      message: 'Session ended',
      data: {
        attendance: {
          _id: attendance._id,
          presentCount: attendance.presentCount,
          absentCount: attendance.absentCount,
          totalStudents: attendance.totalStudents
        }
      }
    });

  } catch (error) {
    console.error('End session error:', error);
    res.status(500).json({ success: false, message: 'Failed to end session' });
  }
});

// @route   GET /api/teacher/attendance
// @desc    Get attendance history
// @access  Teacher only
router.get('/attendance', async (req, res) => {
  try {
    const { class: className, subject, startDate, endDate, page = 1, limit = 20 } = req.query;
    
    const query = { teacher: req.user._id };
    
    if (className) query.class = className;
    if (subject) query.subject = subject;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const [attendance, total] = await Promise.all([
      Attendance.find(query)
        .populate('records.student', 'name rollNumber studentId')
        .sort({ date: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit)),
      Attendance.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        attendance,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get attendance error:', error);
    res.status(500).json({ success: false, message: 'Failed to get attendance' });
  }
});

// @route   GET /api/teacher/attendance/heatmap
// @desc    Get attendance heatmap data
// @access  Teacher only
router.get('/attendance/heatmap', async (req, res) => {
  try {
    const { class: className, subject, month, year } = req.query;
    
    const startDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth()) - 1, 1);
    const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);

    const query = {
      teacher: req.user._id,
      date: { $gte: startDate, $lte: endDate }
    };
    if (className) query.class = className;
    if (subject) query.subject = subject;

    const attendance = await Attendance.find(query)
      .select('date presentCount absentCount totalStudents');

    // Group by date
    const heatmapData = {};
    attendance.forEach(a => {
      const dateKey = a.date.toISOString().split('T')[0];
      if (!heatmapData[dateKey]) {
        heatmapData[dateKey] = { present: 0, absent: 0, total: 0 };
      }
      heatmapData[dateKey].present += a.presentCount;
      heatmapData[dateKey].absent += a.absentCount;
      heatmapData[dateKey].total += a.totalStudents;
    });

    res.json({
      success: true,
      data: { heatmap: heatmapData, startDate, endDate }
    });

  } catch (error) {
    console.error('Heatmap error:', error);
    res.status(500).json({ success: false, message: 'Failed to get heatmap data' });
  }
});

// ==================== TASKS ====================

// @route   POST /api/teacher/tasks
// @desc    Create a new task
// @access  Teacher only
router.post('/tasks', createTaskValidation, handleValidation, async (req, res) => {
  try {
    const {
      title, description, subject, dueDate, assignmentType, assignedTo,
      assignedClass, assignedSection, taskType, maxMarks, priority,
      instructions, allowLateSubmission, latePenaltyPercent, allowResubmission,
      maxResubmissions
    } = req.body;

    // Backward-compatible payload normalization for old frontend shape
    const normalizedAssignmentType = assignmentType || 'class';
    const normalizedAssignedClass = assignedClass || req.body.class || '';
    const normalizedSubject = subject || 'General';

    if (!normalizedAssignedClass && normalizedAssignmentType === 'class') {
      return res.status(400).json({ success: false, message: 'Class is required' });
    }

    // Validate class assignment
    if (normalizedAssignmentType === 'class' && !req.user.assignedClasses?.includes(normalizedAssignedClass)) {
      return res.status(403).json({ success: false, message: 'Not assigned to this class' });
    }

    const task = new Task({
      title,
      description,
      teacher: req.user._id,
      subject: normalizedSubject,
      assignmentType: normalizedAssignmentType,
      assignedTo: normalizedAssignmentType === 'individual' ? assignedTo : [],
      assignedClass: normalizedAssignedClass,
      assignedSection,
      taskType: taskType || 'assignment',
      maxMarks: maxMarks || 100,
      priority: priority || 'medium',
      dueDate,
      instructions,
      allowLateSubmission,
      latePenaltyPercent,
      allowResubmission,
      maxResubmissions,
      status: 'published'
    });

    await task.save();

    // Create submissions for assigned students
    let students = [];
    if (normalizedAssignmentType === 'individual') {
      students = assignedTo;
    } else {
      const query = { role: 'student', class: normalizedAssignedClass, isActive: true };
      if (assignedSection) query.section = assignedSection;
      const classStudents = await User.find(query).select('_id');
      students = classStudents.map(s => s._id);
    }

    // Create pending submissions
    const submissions = students.map(studentId => ({
      task: task._id,
      student: studentId,
      status: 'pending'
    }));

    await TaskSubmission.insertMany(submissions);
    task.totalAssigned = students.length;
    await task.save();

    // Send notifications
    const io = req.app.get('io');
    await Notification.createAndEmit(io, {
      title: `New Task: ${title}`,
      message: `${req.user.name} assigned a new ${taskType || 'task'} in ${subject}. Due: ${new Date(dueDate).toLocaleDateString()}`,
      type: 'task_assigned',
      sender: req.user._id,
      senderRole: 'teacher',
      recipientType: normalizedAssignmentType === 'individual' ? 'individual' : 'class',
      recipientUsers: normalizedAssignmentType === 'individual' ? assignedTo : [],
      recipientClass: normalizedAssignedClass,
      relatedType: 'task',
      relatedId: task._id
    });

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: { task }
    });

  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ success: false, message: 'Failed to create task' });
  }
});

// @route   GET /api/teacher/tasks
// @desc    Get teacher's tasks
// @access  Teacher only
router.get('/tasks', async (req, res) => {
  try {
    const { status, class: className, page = 1, limit = 20 } = req.query;
    
    const query = { teacher: req.user._id };
    if (status) query.status = status;
    if (className) query.assignedClass = className;

    const [tasks, total] = await Promise.all([
      Task.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit)),
      Task.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        tasks,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ success: false, message: 'Failed to get tasks' });
  }
});

// @route   GET /api/teacher/tasks/:id/submissions
// @desc    Get submissions for a task
// @access  Teacher only
router.get('/tasks/:id/submissions', mongoIdParam, handleValidation, async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, teacher: req.user._id });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const { status } = req.query;
    const query = { task: task._id };
    if (status) query.status = status;

    const submissions = await TaskSubmission.find(query)
      .populate('student', 'name email studentId rollNumber class')
      .sort({ submittedAt: -1 });

    res.json({
      success: true,
      data: { submissions, task }
    });

  } catch (error) {
    console.error('Get submissions error:', error);
    res.status(500).json({ success: false, message: 'Failed to get submissions' });
  }
});

// @route   PUT /api/teacher/submissions/:id/grade
// @desc    Grade a submission
// @access  Teacher only
router.put('/submissions/:id/grade', mongoIdParam, handleValidation, async (req, res) => {
  try {
    const { grade, feedback } = req.body;

    const submission = await TaskSubmission.findById(req.params.id).populate('task');
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found' });
    }

    // Verify teacher owns the task
    if (submission.task.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    submission.grade = grade;
    submission.feedback = feedback;
    submission.gradedAt = new Date();
    submission.gradedBy = req.user._id;
    submission.status = 'graded';

    await submission.save();

    // Update task graded count
    await Task.findByIdAndUpdate(submission.task._id, {
      $inc: { totalGraded: 1 }
    });

    // Notify student
    const io = req.app.get('io');
    await Notification.createAndEmit(io, {
      title: 'Task Graded',
      message: `Your submission for "${submission.task.title}" has been graded. Score: ${grade}/${submission.task.maxMarks}`,
      type: 'task_graded',
      sender: req.user._id,
      senderRole: 'teacher',
      recipientType: 'individual',
      recipientUsers: [submission.student],
      relatedType: 'submission',
      relatedId: submission._id
    });

    res.json({
      success: true,
      message: 'Submission graded',
      data: { submission }
    });

  } catch (error) {
    console.error('Grade submission error:', error);
    res.status(500).json({ success: false, message: 'Failed to grade submission' });
  }
});

// ==================== TASK UPDATE / DELETE ====================

// @route   PUT /api/teacher/tasks/:id
// @desc    Update a task (title, description, dueDate, maxMarks, etc.)
// @access  Teacher only — must own the task
router.put('/tasks/:id', mongoIdParam, handleValidation, async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, teacher: req.user._id });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const {
      title, description, subject, dueDate, maxMarks, priority,
      instructions, allowLateSubmission, latePenaltyPercent,
      allowResubmission, maxResubmissions,
      assignedClass, assignedSection,
    } = req.body;

    // Normalize backward-compatible class field
    const normalizedClass = assignedClass || req.body.class || task.assignedClass;

    if (title !== undefined)                task.title = title;
    if (description !== undefined)          task.description = description;
    if (subject !== undefined)              task.subject = subject;
    if (dueDate !== undefined)              task.dueDate = dueDate;
    if (maxMarks !== undefined)             task.maxMarks = maxMarks;
    if (priority !== undefined)             task.priority = priority;
    if (instructions !== undefined)         task.instructions = instructions;
    if (allowLateSubmission !== undefined)  task.allowLateSubmission = allowLateSubmission;
    if (latePenaltyPercent !== undefined)   task.latePenaltyPercent = latePenaltyPercent;
    if (allowResubmission !== undefined)    task.allowResubmission = allowResubmission;
    if (maxResubmissions !== undefined)     task.maxResubmissions = maxResubmissions;
    if (normalizedClass)                    task.assignedClass = normalizedClass;
    if (assignedSection !== undefined)      task.assignedSection = assignedSection;

    await task.save();

    res.json({
      success: true,
      message: 'Task updated successfully',
      data: { task }
    });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ success: false, message: 'Failed to update task' });
  }
});

// @route   DELETE /api/teacher/tasks/:id
// @desc    Delete a task and all its submissions
// @access  Teacher only — must own the task
router.delete('/tasks/:id', mongoIdParam, handleValidation, async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, teacher: req.user._id });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    // Remove all associated submissions
    await TaskSubmission.deleteMany({ task: task._id });

    await task.deleteOne();

    res.json({
      success: true,
      message: 'Task deleted successfully'
    });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete task' });
  }
});

// ==================== FACE REGISTRATION ====================

// @route   POST /api/teacher/students/:id/register-face
// @desc    Register student's face
// @access  Teacher only
router.post('/students/:id/register-face', mongoIdParam, handleValidation, async (req, res) => {
  try {
    const { photo } = req.body;

    if (!photo) {
      return res.status(400).json({ success: false, message: 'Photo is required' });
    }

    const student = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // Verify teacher has access
    if (!req.user.assignedClasses?.includes(student.class)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    // Store face photo and mark student as registered
    student.faceRegistered = true;
    if (photo) student.avatar = photo; // store snapshot as avatar
    await student.save();

    res.json({
      success: true,
      message: 'Face registered successfully',
      data: { faceRegistered: true }
    });

  } catch (error) {
    console.error('Register face error:', error);
    res.status(500).json({ success: false, message: 'Failed to register face' });
  }
});

module.exports = router;
