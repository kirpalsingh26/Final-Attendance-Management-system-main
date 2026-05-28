import { useState, useEffect } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { useNotificationStore } from '../stores/notificationStore'
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  ClipboardCheck,
  FileBarChart,
  Bell,
  LogOut,
  Menu,
  X,
  Settings,
  ChevronDown
} from 'lucide-react'

const sidebarLinks = [
  { path: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { path: '/admin/teachers', icon: Users, label: 'Teachers' },
  { path: '/admin/students', icon: GraduationCap, label: 'Students' },
  { path: '/admin/teacher-attendance', icon: ClipboardCheck, label: 'Teacher Attendance' },
  { path: '/admin/reports', icon: FileBarChart, label: 'Reports' },
  { path: '/admin/notifications', icon: Bell, label: 'Announcements' }
]

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const { user, logout } = useAuthStore()
  const { unreadCount, initSocket, fetchUnreadCount, disconnectSocket } = useNotificationStore()
  const navigate = useNavigate()

  useEffect(() => {
    const { accessToken } = useAuthStore.getState()
    if (accessToken) {
      initSocket(accessToken)
      fetchUnreadCount()
    }

    return () => {
      disconnectSocket()
    }
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-paper">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-64 bg-paper border-r border-ink/20 transform transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-between h-16 px-4 border-b border-ink/20">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary-500 rounded-lg border-2 border-ink flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-ink" />
              </div>
              <span className="font-display text-sm text-ink">Admin</span>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-ink/70 hover:text-ink"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {sidebarLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.end}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
                }
                onClick={() => setSidebarOpen(false)}
              >
                <link.icon className="w-5 h-5" />
                <span>{link.label}</span>
              </NavLink>
            ))}
          </nav>

          {/* User section */}
          <div className="p-4 border-t border-ink/20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-secondary-200 rounded-full border-2 border-ink flex items-center justify-center">
                <span className="text-ink font-semibold">
                  {user?.name?.charAt(0) || 'A'}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-ink truncate">
                  {user?.name || 'Admin'}
                </p>
                <p className="text-xs text-ink/60 truncate">{user?.email}</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Header */}
        <header className="sticky top-0 z-30 h-16 bg-paper border-b border-ink/20">
          <div className="flex items-center justify-between h-full px-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-ink/70 hover:text-ink"
            >
              <Menu className="w-6 h-6" />
            </button>

            <div className="flex-1" />

            <div className="flex items-center gap-3">
              {/* Notifications */}
              <button className="relative p-2 text-ink/70 hover:text-ink rounded-lg hover:bg-primary-100 border-2 border-transparent hover:border-ink">
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-accent-500 text-white text-xs rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Profile dropdown */}
              <div className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 p-2 text-ink hover:bg-primary-100 rounded-lg border-2 border-transparent hover:border-ink"
                >
                  <div className="w-8 h-8 bg-secondary-200 rounded-full border-2 border-ink flex items-center justify-center">
                    <span className="text-ink font-semibold text-sm">
                      {user?.name?.charAt(0) || 'A'}
                    </span>
                  </div>
                  <ChevronDown className="w-4 h-4" />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-paper rounded-lg shadow-[4px_4px_0_0_rgba(31,41,55,0.9)] border-2 border-ink py-1 animate-fade-in">
                    <button className="flex items-center gap-2 w-full px-4 py-2 text-sm text-ink hover:bg-primary-100">
                      <Settings className="w-4 h-4" />
                      Settings
                    </button>
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-700 hover:bg-red-100"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
