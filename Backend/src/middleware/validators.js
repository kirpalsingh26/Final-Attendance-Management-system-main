const { body, param, query } = require('express-validator');

// Auth validation
const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

const registerValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('role')
    .optional()
    .isIn(['admin', 'teacher', 'student'])
    .withMessage('Invalid role')
];

// User validation
const createUserValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('role')
    .optional()
    .isIn(['teacher', 'student'])
    .withMessage('Invalid role'),
  body('phone')
    .optional({ checkFalsy: true })
    .isMobilePhone()
    .withMessage('Invalid phone number')
];

const updateUserValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email'),
  body('phone')
    .optional({ checkFalsy: true })
    .isMobilePhone()
    .withMessage('Invalid phone number')
];

// Task validation
const createTaskValidation = [
  body('title')
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage('Title must be between 3 and 200 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required'),
  body('subject')
    .optional({ checkFalsy: true })
    .trim(),
  body('dueDate')
    .isISO8601()
    .toDate()
    .withMessage('Valid due date is required'),
  body('assignmentType')
    .optional({ checkFalsy: true })
    .isIn(['individual', 'class'])
    .withMessage('Invalid assignment type'),
  body('assignedClass')
    .optional({ checkFalsy: true })
    .trim(),
  body('class')
    .optional({ checkFalsy: true })
    .trim(),
  body('maxMarks')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Max marks must be a positive number')
];

// Attendance validation
const markAttendanceValidation = [
  body('class')
    .trim()
    .notEmpty()
    .withMessage('Class is required'),
  body('subject')
    .trim()
    .notEmpty()
    .withMessage('Subject is required'),
  body('date')
    .isISO8601()
    .toDate()
    .withMessage('Valid date is required'),
  body('records')
    .isArray({ min: 1 })
    .withMessage('Attendance records are required'),
  body('records.*.student')
    .isMongoId()
    .withMessage('Invalid student ID'),
  body('records.*.status')
    .isIn(['present', 'absent', 'late', 'excused'])
    .withMessage('Invalid status')
];

// Notification validation
const createNotificationValidation = [
  body('title')
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage('Title must be between 3 and 200 characters'),
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Message is required'),
  body('recipientType')
    .isIn(['all', 'role', 'class', 'individual'])
    .withMessage('Invalid recipient type'),
  body('type')
    .optional()
    .isIn(['info', 'warning', 'success', 'error', 'announcement', 'system'])
    .withMessage('Invalid notification type')
];

// Common validations
const mongoIdParam = param('id')
  .isMongoId()
  .withMessage('Invalid ID');

const paginationQuery = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
];

module.exports = {
  loginValidation,
  registerValidation,
  createUserValidation,
  updateUserValidation,
  createTaskValidation,
  markAttendanceValidation,
  createNotificationValidation,
  mongoIdParam,
  paginationQuery
};
