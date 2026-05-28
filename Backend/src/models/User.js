const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: 100
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6
  },
  role: {
    type: String,
    enum: ['admin', 'teacher', 'student'],
    required: true,
    default: 'student'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Profile photo
  avatar: {
    type: String,
    default: null
  },

  // Common fields
  phone: {
    type: String,
    trim: true
  },
  address: {
    type: String,
    trim: true
  },
  dateOfBirth: {
    type: Date
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other']
  },

  // Teacher-specific fields
  teacherId: {
    type: String,
    unique: true,
    sparse: true
  },
  department: {
    type: String,
    trim: true
  },
  subjects: [{
    type: String,
    trim: true
  }],
  assignedClasses: [{
    type: String,
    trim: true
  }],
  qualification: {
    type: String,
    trim: true
  },
  joiningDate: {
    type: Date
  },

  // Student-specific fields
  studentId: {
    type: String,
    unique: true,
    sparse: true
  },
  rollNumber: {
    type: String,
    trim: true
  },
  class: {
    type: String,
    trim: true
  },
  section: {
    type: String,
    trim: true
  },
  parentName: {
    type: String,
    trim: true
  },
  parentPhone: {
    type: String,
    trim: true
  },
  parentEmail: {
    type: String,
    trim: true
  },
  admissionDate: {
    type: Date
  },
  
  // Face recognition data
  faceRegistered: {
    type: Boolean,
    default: false
  },
  faceEmbeddingId: {
    type: String,
    default: null
  },
  facePhotoUrl: {
    type: String,
    default: null
  },

  // Refresh token for JWT
  refreshToken: {
    type: String,
    select: false
  },

  // Password reset
  passwordResetToken: String,
  passwordResetExpires: Date,

  // Last login
  lastLogin: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes (email, teacherId, studentId already indexed via unique:true on the field)
userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ class: 1, section: 1 });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Generate unique IDs before saving
userSchema.pre('save', function(next) {
  if (this.isNew) {
    if (this.role === 'teacher' && !this.teacherId) {
      this.teacherId = 'TCH-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 6).toUpperCase();
    }
    if (this.role === 'student' && !this.studentId) {
      this.studentId = 'STU-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 6).toUpperCase();
    }
  }
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Get public profile (exclude sensitive fields)
userSchema.methods.toPublicJSON = function() {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshToken;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
