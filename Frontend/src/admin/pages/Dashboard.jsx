import { useState, useEffect } from 'react'
import api from '../../services/api'
import {
  Users,
  GraduationCap,
  UserCheck,
  ClipboardList,
  TrendingUp,
  TrendingDown,
  Calendar,
  Clock
} from 'lucide-react'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const { data } = await api.get('/admin/dashboard')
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
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const statCards = [
    {
      title: 'Total Teachers',
      value: stats?.counts?.teachers || 0,
      icon: Users,
      color: 'bg-blue-500',
      lightColor: 'bg-blue-100 dark:bg-blue-900/30',
      textColor: 'text-blue-600 dark:text-blue-400'
    },
    {
      title: 'Total Students',
      value: stats?.counts?.students || 0,
      icon: GraduationCap,
      color: 'bg-green-500',
      lightColor: 'bg-green-100 dark:bg-green-900/30',
      textColor: 'text-green-600 dark:text-green-400'
    },
    {
      title: 'Today\'s Attendance',
      value: `${stats?.todayAttendance?.percentage || 0}%`,
      icon: UserCheck,
      color: 'bg-purple-500',
      lightColor: 'bg-purple-100 dark:bg-purple-900/30',
      textColor: 'text-purple-600 dark:text-purple-400'
    },
    {
      title: 'Active Tasks',
      value: stats?.counts?.activeTasks || 0,
      icon: ClipboardList,
      color: 'bg-orange-500',
      lightColor: 'bg-orange-100 dark:bg-orange-900/30',
      textColor: 'text-orange-600 dark:text-orange-400'
    }
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Overview of the attendance management system</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <div
            key={index}
            className="bg-white dark:bg-dark-200 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-dark-100"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">{stat.title}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{stat.value}</p>
              </div>
              <div className={`w-12 h-12 ${stat.lightColor} rounded-lg flex items-center justify-center`}>
                <stat.icon className={`w-6 h-6 ${stat.textColor}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance Trend */}
        <div className="bg-white dark:bg-dark-200 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-dark-100">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Attendance Trend</h2>
          <div className="h-64 flex items-center justify-center border-2 border-dashed border-gray-200 dark:border-dark-100 rounded-lg">
            <div className="text-center text-gray-500 dark:text-gray-400">
              <TrendingUp className="w-12 h-12 mx-auto mb-2" />
              <p>Attendance chart will render here</p>
              <p className="text-sm">Install recharts for visualization</p>
            </div>
          </div>
        </div>

        {/* Class-wise Attendance */}
        <div className="bg-white dark:bg-dark-200 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-dark-100">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Class-wise Attendance</h2>
          <div className="space-y-4">
            {stats?.classWiseAttendance?.map((item, index) => (
              <div key={index}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600 dark:text-gray-400">{item.class}</span>
                  <span className="text-gray-900 dark:text-white font-medium">{item.percentage}%</span>
                </div>
                <div className="w-full h-2 bg-gray-200 dark:bg-dark-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full transition-all"
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            )) || (
              <p className="text-gray-500 dark:text-gray-400 text-center py-4">No data available</p>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <div className="lg:col-span-2 bg-white dark:bg-dark-200 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-dark-100">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recent Activity</h2>
          <div className="space-y-4">
            {stats?.recentActivity?.map((activity, index) => (
              <div key={index} className="flex items-start gap-4 p-3 bg-gray-50 dark:bg-dark-100 rounded-lg">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                  activity.type === 'attendance' ? 'bg-green-100 dark:bg-green-900/30' :
                  activity.type === 'task' ? 'bg-blue-100 dark:bg-blue-900/30' :
                  'bg-purple-100 dark:bg-purple-900/30'
                }`}>
                  {activity.type === 'attendance' && <UserCheck className="w-5 h-5 text-green-600 dark:text-green-400" />}
                  {activity.type === 'task' && <ClipboardList className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
                  {activity.type === 'user' && <Users className="w-5 h-5 text-purple-600 dark:text-purple-400" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900 dark:text-white">{activity.message}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {new Date(activity.timestamp).toLocaleString()}
                  </p>
                </div>
              </div>
            )) || (
              <p className="text-gray-500 dark:text-gray-400 text-center py-4">No recent activity</p>
            )}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="bg-white dark:bg-dark-200 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-dark-100">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Today's Summary</h2>
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <UserCheck className="w-8 h-8 text-green-600 dark:text-green-400" />
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats?.todayAttendance?.present || 0}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Present Today</p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
              <TrendingDown className="w-8 h-8 text-red-600 dark:text-red-400" />
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats?.todayAttendance?.absent || 0}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Absent Today</p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <Calendar className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Current Date</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
