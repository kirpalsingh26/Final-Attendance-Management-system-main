const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);

// @route   GET /api/notifications
// @desc    Get notifications for current user based on role
// @access  Private
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, unreadOnly } = req.query;
    const userId = req.user._id;
    const userRole = req.user.role;
    const userClass = req.user.class;

    const query = {
      $or: [
        { recipientType: 'all' },
        { recipientType: 'role', recipientRole: userRole },
        { recipientType: 'individual', recipientUsers: userId }
      ],
      isActive: true
    };

    // Add class-based notifications for students/teachers
    if (userClass) {
      query.$or.push({ recipientType: 'class', recipientClass: userClass });
    }

    if (unreadOnly === 'true') {
      query['readBy.user'] = { $ne: userId };
    }

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(query)
        .populate('sender', 'name role avatar')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit)),
      Notification.countDocuments(query),
      Notification.countDocuments({ ...query, 'readBy.user': { $ne: userId } })
    ]);

    const formattedNotifications = notifications.map(n => ({
      ...n.toObject(),
      isRead: n.isReadByUser(userId)
    }));

    res.json({
      success: true,
      data: {
        notifications: formattedNotifications,
        unreadCount,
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

// @route   PUT /api/notifications/:id/read
// @desc    Mark notification as read
// @access  Private
router.put('/:id/read', async (req, res) => {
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

// @route   PUT /api/notifications/read-all
// @desc    Mark all notifications as read
// @access  Private
router.put('/read-all', async (req, res) => {
  try {
    const userId = req.user._id;
    const userRole = req.user.role;
    const userClass = req.user.class;

    const query = {
      $or: [
        { recipientType: 'all' },
        { recipientType: 'role', recipientRole: userRole },
        { recipientType: 'individual', recipientUsers: userId }
      ],
      'readBy.user': { $ne: userId }
    };

    if (userClass) {
      query.$or.push({ recipientType: 'class', recipientClass: userClass });
    }

    const notifications = await Notification.find(query);
    await Promise.all(notifications.map(n => n.markAsRead(userId)));

    res.json({ 
      success: true, 
      message: `${notifications.length} notifications marked as read` 
    });

  } catch (error) {
    console.error('Mark all read error:', error);
    res.status(500).json({ success: false, message: 'Failed to mark as read' });
  }
});

// @route   GET /api/notifications/unread-count
// @desc    Get unread notification count
// @access  Private
router.get('/unread-count', async (req, res) => {
  try {
    const userId = req.user._id;
    const userRole = req.user.role;
    const userClass = req.user.class;

    const query = {
      $or: [
        { recipientType: 'all' },
        { recipientType: 'role', recipientRole: userRole },
        { recipientType: 'individual', recipientUsers: userId }
      ],
      'readBy.user': { $ne: userId },
      isActive: true
    };

    if (userClass) {
      query.$or.push({ recipientType: 'class', recipientClass: userClass });
    }

    const count = await Notification.countDocuments(query);

    res.json({ success: true, data: { count } });

  } catch (error) {
    console.error('Unread count error:', error);
    res.status(500).json({ success: false, message: 'Failed to get count' });
  }
});

module.exports = router;
