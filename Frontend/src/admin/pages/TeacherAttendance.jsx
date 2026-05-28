import { useState, useEffect } from 'react'
import api from '../../services/api'
import {
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Download,
  Filter,
  Users
} from 'lucide-react'

export default function TeacherAttendance() {
  const [teachers, setTeachers] = useState([])
  const [attendance, setAttendance] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [showMarkModal, setShowMarkModal] = useState(false)

  useEffect(() => {
    fetchData()
  }, [selectedDate])

  const fetchData = async () => {
    try {
      const [teachersRes, attendanceRes] = await Promise.all([
        api.get('/admin/teachers'),
        api.get('/admin/teacher-attendance', { params: { date: selectedDate } })
      ])
      const teacherData = teachersRes.data.data
      const attendanceData = attendanceRes.data.data
      setTeachers(Array.isArray(teacherData) ? teacherData : [])
      setAttendance(Array.isArray(attendanceData) ? attendanceData : [])
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setLoading(false)
    }
  }

  const markAttendance = async (teacherId, status) => {
    try {
      await api.post('/admin/teacher-attendance', {
        teacherId,
        date: selectedDate,
        status,
        checkInTime: status === 'present' ? new Date().toISOString() : null
      })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to mark attendance')
    }
  }

  const getAttendanceForTeacher = (teacherId) => {
    return attendance.find(a => a.teacher?._id === teacherId || a.teacher === teacherId)
  }

  const exportReport = async () => {
    try {
      const { data } = await api.get('/admin/teacher-attendance/export', {
        params: { month: selectedDate.substring(0, 7) },
        responseType: 'blob'
      })
      const url = window.URL.createObjectURL(new Blob([data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `teacher-attendance-${selectedDate.substring(0, 7)}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (error) {
      alert('Failed to export report')
    }
  }

  const stats = {
    total: teachers.length,
    present: (Array.isArray(attendance) ? attendance : []).filter(a => a.status === 'present').length,
    absent: (Array.isArray(attendance) ? attendance : []).filter(a => a.status === 'absent').length,
    leave: (Array.isArray(attendance) ? attendance : []).filter(a => a.status === 'leave').length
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
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Teacher Attendance</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Track and manage teacher attendance</p>
        </div>
        <button
          onClick={exportReport}
          className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
        >
          <Download className="w-5 h-5" />
          Export Report
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-dark-200 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-dark-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
              <p className="text-sm text-gray-500">Total Teachers</p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-dark-200 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-dark-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.present}</p>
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
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.absent}</p>
              <p className="text-sm text-gray-500">Absent</p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-dark-200 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-dark-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.leave}</p>
              <p className="text-sm text-gray-500">On Leave</p>
            </div>
          </div>
        </div>
      </div>

      {/* Date Picker */}
      <div className="bg-white dark:bg-dark-200 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-dark-100">
        <div className="flex items-center gap-4">
          <Calendar className="w-5 h-5 text-gray-500" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-dark-100 rounded-lg bg-white dark:bg-dark-100 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Attendance Table */}
      <div className="bg-white dark:bg-dark-200 rounded-xl shadow-sm border border-gray-100 dark:border-dark-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-dark-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Teacher</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Subject</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Check In</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Check Out</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-dark-100">
              {teachers.map((teacher) => {
                const att = getAttendanceForTeacher(teacher._id)
                return (
                  <tr key={teacher._id} className="hover:bg-gray-50 dark:hover:bg-dark-100/50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                          <span className="text-blue-600 dark:text-blue-400 font-medium">
                            {teacher.name.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{teacher.name}</p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">{teacher.teacherId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600 dark:text-gray-400">
                      {teacher.subject || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600 dark:text-gray-400">
                      {att?.checkInTime ? new Date(att.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600 dark:text-gray-400">
                      {att?.checkOutTime ? new Date(att.checkOutTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {att?.status === 'present' && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 text-sm rounded">
                          <CheckCircle className="w-3 h-3" /> Present
                        </span>
                      )}
                      {att?.status === 'absent' && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-sm rounded">
                          <XCircle className="w-3 h-3" /> Absent
                        </span>
                      )}
                      {att?.status === 'leave' && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400 text-sm rounded">
                          <AlertCircle className="w-3 h-3" /> Leave
                        </span>
                      )}
                      {!att && (
                        <span className="text-gray-400 text-sm">Not marked</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => markAttendance(teacher._id, 'present')}
                          className={`p-2 rounded-lg transition ${att?.status === 'present' ? 'bg-green-600 text-white' : 'text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20'}`}
                          title="Mark Present"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => markAttendance(teacher._id, 'absent')}
                          className={`p-2 rounded-lg transition ${att?.status === 'absent' ? 'bg-red-600 text-white' : 'text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20'}`}
                          title="Mark Absent"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => markAttendance(teacher._id, 'leave')}
                          className={`p-2 rounded-lg transition ${att?.status === 'leave' ? 'bg-yellow-600 text-white' : 'text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20'}`}
                          title="Mark Leave"
                        >
                          <AlertCircle className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {teachers.length === 0 && (
          <div className="text-center py-12">
            <Users className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-500 dark:text-gray-400">No teachers found</p>
          </div>
        )}
      </div>
    </div>
  )
}
