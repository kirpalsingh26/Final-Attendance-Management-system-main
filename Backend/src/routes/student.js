const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Task = require('../models/Task');
const TaskSubmission = require('../models/TaskSubmission');
const AcademicRecord = require('../models/AcademicRecord');
const Notification = require('../models/Notification');
const { verifyToken, authorizeRole } = require('../middleware/auth');
const { mongoIdParam } = require('../middleware/validators');
const handleValidation = require('../middleware/handleValidation');

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/submissions/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `${req.user._id}-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /pdf|doc|docx|txt|png|jpg|jpeg|zip|rar/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Invalid file type'));
  }
});

// All student routes require authentication and student role
router.use(verifyToken);
router.use(authorizeRole('student'));

// ==================== DASHBOARD ====================

// @route   GET /api/student/dashboard
// @desc    Get student dashboard data
// @access  Student only
router.get('/dashboard', async (req, res) => {
  try {
    const studentId = req.user._id;
    
    // Get attendance summary (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const attendanceRecords = await Attendance.find({
      'records.student': studentId,
      date: { $gte: thirtyDaysAgo }
    }).select('records date subject');

    let present = 0, absent = 0, late = 0;
    attendanceRecords.forEach(att => {
      const record = att.records.find(r => r.student.toString() === studentId.toString());
      if (record) {
        if (record.status === 'present') present++;
        else if (record.status === 'absent') absent++;
        else if (record.status === 'late') late++;
      }
    });

    const total = present + absent + late;
    const attendancePercentage = total > 0 ? Math.round(((present + late) / total) * 100) : 100;

    // Upcoming task deadlines
    const upcomingTasks = await Task.find({
      $or: [
        { assignedTo: studentId },
        { assignedClass: req.user.class, assignmentType: 'class' }
      ],
      dueDate: { $gte: new Date() },
      status: 'published'
    })
      .sort({ dueDate: 1 })
      .limit(5)
      .select('title subject dueDate taskType');

    // Pending submissions
    const pendingSubmissions = await TaskSubmission.countDocuments({
      student: studentId,
      status: 'pending'
    });

    // Recent notifications
    const recentNotifications = await Notification.find({
      $or: [
        { recipientType: 'all' },
        { recipientType: 'role', recipientRole: 'student' },
        { recipientType: 'class', recipientClass: req.user.class },
        { recipientType: 'individual', recipientUsers: studentId }
      ]
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title message type createdAt');

    // Check for low attendance warning
    const lowAttendanceWarning = attendancePercentage < 75;

    res.json({
      success: true,
      data: {
        student: {
          name: req.user.name,
          class: req.user.class,
          section: req.user.section,
          rollNumber: req.user.rollNumber,
          studentId: req.user.studentId
        },
        attendance: {
          present,
          absent,
          late,
          total,
          percentage: attendancePercentage,
          lowAttendanceWarning
        },
        upcomingTasks,
        pendingSubmissions,
        recentNotifications
      }
    });

  } catch (error) {
    console.error('Student dashboard error:', error);
    res.status(500).json({ success: false, message: 'Failed to load dashboard' });
  }
});

// ==================== ATTENDANCE ====================

// @route   GET /api/student/attendance
// @desc    Get student's attendance records
// @access  Student only
router.get('/attendance', async (req, res) => {
  try {
    const { subject, startDate, endDate, page = 1, limit = 50 } = req.query;
    const studentId = req.user._id;

    const match = { 'records.student': studentId };
    
    if (subject) match.subject = subject;
    if (startDate || endDate) {
      match.date = {};
      if (startDate) match.date.$gte = new Date(startDate);
      if (endDate) match.date.$lte = new Date(endDate);
    }

    const [records, total] = await Promise.all([
      Attendance.find(match)
        .select('date subject class teacher records')
        .populate('teacher', 'name')
        .sort({ date: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit)),
      Attendance.countDocuments(match)
    ]);

    // Extract only this student's record from each attendance
    const formattedRecords = records.map(att => {
      const studentRecord = att.records.find(r => r.student.toString() === studentId.toString());
      return {
        _id: att._id,
        date: att.date,
        subject: att.subject,
        teacher: att.teacher,
        status: studentRecord?.status || 'absent',
        markedAt: studentRecord?.markedAt,
        markedBy: studentRecord?.markedBy
      };
    });

    res.json({
      success: true,
      data: {
        records: formattedRecords,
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

// @route   GET /api/student/attendance/summary
// @desc    Get attendance summary by subject
// @access  Student only
router.get('/attendance/summary', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const studentId = req.user._id;

    const match = { 'records.student': studentId };
    if (startDate || endDate) {
      match.date = {};
      if (startDate) match.date.$gte = new Date(startDate);
      if (endDate) match.date.$lte = new Date(endDate);
    }

    const summary = await Attendance.aggregate([
      { $match: match },
      { $unwind: '$records' },
      { $match: { 'records.student': req.user._id } },
      {
        $group: {
          _id: '$subject',
          total: { $sum: 1 },
          present: {
            $sum: { $cond: [{ $eq: ['$records.status', 'present'] }, 1, 0] }
          },
          absent: {
            $sum: { $cond: [{ $eq: ['$records.status', 'absent'] }, 1, 0] }
          },
          late: {
            $sum: { $cond: [{ $eq: ['$records.status', 'late'] }, 1, 0] }
          }
        }
      },
      {
        $project: {
          subject: '$_id',
          total: 1,
          present: 1,
          absent: 1,
          late: 1,
          percentage: {
            $multiply: [
              { $divide: [{ $add: ['$present', '$late'] }, '$total'] },
              100
            ]
          }
        }
      },
      { $sort: { subject: 1 } }
    ]);

    res.json({ success: true, data: { summary } });

  } catch (error) {
    console.error('Attendance summary error:', error);
    res.status(500).json({ success: false, message: 'Failed to get summary' });
  }
});

// @route   GET /api/student/attendance/calendar
// @desc    Get attendance calendar view
// @access  Student only
router.get('/attendance/calendar', async (req, res) => {
  try {
    const { month, year } = req.query;
    const studentId = req.user._id;

    const startDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth() + 1) - 1, 1);
    const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);

    const records = await Attendance.find({
      'records.student': studentId,
      date: { $gte: startDate, $lte: endDate }
    }).select('date subject records');

    // Build calendar data
    const calendarData = {};
    records.forEach(att => {
      const dateKey = att.date.toISOString().split('T')[0];
      const studentRecord = att.records.find(r => r.student.toString() === studentId.toString());
      
      if (!calendarData[dateKey]) {
        calendarData[dateKey] = [];
      }
      calendarData[dateKey].push({
        subject: att.subject,
        status: studentRecord?.status || 'absent'
      });
    });

    res.json({
      success: true,
      data: { calendar: calendarData, month: startDate.getMonth() + 1, year: startDate.getFullYear() }
    });

  } catch (error) {
    console.error('Calendar error:', error);
    res.status(500).json({ success: false, message: 'Failed to get calendar' });
  }
});

// ==================== ACADEMIC RECORDS ====================

// @route   GET /api/student/academic-records
// @desc    Get student's academic records
// @access  Student only
router.get('/academic-records', async (req, res) => {
  try {
    const records = await AcademicRecord.find({
      student: req.user._id
    })
      .populate('subjects.teacher', 'name')
      .sort({ academicYear: -1, semester: -1 });

    res.json({ success: true, data: { records } });

  } catch (error) {
    console.error('Get academic records error:', error);
    res.status(500).json({ success: false, message: 'Failed to get records' });
  }
});

// @route   GET /api/student/academic-records/:id
// @desc    Get specific academic record
// @access  Student only
router.get('/academic-records/:id', mongoIdParam, handleValidation, async (req, res) => {
  try {
    const record = await AcademicRecord.findOne({
      _id: req.params.id,
      student: req.user._id
    }).populate('subjects.teacher', 'name email');

    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }

    res.json({ success: true, data: { record } });

  } catch (error) {
    console.error('Get academic record error:', error);
    res.status(500).json({ success: false, message: 'Failed to get record' });
  }
});

// ==================== TASKS ====================

// @route   GET /api/student/tasks
// @desc    Get tasks assigned to student
// @access  Student only
router.get('/tasks', async (req, res) => {
  try {
    const { status, subject, page = 1, limit = 20 } = req.query;
    const studentId = req.user._id;

    // Find tasks assigned to student (individual or class-wide)
    const taskQuery = {
      status: 'published',
      $or: [
        { assignedTo: studentId },
        { assignedClass: req.user.class, assignmentType: 'class' }
      ]
    };
    if (subject) taskQuery.subject = subject;

    const tasks = await Task.find(taskQuery)
      .populate('teacher', 'name')
      .sort({ dueDate: 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    // Get submission status for each task
    const taskIds = tasks.map(t => t._id);
    const submissions = await TaskSubmission.find({
      task: { $in: taskIds },
      student: studentId
    }).select('task status grade submittedAt');

    const submissionMap = {};
    submissions.forEach(s => {
      submissionMap[s.task.toString()] = s;
    });

    // Filter by submission status if specified
    let formattedTasks = tasks.map(task => ({
      ...task.toObject(),
      submission: submissionMap[task._id.toString()] || { status: 'pending' }
    }));

    if (status) {
      formattedTasks = formattedTasks.filter(t => t.submission.status === status);
    }

    const total = await Task.countDocuments(taskQuery);

    res.json({
      success: true,
      data: {
        tasks: formattedTasks,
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

// @route   GET /api/student/tasks/:id
// @desc    Get task details
// @access  Student only
router.get('/tasks/:id', mongoIdParam, handleValidation, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('teacher', 'name email');

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    // Verify student is assigned
    const isAssigned = task.assignmentType === 'individual'
      ? task.assignedTo.includes(req.user._id)
      : task.assignedClass === req.user.class;

    if (!isAssigned) {
      return res.status(403).json({ success: false, message: 'Not assigned to this task' });
    }

    // Get submission
    const submission = await TaskSubmission.findOne({
      task: task._id,
      student: req.user._id
    });

    res.json({
      success: true,
      data: { task, submission }
    });

  } catch (error) {
    console.error('Get task error:', error);
    res.status(500).json({ success: false, message: 'Failed to get task' });
  }
});

// @route   POST /api/student/tasks/:id/submit
// @desc    Submit task
// @access  Student only
router.post('/tasks/:id/submit', mongoIdParam, upload.array('files', 5), async (req, res) => {
  try {
    const { submissionText } = req.body;
    const taskId = req.params.id;
    const studentId = req.user._id;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    // Check if task is still open
    if (task.status === 'closed') {
      return res.status(400).json({ success: false, message: 'Task submissions are closed' });
    }

    // Find or create submission
    let submission = await TaskSubmission.findOne({ task: taskId, student: studentId });
    
    if (!submission) {
      submission = new TaskSubmission({ task: taskId, student: studentId });
    }

    // Check if already submitted and resubmission is not allowed
    if (submission.status === 'graded' || submission.status === 'submitted') {
      if (!task.allowResubmission) {
        return res.status(400).json({ success: false, message: 'Resubmission not allowed' });
      }
      if (submission.resubmissionCount >= task.maxResubmissions) {
        return res.status(400).json({ success: false, message: 'Maximum resubmissions reached' });
      }
      
      // Save previous submission
      submission.previousSubmissions.push({
        submissionText: submission.submissionText,
        attachments: submission.attachments,
        submittedAt: submission.submittedAt,
        grade: submission.grade,
        feedback: submission.feedback
      });
      submission.resubmissionCount++;
      submission.status = 'resubmitted';
    }

    // Update submission
    submission.submissionText = submissionText;
    submission.submittedAt = new Date();

    // Check if late
    if (new Date() > task.dueDate) {
      if (!task.allowLateSubmission) {
        return res.status(400).json({ success: false, message: 'Late submissions not allowed' });
      }
      submission.isLate = true;
      submission.status = 'late';
    } else {
      submission.status = 'submitted';
    }

    // Handle file uploads
    if (req.files && req.files.length > 0) {
      submission.attachments = req.files.map(file => ({
        filename: file.filename,
        originalName: file.originalname,
        path: file.path,
        mimetype: file.mimetype,
        size: file.size
      }));
    }

    await submission.save();

    // Update task submission count
    await Task.findByIdAndUpdate(taskId, { $inc: { totalSubmitted: 1 } });

    // Notify teacher
    const io = req.app.get('io');
    await Notification.createAndEmit(io, {
      title: 'New Task Submission',
      message: `${req.user.name} submitted "${task.title}"`,
      type: 'task_submitted',
      sender: studentId,
      senderRole: 'student',
      recipientType: 'individual',
      recipientUsers: [task.teacher],
      relatedType: 'submission',
      relatedId: submission._id
    });

    res.json({
      success: true,
      message: 'Task submitted successfully',
      data: { submission }
    });

  } catch (error) {
    console.error('Submit task error:', error);
    res.status(500).json({ success: false, message: 'Failed to submit task' });
  }
});

// ==================== NOTIFICATIONS ====================

// @route   GET /api/student/notifications
// @desc    Get student's notifications
// @access  Student only
router.get('/notifications', async (req, res) => {
  try {
    const { page = 1, limit = 20, unreadOnly } = req.query;
    const studentId = req.user._id;

    const query = {
      $or: [
        { recipientType: 'all' },
        { recipientType: 'role', recipientRole: 'student' },
        { recipientType: 'class', recipientClass: req.user.class },
        { recipientType: 'individual', recipientUsers: studentId }
      ],
      isActive: true
    };

    if (unreadOnly === 'true') {
      query['readBy.user'] = { $ne: studentId };
    }

    const [notifications, total] = await Promise.all([
      Notification.find(query)
        .populate('sender', 'name role')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit)),
      Notification.countDocuments(query)
    ]);

    // Add isRead field
    const formattedNotifications = notifications.map(n => ({
      ...n.toObject(),
      isRead: n.isReadByUser(studentId)
    }));

    res.json({
      success: true,
      data: {
        notifications: formattedNotifications,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ success: false, message: 'Failed to get notifications' });
  }
});

// @route   PUT /api/student/notifications/:id/read
// @desc    Mark notification as read
// @access  Student only
router.put('/notifications/:id/read', mongoIdParam, handleValidation, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    await notification.markAsRead(req.user._id);

    res.json({ success: true, message: 'Marked as read' });

  } catch (error) {
    console.error('Mark read error:', error);
    res.status(500).json({ success: false, message: 'Failed to mark as read' });
  }
});

// @route   PUT /api/student/notifications/read-all
// @desc    Mark all notifications as read
// @access  Student only
router.put('/notifications/read-all', async (req, res) => {
  try {
    const studentId = req.user._id;

    const notifications = await Notification.find({
      $or: [
        { recipientType: 'all' },
        { recipientType: 'role', recipientRole: 'student' },
        { recipientType: 'class', recipientClass: req.user.class },
        { recipientType: 'individual', recipientUsers: studentId }
      ],
      'readBy.user': { $ne: studentId }
    });

    await Promise.all(notifications.map(n => n.markAsRead(studentId)));

    res.json({ success: true, message: 'All notifications marked as read' });

  } catch (error) {
    console.error('Mark all read error:', error);
    res.status(500).json({ success: false, message: 'Failed to mark as read' });
  }
});

// @route   GET /api/student/notifications/unread-count
// @desc    Get unread notification count
// @access  Student only
router.get('/notifications/unread-count', async (req, res) => {
  try {
    const studentId = req.user._id;

    const count = await Notification.countDocuments({
      $or: [
        { recipientType: 'all' },
        { recipientType: 'role', recipientRole: 'student' },
        { recipientType: 'class', recipientClass: req.user.class },
        { recipientType: 'individual', recipientUsers: studentId }
      ],
      'readBy.user': { $ne: studentId },
      isActive: true
    });

    res.json({ success: true, data: { count } });

  } catch (error) {
    console.error('Unread count error:', error);
    res.status(500).json({ success: false, message: 'Failed to get count' });
  }
});

module.exports = router;
