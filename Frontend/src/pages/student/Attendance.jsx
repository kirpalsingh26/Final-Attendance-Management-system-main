import { useState, useEffect } from 'react'
import api from '../../services/api'
import {
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  Download,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'

export default function StudentAttendance() {
  const [attendance, setAttendance] = useState([])
  const [summary, setSummary] = useState(null)
  const [calendar, setCalendar] = useState([])
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAttendance()
  }, [currentMonth])

  const fetchAttendance = async () => {
    setLoading(true)
    try {
      const year = currentMonth.getFullYear()
      const month = currentMonth.getMonth() + 1
      
      const [recordsRes, summaryRes, calendarRes] = await Promise.all([
        api.get('/student/attendance', { params: { year, month } }),
        api.get('/student/attendance/summary'),
        api.get('/student/attendance/calendar', { params: { year, month } })
      ])
      
      // Records: backend returns { records: [...], pagination }
      setAttendance(recordsRes.data.data?.records || [])

      // Summary: backend returns array grouped by subject — compute overall totals
      const summaryArray = summaryRes.data.data?.summary || []
      const totalDays = summaryArray.reduce((s, r) => s + r.total, 0)
      const totalPresent = summaryArray.reduce((s, r) => s + r.present, 0)
      const totalLate = summaryArray.reduce((s, r) => s + r.late, 0)
      const totalAbsent = summaryArray.reduce((s, r) => s + r.absent, 0)
      const percentage = totalDays > 0 ? Math.round(((totalPresent + totalLate) / totalDays) * 100) : 0
      setSummary({ totalDays, present: totalPresent + totalLate, absent: totalAbsent, percentage })

      // Calendar: backend returns { calendar: { 'YYYY-MM-DD': [{subject,status}] } }
      const calObj = calendarRes.data.data?.calendar || {}
      const y = currentMonth.getFullYear()
      const m = currentMonth.getMonth()
      const daysInMonth = new Date(y, m + 1, 0).getDate()
      const firstDayOfWeek = new Date(y, m, 1).getDay()
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const calArray = []
      for (let i = 0; i < firstDayOfWeek; i++) calArray.push({})
      for (let d = 1; d <= daysInMonth; d++) {
        const dateStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
        const dayOfWeek = new Date(y, m, d).getDay()
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
        const isFuture = new Date(y, m, d) > today
        const dayRecords = calObj[dateStr] || []
        let status = null
        if (dayRecords.length > 0) {
          if (dayRecords.some(r => r.status === 'present')) status = 'present'
          else if (dayRecords.some(r => r.status === 'late')) status = 'late'
          else status = 'absent'
        }
        calArray.push({ day: d, date: dateStr, status, isWeekend, isFuture })
      }
      setCalendar(calArray)
    } catch (error) {
      console.error('Failed to fetch attendance:', error)
    } finally {
      setLoading(false)
    }
  }

  const navigateMonth = (direction) => {
    setCurrentMonth(prev => {
      const newDate = new Date(prev)
      newDate.setMonth(prev.getMonth() + direction)
      return newDate
    })
  }

  const getPercentageColor = (percentage) => {
    if (percentage >= 75) return 'text-green-600 dark:text-green-400'
    if (percentage >= 50) return 'text-yellow-600 dark:text-yellow-400'
    return 'text-red-600 dark:text-red-400'
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'present':
        return <CheckCircle className="w-5 h-5 text-green-600" />
      case 'late':
        return <Clock className="w-5 h-5 text-yellow-600" />
      case 'absent':
        return <XCircle className="w-5 h-5 text-red-600" />
      default:
        return null
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Attendance</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">View your attendance records</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-dark-200 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-dark-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
              <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{summary?.totalDays || 0}</p>
              <p className="text-sm text-gray-500">Total Days</p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-dark-200 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-dark-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{summary?.present || 0}</p>
              <p className="text-sm text-gray-500">Present</p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-dark-200 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-dark-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center">
              <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{summary?.absent || 0}</p>
              <p className="text-sm text-gray-500">Absent</p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-dark-200 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-dark-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className={`text-2xl font-bold ${getPercentageColor(summary?.percentage || 0)}`}>
                {summary?.percentage || 0}%
              </p>
              <p className="text-sm text-gray-500">Percentage</p>
            </div>
          </div>
        </div>
      </div>

      {/* Calendar View */}
      <div className="bg-white dark:bg-dark-200 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-dark-100">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {currentMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
          </h2>
          <div className="flex gap-2">
            <button
              onClick={() => navigateMonth(-1)}
              className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-dark-100 rounded-lg transition"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => navigateMonth(1)}
              className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-dark-100 rounded-lg transition"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-xs font-medium text-gray-500 py-2">
              {day}
            </div>
          ))}
          {calendar.map((day, index) => (
            <div
              key={index}
              className={`aspect-square flex flex-col items-center justify-center rounded-lg text-sm transition ${
                !day.date ? '' :
                day.status === 'present' ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400' :
                day.status === 'late' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400' :
                day.status === 'absent' ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' :
                day.isWeekend ? 'bg-gray-100 dark:bg-dark-100 text-gray-400' :
                day.isFuture ? 'text-gray-300 dark:text-gray-600' :
                'bg-gray-50 dark:bg-dark-100 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-dark-300'
              }`}
              title={day.status ? `${day.status.charAt(0).toUpperCase() + day.status.slice(1)}` : ''}
            >
              <span className="font-medium">{day.day}</span>
              {day.status && (
                <span className="text-xs mt-0.5 capitalize">{day.status.charAt(0)}</span>
              )}
            </div>
          ))}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-6 mt-6 pt-4 border-t border-gray-200 dark:border-dark-100">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-500 rounded"></div>
            <span className="text-sm text-gray-600 dark:text-gray-400">Present</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-yellow-500 rounded"></div>
            <span className="text-sm text-gray-600 dark:text-gray-400">Late</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-500 rounded"></div>
            <span className="text-sm text-gray-600 dark:text-gray-400">Absent</span>
          </div>
        </div>
      </div>

      {/* Attendance Records */}
      <div className="bg-white dark:bg-dark-200 rounded-xl shadow-sm border border-gray-100 dark:border-dark-100 overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-dark-100">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Attendance Records</h2>
        </div>
        
        {attendance.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-dark-100">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Day</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Time</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Method</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-dark-100">
                {attendance.map((record, index) => (
                  <tr key={index} className="hover:bg-gray-50 dark:hover:bg-dark-100/50">
                    <td className="px-6 py-4 whitespace-nowrap text-gray-900 dark:text-white">
                      {new Date(record.date).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600 dark:text-gray-400">
                      {new Date(record.date).toLocaleDateString('en-IN', { weekday: 'long' })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(record.status)}
                        <span className={`capitalize ${
                          record.status === 'present' ? 'text-green-600' :
                          record.status === 'late' ? 'text-yellow-600' :
                          'text-red-600'
                        }`}>
                          {record.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600 dark:text-gray-400">
                      {record.markedAt ? new Date(record.markedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded text-xs ${
                        record.markedBy === 'face_recognition' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400' :
                        'bg-gray-100 dark:bg-dark-100 text-gray-600 dark:text-gray-400'
                      }`}>
                        {record.markedBy === 'face_recognition' ? 'Face Recognition' : 'Manual'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12">
            <Calendar className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-500 dark:text-gray-400">No attendance records for this month</p>
          </div>
        )}
      </div>
    </div>
  )
}
