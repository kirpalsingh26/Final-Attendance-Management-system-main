import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import { useAuthStore } from '../../stores/authStore'
import {
  Users,
  CalendarCheck,
  ClipboardList,
  Clock,
  ArrowRight,
  AlertCircle,
  Zap
} from 'lucide-react'

export default function TeacherDashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const { user } = useAuthStore()
  const navigate = useNavigate()

  useEffect(() => { fetchStats() }, [])

  const fetchStats = async () => {
    try {
      const { data } = await api.get('/teacher/dashboard')
      setStats(data.data)
    } catch (error) {
      console.error('Failed to fetch stats:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner w-8 h-8" />
      </div>
    )
  }

  const quickActions = [
    { label: 'Take Attendance', path: '/teacher/attendance', icon: CalendarCheck,
      bg: 'bg-secondary-100', border: 'border-secondary-400', iconBg: 'bg-secondary-400' },
    { label: 'Create Task', path: '/teacher/tasks', icon: ClipboardList,
      bg: 'bg-primary-100', border: 'border-primary-400', iconBg: 'bg-primary-500' },
    { label: 'View Students', path: '/teacher/students', icon: Users,
      bg: 'bg-green-100', border: 'border-green-400', iconBg: 'bg-green-500' },
  ]

  const statCards = [
    {
      label: 'Total Students',
      value: stats?.totalStudents ?? 0,
      icon: Users,
      iconBg: 'bg-secondary-100 border-secondary-300',
      iconColor: 'text-secondary-700',
      sub: `Across ${user?.assignedClasses?.length || 0} classes`,
    },
    {
      label: "Today's Attendance",
      value: `${stats?.todayAttendance?.percentage ?? 0}%`,
      icon: CalendarCheck,
      iconBg: 'bg-green-100 border-green-300',
      iconColor: 'text-green-700',
      sub: `${stats?.todayAttendance?.present ?? 0} present · ${stats?.todayAttendance?.absent ?? 0} absent`,
    },
    {
      label: 'Active Tasks',
      value: stats?.activeTasks ?? 0,
      icon: ClipboardList,
      iconBg: 'bg-primary-100 border-primary-300',
      iconColor: 'text-primary-700',
      sub: 'Assigned to students',
    },
    {
      label: 'Pending Submissions',
      value: stats?.pendingSubmissions ?? 0,
      icon: Clock,
      iconBg: 'bg-amber-100 border-amber-300',
      iconColor: 'text-amber-700',
      sub: 'Awaiting review',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="card p-6 bg-secondary-50 border-secondary-300
        bg-[repeating-linear-gradient(45deg,transparent,transparent_8px,rgba(6,182,212,0.04)_8px,rgba(6,182,212,0.04)_16px)]">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <p className="text-[10px] font-display text-secondary-600 tracking-widest mb-1">GOOD DAY</p>
            <h1 className="text-xl font-display text-ink leading-snug">
              {user?.name?.split(' ')[0] || 'Teacher'}!
            </h1>
            <p className="text-ink/60 mt-1.5 text-sm">Here's what's happening in your classes today.</p>
            {user?.assignedClasses?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {user.assignedClasses.map(cls => (
                  <span key={cls} className="badge badge-blue">{cls}</span>
                ))}
              </div>
            )}
          </div>
          <div className="w-16 h-16 bg-secondary-400 rounded-2xl border-2 border-ink
            shadow-[3px_3px_0_0_rgba(31,41,55,0.4)] flex items-center justify-center flex-shrink-0">
            <Zap className="w-8 h-8 text-ink" />
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <div key={s.label} className="stat-card">
            <div className={`stat-icon ${s.iconBg}`}>
              <s.icon className={`w-5 h-5 ${s.iconColor}`} />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-ink/55 font-medium">{s.label}</p>
              <p className="text-2xl font-bold text-ink mt-0.5">{s.value}</p>
              <p className="text-[11px] text-ink/45 mt-0.5 truncate">{s.sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <div className="card p-5">
          <h2 className="section-title">Quick Actions</h2>
          <div className="space-y-2.5">
            {quickActions.map((action) => (
              <button key={action.path} onClick={() => navigate(action.path)}
                className={`w-full flex items-center gap-3 p-3.5 rounded-xl border-2 ${action.bg} ${action.border}
                  hover:shadow-[2px_2px_0_0_rgba(31,41,55,0.2)] hover:-translate-y-0.5
                  transition-all duration-150 group`}>
                <div className={`w-9 h-9 ${action.iconBg} rounded-lg border border-ink/20
                  flex items-center justify-center flex-shrink-0`}>
                  <action.icon className="w-4.5 h-4.5 w-[18px] h-[18px] text-white" />
                </div>
                <span className="font-semibold text-ink text-sm flex-1 text-left">{action.label}</span>
                <ArrowRight className="w-4 h-4 text-ink/40 group-hover:text-ink/70 group-hover:translate-x-0.5 transition-all" />
              </button>
            ))}
          </div>
        </div>

        {/* Recent Attendance Sessions */}
        <div className="lg:col-span-2 card p-5">
          <h2 className="section-title">Recent Attendance Sessions</h2>
          {stats?.recentSessions?.length > 0 ? (
            <div className="space-y-2.5">
              {stats.recentSessions.map((session, index) => (
                <div key={index}
                  className="flex items-center justify-between p-3.5 bg-primary-50/60 rounded-xl border border-ink/10">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-secondary-100 rounded-lg border border-secondary-300
                      flex items-center justify-center flex-shrink-0">
                      <CalendarCheck className="w-4 h-4 text-secondary-700" />
                    </div>
                    <div>
                      <p className="font-semibold text-ink text-sm">{session.class}</p>
                      <p className="text-[11px] text-ink/50">
                        {new Date(session.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-ink text-sm">{session.presentCount}/{session.totalCount}</p>
                    <p className={`text-[11px] font-semibold ${
                      session.percentage >= 75 ? 'text-green-600' :
                      session.percentage >= 50 ? 'text-yellow-600' : 'text-red-600'
                    }`}>{session.percentage}% present</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <CalendarCheck className="w-10 h-10 mb-3" />
              <p className="text-sm font-medium">No recent sessions</p>
              <p className="text-xs mt-1">Take attendance to see it here</p>
            </div>
          )}
        </div>
      </div>

      {/* Low Attendance Alert */}
      {stats?.lowAttendanceStudents?.length > 0 && (
        <div className="card p-5 border-red-300 bg-red-50">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 bg-red-100 rounded-lg border-2 border-red-300 flex items-center justify-center">
              <AlertCircle className="w-4 h-4 text-red-600" />
            </div>
            <div>
              <h2 className="font-semibold text-red-800">Low Attendance Alert</h2>
              <p className="text-xs text-red-600">{stats.lowAttendanceStudents.length} students below 75%</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {stats.lowAttendanceStudents.map((student, index) => (
              <div key={index}
                className="flex items-center justify-between p-3 bg-paper rounded-xl border border-red-200">
                <div className="min-w-0">
                  <p className="font-semibold text-ink text-sm truncate">{student.name}</p>
                  <p className="text-[11px] text-ink/55">{student.class} · Roll {student.rollNumber}</p>
                </div>
                <span className="badge badge-red ml-2 flex-shrink-0">{student.percentage}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
