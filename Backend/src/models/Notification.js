const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Notification title is required'],
    trim: true,
    maxlength: 200
  },
  message: {
    type: String,
    required: [true, 'Notification message is required'],
    trim: true
  },
  type: {
    type: String,
    enum: [
      'info',
      'warning', 
      'success',
      'error',
      'task_assigned',
      'task_submitted',
      'task_graded',
      'attendance_marked',
      'announcement',
      'low_attendance',
      'system'
    ],
    default: 'info'
  },
  
  // Sender
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  senderRole: {
    type: String,
    enum: ['admin', 'teacher', 'student', 'system'],
    default: 'system'
  },

  // Recipients - can be specific users, roles, or classes
  recipientType: {
    type: String,
    enum: ['all', 'role', 'class', 'individual'],
    required: true
  },
  recipientRole: {
    type: String,
    enum: ['admin', 'teacher', 'student']
  },
  recipientClass: {
    type: String,
    trim: true
  },
  recipientUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],

  // Related entity (for linking to tasks, attendance, etc.)
  relatedType: {
    type: String,
    enum: ['task', 'attendance', 'submission', 'user', 'none'],
    default: 'none'
  },
  relatedId: {
    type: mongoose.Schema.Types.ObjectId
  },

  // Read status tracking (per user)
  readBy: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    readAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Priority and scheduling
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },
  scheduledFor: {
    type: Date
  },
  expiresAt: {
    type: Date
  },

  // Status
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes
notificationSchema.index({ recipientUsers: 1, createdAt: -1 });
notificationSchema.index({ recipientType: 1, recipientRole: 1, createdAt: -1 });
notificationSchema.index({ recipientClass: 1, createdAt: -1 });
notificationSchema.index({ 'readBy.user': 1 });

// Static method to create and emit notification
notificationSchema.statics.createAndEmit = async function(io, data) {
  const notification = await this.create(data);
  
  // Emit via Socket.IO based on recipient type
  if (io) {
    const emitData = {
      _id: notification._id,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      createdAt: notification.createdAt
    };

    switch (notification.recipientType) {
      case 'all':
        io.emit('notification:new', emitData);
        break;
      case 'role':
        io.to(`role:${notification.recipientRole}`).emit('notification:new', emitData);
        break;
      case 'class':
        io.to(`class:${notification.recipientClass}`).emit('notification:new', emitData);
        break;
      case 'individual':
        notification.recipientUsers.forEach(userId => {
          io.to(`user:${userId}`).emit('notification:new', emitData);
        });
        break;
    }
  }

  return notification;
};

// Instance method to check if read by user
notificationSchema.methods.isReadByUser = function(userId) {
  return this.readBy.some(r => r.user.toString() === userId.toString());
};

// Instance method to mark as read
notificationSchema.methods.markAsRead = async function(userId) {
  if (!this.isReadByUser(userId)) {
    this.readBy.push({ user: userId, readAt: new Date() });
    await this.save();
  }
  return this;
};

module.exports = mongoose.model('Notification', notificationSchema);
