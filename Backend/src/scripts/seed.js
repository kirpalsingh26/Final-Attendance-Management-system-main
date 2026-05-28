require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Task = require('../models/Task');
const Attendance = require('../models/Attendance');
const Notification = require('../models/Notification');
const AcademicRecord = require('../models/AcademicRecord');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/attendance';

const seedData = async () => {
  try {
    console.log('🌱 Starting database seed...\n');
    
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Clear existing data (optional - comment out if you want to keep existing data)
    console.log('🗑️  Clearing existing data...');
    await Promise.all([
      User.deleteMany({}),
      Task.deleteMany({}),
      Attendance.deleteMany({}),
      Notification.deleteMany({}),
      AcademicRecord.deleteMany({})
    ]);
    console.log('✅ Existing data cleared\n');

    // ==================== CREATE ADMIN ====================
    console.log('👤 Creating admin account...');
    const admin = new User({
      name: 'System Admin',
      email: 'admin@gmail.com',
      password: 'admin26',
      role: 'admin',
      phone: '9876543210',
      isActive: true
    });
    await admin.save();
    console.log('✅ Admin created: admin@gmail.com / admin26\n');

    // ==================== CREATE TEACHERS ====================
    console.log('👨‍🏫 Creating teacher accounts...');
    const teachers = [
      {
        name: 'Dr. Rajesh Kumar',
        email: 'rajesh.kumar@teacher.com',
        password: 'teacher123',
        role: 'teacher',
        phone: '9876543211',
        department: 'Computer Science',
        subjects: ['Data Structures', 'Algorithms', 'Database Management'],
        assignedClasses: ['CS-A', 'CS-B'],
        qualification: 'Ph.D. Computer Science',
        joiningDate: new Date('2020-06-15')
      },
      {
        name: 'Prof. Priya Sharma',
        email: 'priya.sharma@teacher.com',
        password: 'teacher123',
        role: 'teacher',
        phone: '9876543212',
        department: 'Mathematics',
        subjects: ['Calculus', 'Linear Algebra', 'Discrete Mathematics'],
        assignedClasses: ['CS-A', 'IT-A'],
        qualification: 'M.Sc. Mathematics',
        joiningDate: new Date('2019-08-01')
      }
    ];

    const createdTeachers = [];
    for (const t of teachers) {
      const teacher = new User(t);
      await teacher.save();
      createdTeachers.push(teacher);
    }
    console.log(`✅ Created ${createdTeachers.length} teachers`);
    createdTeachers.forEach(t => {
      console.log(`   - ${t.name} (${t.teacherId}): ${t.email} / teacher123`);
    });
    console.log('');

    // ==================== CREATE STUDENTS ====================
    console.log('🎓 Creating student accounts...');
    const students = [
      {
        name: 'Aarav Patel',
        email: 'aarav.patel@student.com',
        password: 'student123',
        role: 'student',
        phone: '9876543221',
        rollNumber: 'CS001',
        class: 'CS-A',
        section: 'A',
        parentName: 'Vikram Patel',
        parentPhone: '9876543320',
        parentEmail: 'vikram.patel@email.com',
        admissionDate: new Date('2023-07-01'),
        faceRegistered: true,
        faceEmbeddingId: 'embed_aarav_placeholder'
      },
      {
        name: 'Ishita Reddy',
        email: 'ishita.reddy@student.com',
        password: 'student123',
        role: 'student',
        phone: '9876543222',
        rollNumber: 'CS002',
        class: 'CS-A',
        section: 'A',
        parentName: 'Suresh Reddy',
        parentPhone: '9876543321',
        parentEmail: 'suresh.reddy@email.com',
        admissionDate: new Date('2023-07-01'),
        faceRegistered: true,
        faceEmbeddingId: 'embed_ishita_placeholder'
      },
      {
        name: 'Arjun Mehta',
        email: 'arjun.mehta@student.com',
        password: 'student123',
        role: 'student',
        phone: '9876543223',
        rollNumber: 'CS003',
        class: 'CS-A',
        section: 'A',
        parentName: 'Rahul Mehta',
        parentPhone: '9876543322',
        parentEmail: 'rahul.mehta@email.com',
        admissionDate: new Date('2023-07-01'),
        faceRegistered: false
      },
      {
        name: 'Ananya Singh',
        email: 'ananya.singh@student.com',
        password: 'student123',
        role: 'student',
        phone: '9876543224',
        rollNumber: 'CS004',
        class: 'CS-B',
        section: 'B',
        parentName: 'Amit Singh',
        parentPhone: '9876543323',
        parentEmail: 'amit.singh@email.com',
        admissionDate: new Date('2023-07-01'),
        faceRegistered: true,
        faceEmbeddingId: 'embed_ananya_placeholder'
      },
      {
        name: 'Rohan Gupta',
        email: 'rohan.gupta@student.com',
        password: 'student123',
        role: 'student',
        phone: '9876543225',
        rollNumber: 'IT001',
        class: 'IT-A',
        section: 'A',
        parentName: 'Sanjay Gupta',
        parentPhone: '9876543324',
        parentEmail: 'sanjay.gupta@email.com',
        admissionDate: new Date('2023-07-01'),
        faceRegistered: true,
        faceEmbeddingId: 'embed_rohan_placeholder'
      }
    ];

    const createdStudents = [];
    for (const s of students) {
      const student = new User(s);
      await student.save();
      createdStudents.push(student);
    }
    console.log(`✅ Created ${createdStudents.length} students`);
    createdStudents.forEach(s => {
      console.log(`   - ${s.name} (${s.studentId}): ${s.email} / student123 [${s.class}]`);
    });
    console.log('');

    // ==================== CREATE SAMPLE ATTENDANCE ====================
    console.log('📋 Creating sample attendance records...');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const csAStudents = createdStudents.filter(s => s.class === 'CS-A');
    
    // Yesterday's attendance
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const attendance1 = new Attendance({
      date: yesterday,
      class: 'CS-A',
      section: 'A',
      subject: 'Data Structures',
      teacher: createdTeachers[0]._id,
      sessionType: 'regular',
      period: 1,
      startTime: '09:00',
      endTime: '10:00',
      records: csAStudents.map((s, i) => ({
        student: s._id,
        status: i < 2 ? 'present' : 'absent',
        markedAt: new Date(),
        markedBy: i < 2 ? 'face_recognition' : 'manual'
      })),
      status: 'completed',
      usedFaceRecognition: true
    });
    await attendance1.save();

    // Day before yesterday
    const dayBefore = new Date(today);
    dayBefore.setDate(dayBefore.getDate() - 2);

    const attendance2 = new Attendance({
      date: dayBefore,
      class: 'CS-A',
      section: 'A',
      subject: 'Algorithms',
      teacher: createdTeachers[0]._id,
      sessionType: 'regular',
      period: 2,
      startTime: '10:00',
      endTime: '11:00',
      records: csAStudents.map(s => ({
        student: s._id,
        status: 'present',
        markedAt: new Date(),
        markedBy: 'manual'
      })),
      status: 'completed'
    });
    await attendance2.save();

    console.log('✅ Created 2 sample attendance records\n');

    // ==================== CREATE SAMPLE TASKS ====================
    console.log('📝 Creating sample tasks...');
    const tasks = [
      {
        title: 'Implement Binary Search Tree',
        description: 'Implement a Binary Search Tree with insert, delete, and search operations. Include traversal methods (inorder, preorder, postorder).',
        teacher: createdTeachers[0]._id,
        subject: 'Data Structures',
        assignmentType: 'class',
        assignedClass: 'CS-A',
        taskType: 'assignment',
        maxMarks: 100,
        priority: 'high',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        instructions: 'Submit code with comments. Include test cases.',
        allowLateSubmission: true,
        latePenaltyPercent: 10,
        allowResubmission: true,
        maxResubmissions: 2,
        totalAssigned: csAStudents.length
      },
      {
        title: 'Solve Integration Problems',
        description: 'Complete problems 1-10 from Chapter 5 of the calculus textbook.',
        teacher: createdTeachers[1]._id,
        subject: 'Calculus',
        assignmentType: 'class',
        assignedClass: 'CS-A',
        taskType: 'homework',
        maxMarks: 50,
        priority: 'medium',
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
        allowLateSubmission: false,
        totalAssigned: csAStudents.length
      }
    ];

    const createdTasks = await Task.insertMany(tasks);
    console.log(`✅ Created ${createdTasks.length} sample tasks\n`);

    // ==================== CREATE SAMPLE NOTIFICATIONS ====================
    console.log('🔔 Creating sample notifications...');
    const notifications = [
      {
        title: 'Welcome to Smart Attendance System',
        message: 'Welcome to the new academic year! Please ensure your face is registered for automated attendance.',
        type: 'announcement',
        sender: admin._id,
        senderRole: 'admin',
        recipientType: 'all',
        priority: 'high'
      },
      {
        title: 'New Assignment Posted',
        message: 'A new Data Structures assignment has been posted. Due date: 7 days.',
        type: 'task_assigned',
        sender: createdTeachers[0]._id,
        senderRole: 'teacher',
        recipientType: 'class',
        recipientClass: 'CS-A',
        relatedType: 'task',
        relatedId: createdTasks[0]._id
      },
      {
        title: 'Low Attendance Warning',
        message: 'Your attendance in Algorithms is below 75%. Please improve your attendance.',
        type: 'low_attendance',
        sender: createdTeachers[0]._id,
        senderRole: 'teacher',
        recipientType: 'individual',
        recipientUsers: [createdStudents[2]._id], // Arjun
        priority: 'high'
      }
    ];

    await Notification.insertMany(notifications);
    console.log(`✅ Created ${notifications.length} sample notifications\n`);

    // ==================== CREATE SAMPLE ACADEMIC RECORDS ====================
    console.log('📊 Creating sample academic records...');
    const academicRecords = createdStudents.slice(0, 3).map(student => ({
      student: student._id,
      academicYear: '2024-2025',
      semester: 'Fall',
      class: student.class,
      section: student.section,
      subjects: [
        {
          name: 'Data Structures',
          teacher: createdTeachers[0]._id,
          internalMarks: Math.floor(Math.random() * 15) + 10,
          midtermMarks: Math.floor(Math.random() * 20) + 15,
          finalMarks: Math.floor(Math.random() * 40) + 30,
          maxMarks: 100,
          attendancePercentage: Math.floor(Math.random() * 20) + 75
        },
        {
          name: 'Calculus',
          teacher: createdTeachers[1]._id,
          internalMarks: Math.floor(Math.random() * 15) + 10,
          midtermMarks: Math.floor(Math.random() * 20) + 15,
          finalMarks: Math.floor(Math.random() * 40) + 30,
          maxMarks: 100,
          attendancePercentage: Math.floor(Math.random() * 20) + 75
        }
      ],
      status: 'in_progress'
    }));

    await AcademicRecord.insertMany(academicRecords);
    console.log(`✅ Created ${academicRecords.length} sample academic records\n`);

    // ==================== SUMMARY ====================
    console.log('═══════════════════════════════════════════════════════════════');
    console.log('                    🌱 SEED COMPLETED SUCCESSFULLY              ');
    console.log('═══════════════════════════════════════════════════════════════');
    console.log('\n📋 CREDENTIALS SUMMARY:\n');
    console.log('👑 ADMIN:');
    console.log('   Email: admin@gmail.com');
    console.log('   Password: admin26\n');
    console.log('👨‍🏫 TEACHERS:');
    createdTeachers.forEach(t => {
      console.log(`   ${t.name} (${t.teacherId})`);
      console.log(`   Email: ${t.email}`);
      console.log(`   Password: teacher123\n`);
    });
    console.log('🎓 STUDENTS:');
    createdStudents.forEach(s => {
      console.log(`   ${s.name} (${s.studentId}) - ${s.class}`);
      console.log(`   Email: ${s.email}`);
      console.log(`   Password: student123`);
      console.log(`   Face Registered: ${s.faceRegistered ? '✅' : '❌'}\n`);
    });
    console.log('═══════════════════════════════════════════════════════════════\n');

    await mongoose.disconnect();
    console.log('✅ Database connection closed');
    process.exit(0);

  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
};

seedData();
