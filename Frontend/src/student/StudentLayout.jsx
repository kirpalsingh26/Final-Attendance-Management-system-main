import { useState, useEffect } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { useNotificationStore } from '../stores/notificationStore'
import {
  LayoutDashboard,
  CalendarCheck,
  ClipboardList,
  GraduationCap,
  Bell,
  LogOut,
  Menu,
  X,
  Settings,
  BookOpen,
  User,
  ChevronRight
} from 'lucide-react'

const sidebarLinks = [
  { path: '/student', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { path: '/student/attendance', icon: CalendarCheck, label: 'Attendance' },
  { path: '/student/tasks', icon: ClipboardList, label: 'Tasks' },
  { path: '/student/academics', icon: BookOpen, label: 'Academic Records' },
  { path: '/student/notifications', icon: Bell, label: 'Notifications' },
  { path: '/student/profile', icon: User, label: 'Profile' },
  { path: '/student/settings', icon: Settings, label: 'Settings' }
]

const pageTitles = {
  '/student': 'Dashboard',
  '/student/attendance': 'Attendance',
  '/student/tasks': 'Tasks',
  '/student/academics': 'Academic Records',
  '/student/notifications': 'Notifications',
  '/student/profile': 'Profile',
  '/student/settings': 'Settings',
}

export default function StudentLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, logout } = useAuthStore()
  const { unreadCount, initSocket, fetchUnreadCount, disconnectSocket } = useNotificationStore()
  const navigate = useNavigate()
  const location = useLocation()

  const currentTitle = Object.entries(pageTitles)
    .reverse()
    .find(([path]) => location.pathname.startsWith(path))?.[1] || 'Student Portal'

  useEffect(() => {
    const { accessToken } = useAuthStore.getState()
    if (accessToken) {
      initSocket(accessToken)
      fetchUnreadCount()
    }
    return () => { disconnectSocket() }
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-paper">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-ink/40 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 z-50 h-full w-64 bg-paper border-r-2 border-ink/20
        flex flex-col transform transition-transform duration-200 lg:translate-x-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>

        {/* Brand */}
        <div className="flex items-center justify-between px-4 py-4 border-b-2 border-ink/15">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-primary-500 rounded-xl border-2 border-ink
              flex items-center justify-center shadow-[2px_2px_0_0_rgba(31,41,55,0.4)]">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-display text-[9px] text-ink leading-tight">CAMPUS</p>
              <p className="text-[10px] font-semibold text-ink/60 leading-tight tracking-wide uppercase">Student</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)}
            className="lg:hidden btn-ghost p-1.5 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {sidebarLinks.map((link) => (
            <NavLink key={link.path} to={link.path} end={link.end}
              className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
              onClick={() => setSidebarOpen(false)}>
              <link.icon className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1">{link.label}</span>
              {link.path === '/student/notifications' && unreadCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 bg-accent-500 text-white text-[10px]
                  font-bold rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
              <ChevronRight className="w-3 h-3 opacity-0 sidebar-link-active:opacity-100" />
            </NavLink>
          ))}
        </nav>

        {/* Divider */}
        <div className="retro-divider mx-3" />

        {/* User footer */}
        <div className="px-3 pb-4 space-y-1">
          <div className="flex items-center gap-3 px-3 py-3 rounded-xl bg-primary-100/60 border border-ink/15">
            <div className="w-9 h-9 bg-primary-200 rounded-full border-2 border-ink
              flex items-center justify-center flex-shrink-0">
              <span className="text-ink font-bold text-sm">{user?.name?.charAt(0) || 'S'}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-ink truncate">{user?.name || 'Student'}</p>
              <p className="text-[11px] text-ink/55 truncate">{user?.class} · {user?.rollNumber}</p>
            </div>
          </div>
          <button onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium
              text-red-700 hover:bg-red-100 border border-transparent hover:border-red-200
              transition-all duration-150">
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Top header */}
        <header className="sticky top-0 z-30 h-14 bg-paper/95 backdrop-blur-sm
          border-b-2 border-ink/15 shadow-[0_2px_0_0_rgba(31,41,55,0.06)]">
          <div className="flex items-center h-full px-4 gap-4">
            <button onClick={() => setSidebarOpen(true)}
              className="lg:hidden btn-ghost p-1.5 rounded-lg">
              <Menu className="w-5 h-5" />
            </button>

            {/* Page title */}
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <span className="text-[10px] font-display text-ink/40 hidden sm:block">STUDENT</span>
              <span className="text-ink/30 hidden sm:block">/</span>
              <span className="font-semibold text-ink text-sm truncate">{currentTitle}</span>
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-2">
              <button onClick={() => navigate('/student/notifications')}
                className="relative p-2 text-ink/60 hover:text-ink rounded-lg
                  hover:bg-primary-100 border border-transparent hover:border-ink/25 transition-all">
                <Bell className="w-[18px] h-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1
                    bg-accent-500 text-white text-[10px] font-bold rounded-full
                    flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <button onClick={() => navigate('/student/settings')}
                className="p-2 text-ink/60 hover:text-ink rounded-lg
                  hover:bg-primary-100 border border-transparent hover:border-ink/25 transition-all">
                <Settings className="w-[18px] h-[18px]" />
              </button>

              {/* User chip */}
              <div className="flex items-center gap-2 pl-2 border-l border-ink/20 ml-1">
                <div className="w-7 h-7 bg-primary-200 rounded-full border-2 border-ink
                  flex items-center justify-center">
                  <span className="text-ink font-bold text-xs">{user?.name?.charAt(0) || 'S'}</span>
                </div>
                <span className="hidden sm:block text-sm font-medium text-ink max-w-[120px] truncate">
                  {user?.name?.split(' ')[0]}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6 page-enter">
          <Outlet />
        </main>

        {/* Footer */}
        <footer className="px-6 py-3 border-t border-ink/10 text-center">
          <p className="text-[10px] font-display text-ink/30">CAMPUS v2.0</p>
        </footer>
      </div>
    </div>
  )
}

