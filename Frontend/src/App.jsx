import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './stores/authStore'

// Layouts
import AuthLayout from './layouts/AuthLayout'
import AdminLayout from './admin/AdminLayout'
import TeacherLayout from './teacher/TeacherLayout'
import StudentLayout from './student/StudentLayout'

// Auth Pages
import Login from './auth/Login'

// Role Auth Pages
import AdminLogin from './admin/auth/Login'
import AdminRegister from './admin/auth/Register'
import TeacherLogin from './teacher/auth/Login'
import StudentLogin from './student/auth/Login'

// Admin Pages
import AdminDashboard from './admin/pages/Dashboard'
import AdminTeachers from './admin/pages/Teachers'
import AdminStudents from './admin/pages/Students'
import AdminTeacherAttendance from './admin/pages/TeacherAttendance'
import AdminReports from './admin/pages/Reports'

// Teacher Pages
import TeacherDashboard from './teacher/pages/Dashboard'
import TeacherStudents from './teacher/pages/Students'
import TeacherAttendance from './teacher/pages/Attendance'
import TeacherTasks from './teacher/pages/Tasks'
import TeacherStudentStats from './teacher/pages/StudentStats'

// Student Pages
import StudentDashboard from './student/pages/Dashboard'
import StudentAttendance from './student/pages/Attendance'
import StudentTasks from './student/pages/Tasks'
import StudentAcademics from './student/pages/Academics'
import StudentNotifications from './student/pages/Notifications'
import StudentProfile from './student/pages/Profile'
import StudentSettings from './student/pages/Settings'

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isAuthenticated } = useAuthStore()
  
  if (!isAuthenticated) {
    const fallbackRole = allowedRoles?.[0]
    return <Navigate to={fallbackRole ? `/${fallbackRole}/login` : '/login'} replace />
  }
  
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    // Redirect to appropriate dashboard based on role
    const roleRedirects = {
      admin: '/admin',
      teacher: '/teacher',
      student: '/student'
    }
    return <Navigate to={roleRedirects[user?.role] || '/login'} replace />
  }
  
  return children
}

// Role-based redirect after login
const RoleRedirect = () => {
  const { user, isAuthenticated } = useAuthStore()
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  
  const roleRedirects = {
    admin: '/admin',
    teacher: '/teacher',
    student: '/student'
  }
  
  return <Navigate to={roleRedirects[user?.role] || '/login'} replace />
}

function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/register" element={<AdminRegister />} />
        <Route path="/teacher/login" element={<TeacherLogin />} />
        <Route path="/student/login" element={<StudentLogin />} />
      </Route>
      
      {/* Root redirect */}
      <Route path="/" element={<RoleRedirect />} />
      
      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="teachers" element={<AdminTeachers />} />
        <Route path="students" element={<AdminStudents />} />
        <Route path="teacher-attendance" element={<AdminTeacherAttendance />} />
        <Route path="reports" element={<AdminReports />} />
      </Route>
      
      {/* Teacher Routes */}
      <Route
        path="/teacher"
        element={
          <ProtectedRoute allowedRoles={['teacher']}>
            <TeacherLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<TeacherDashboard />} />
        <Route path="students" element={<TeacherStudents />} />
        <Route path="students/:id" element={<TeacherStudentStats />} />
        <Route path="attendance" element={<TeacherAttendance />} />
        <Route path="tasks" element={<TeacherTasks />} />
      </Route>
      
      {/* Student Routes */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<StudentDashboard />} />
        <Route path="attendance" element={<StudentAttendance />} />
        <Route path="tasks" element={<StudentTasks />} />
        <Route path="academics" element={<StudentAcademics />} />
        <Route path="notifications" element={<StudentNotifications />} />
        <Route path="profile" element={<StudentProfile />} />
        <Route path="settings" element={<StudentSettings />} />
      </Route>
      
      {/* 404 */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
