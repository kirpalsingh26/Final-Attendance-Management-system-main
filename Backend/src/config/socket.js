// Socket.IO event handlers and room management
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const connectedUsers = new Map(); // Map of socketId -> { userId, role }

const setupSocketIO = (io) => {
  // Authentication middleware for socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select('-password');
      
      if (!user || !user.isActive) {
        return next(new Error('User not found or inactive'));
      }

      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 User connected: ${socket.user.email} (${socket.user.role})`);
    
    // Store connection info
    connectedUsers.set(socket.id, {
      userId: socket.user._id.toString(),
      role: socket.user.role,
      email: socket.user.email
    });

    // Join role-based room
    socket.join(`role:${socket.user.role}`);
    
    // Join user-specific room
    socket.join(`user:${socket.user._id}`);

    // If teacher, join class room
    if (socket.user.role === 'teacher' && socket.user.assignedClass) {
      socket.join(`class:${socket.user.assignedClass}`);
    }

    // If student, join their class room
    if (socket.user.role === 'student' && socket.user.class) {
      socket.join(`class:${socket.user.class}`);
    }

    // Handle joining specific rooms
    socket.on('join:class', (classId) => {
      socket.join(`class:${classId}`);
      console.log(`${socket.user.email} joined class:${classId}`);
    });

    // Handle attendance session
    socket.on('attendance:session:start', (data) => {
      const { classId, subject } = data;
      io.to(`class:${classId}`).emit('attendance:session:active', {
        teacherId: socket.user._id,
        teacherName: socket.user.name,
        subject,
        startedAt: new Date()
      });
    });

    socket.on('attendance:session:end', (data) => {
      const { classId } = data;
      io.to(`class:${classId}`).emit('attendance:session:ended', {
        teacherId: socket.user._id,
        endedAt: new Date()
      });
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`🔌 User disconnected: ${socket.user.email}`);
      connectedUsers.delete(socket.id);
    });
  });

  // Utility functions for emitting events
  io.emitToUser = (userId, event, data) => {
    io.to(`user:${userId}`).emit(event, data);
  };

  io.emitToRole = (role, event, data) => {
    io.to(`role:${role}`).emit(event, data);
  };

  io.emitToClass = (classId, event, data) => {
    io.to(`class:${classId}`).emit(event, data);
  };

  io.emitToAll = (event, data) => {
    io.emit(event, data);
  };
};

module.exports = { setupSocketIO, connectedUsers };
