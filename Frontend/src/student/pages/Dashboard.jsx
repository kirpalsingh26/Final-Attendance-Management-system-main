import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuthStore } from '../../stores/authStore'
import {
  CalendarCheck,
  ClipboardList,
  BookOpen,
  TrendingUp,
  Calendar,
  Clock,
  AlertCircle,
  Star
} from 'lucide-react'

export default function StudentDashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const { user } = useAuthStore()

  useEffect(() => { fetchStats() }, [])

  const fetchStats = async () => {
    try {
      const { data } = await api.get('/student/dashboard')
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

  const attendancePercentage = stats?.attendance?.percentage || 0
  const attColor = attendancePercentage >= 75 ? 'text-green-600' :
    attendancePercentage >= 50 ? 'text-yellow-600' : 'text-red-600'
  const attBarColor = attendancePercentage >= 75 ? 'bg-green-500' :
    attendancePercentage >= 50 ? 'bg-yellow-500' : 'bg-red-500'

  const statCards = [
    {
      label: 'Attendance',
      value: `${attendancePercentage}%`,
      valueClass: attColor,
      icon: CalendarCheck,
      iconBg: 'bg-green-100 border-green-300',
      iconColor: 'text-green-700',
      sub: `${stats?.attendance?.present ?? 0} / ${stats?.attendance?.total ?? 0} days`,
      extra: (
        <div className="mt-3 progress-track">
          <div className={`progress-bar ${attBarColor}`} style={{ width: `${attendancePercentage}%` }} />
        </div>
      )
    },
    {
      label: 'Pending Tasks',
      value: stats?.pendingTasks ?? 0,
      icon: ClipboardList,
      iconBg: 'bg-orange-100 border-orange-300',
      iconColor: 'text-orange-700',
      sub: 'Due soon',
    },
    {
      label: 'Completed Tasks',
      value: stats?.completedTasks ?? 0,
      icon: BookOpen,
      iconBg: 'bg-secondary-100 border-secondary-300',
      iconColor: 'text-secondary-700',
      sub: 'Well done!',
    },
    {
      label: 'Avg. Grade',
      value: stats?.avgGrade || 'N/A',
      icon: TrendingUp,
      iconBg: 'bg-purple-100 border-purple-300',
      iconColor: 'text-purple-700',
      sub: 'Overall performance',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="card p-6 bg-primary-50 border-primary-300
        bg-[repeating-linear-gradient(45deg,transparent,transparent_8px,rgba(249,115,22,0.04)_8px,rgba(249,115,22,0.04)_16px)]">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <p className="text-[10px] font-display text-primary-600 tracking-widest mb-1">WELCOME BACK</p>
            <h1 className="text-xl font-display text-ink leading-snug">{user?.name?.split(' ')[0]}!</h1>
            <p className="text-ink/60 mt-1.5 text-sm">{user?.class} · Roll No: {user?.rollNumber}</p>
            <p className="text-[11px] text-ink/45 mt-0.5">ID: {user?.studentId}</p>
          </div>
          <div className="w-16 h-16 bg-primary-500 rounded-2xl border-2 border-ink
            shadow-[3px_3px_0_0_rgba(31,41,55,0.4)] flex items-center justify-center flex-shrink-0">
            <Star className="w-8 h-8 text-white" />
          </div>
        </div>
      </div>

      {/* Low Attendance Warning */}
      {attendancePercentage > 0 && attendancePercentage < 75 && (
        <div className="card p-4 bg-red-50 border-red-300 flex items-start gap-3">
          <div className="w-8 h-8 bg-red-100 rounded-lg border-2 border-red-300 flex items-center justify-center flex-shrink-0 mt-0.5">
            <AlertCircle className="w-4 h-4 text-red-600" />
          </div>
          <div>
            <p className="font-semibold text-red-800">Low Attendance Warning</p>
            <p className="text-sm text-red-700 mt-0.5">
              Your attendance is {attendancePercentage}% — below the 75% requirement. Please attend regularly to avoid penalties.
            </p>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <div key={s.label} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-ink/55 font-medium">{s.label}</p>
                <p className={`text-2xl font-bold mt-0.5 ${s.valueClass || 'text-ink'}`}>{s.value}</p>
                <p className="text-[11px] text-ink/45 mt-0.5">{s.sub}</p>
              </div>
              <div className={`stat-icon flex-shrink-0 ${s.iconBg}`}>
                <s.icon className={`w-5 h-5 ${s.iconColor}`} />
              </div>
            </div>
            {s.extra}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Attendance */}
        <div className="card p-5">
          <h2 className="section-title">Recent Attendance</h2>
          {stats?.recentAttendance?.length > 0 ? (
            <div className="space-y-2">
              {stats.recentAttendance.map((record, index) => (
                <div key={index}
                  className="flex items-center justify-between p-3 bg-primary-50/60 rounded-xl border border-ink/10">
                  <div className="flex items-center gap-3">
                    <Calendar className="w-4 h-4 text-ink/40 flex-shrink-0" />
                    <span className="text-sm text-ink font-medium">
                      {new Date(record.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                  <span className={`badge ${
                    record.status === 'present' ? 'badge-green' :
                    record.status === 'late' ? 'badge-yellow' : 'badge-red'
                  }`}>
                    {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <CalendarCheck className="w-10 h-10 mb-3" />
              <p className="text-sm font-medium">No records yet</p>
            </div>
          )}
        </div>

        {/* Upcoming Tasks */}
        <div className="card p-5">
          <h2 className="section-title">Upcoming Tasks</h2>
          {stats?.upcomingTasks?.length > 0 ? (
            <div className="space-y-2">
              {stats.upcomingTasks.map((task, index) => {
                const overdue = new Date(task.dueDate) < new Date()
                return (
                  <div key={index} className="flex items-start gap-3 p-3 bg-primary-50/60 rounded-xl border border-ink/10">
                    <div className={`w-7 h-7 rounded-lg border flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      overdue ? 'bg-red-100 border-red-300' : 'bg-secondary-100 border-secondary-300'
                    }`}>
                      <Clock className={`w-3.5 h-3.5 ${overdue ? 'text-red-600' : 'text-secondary-700'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-ink text-sm truncate">{task.title}</p>
                      <p className="text-[11px] text-ink/50">{task.subject}</p>
                    </div>
                    <span className={`badge flex-shrink-0 ${overdue ? 'badge-red' : 'badge-blue'}`}>
                      {new Date(task.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="empty-state">
              <ClipboardList className="w-10 h-10 mb-3" />
              <p className="text-sm font-medium">No upcoming tasks</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
