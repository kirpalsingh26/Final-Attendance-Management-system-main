import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ClipboardList,
  Award
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import api from '../../services/api'

const statusPriority = {
  absent: 3,
  late: 2,
  present: 1,
  excused: 1
}

const statusColor = (status) => {
  if (status === 'present') return 'bg-green-100 text-green-700'
  if (status === 'late') return 'bg-yellow-100 text-yellow-700'
  if (status === 'absent') return 'bg-red-100 text-red-700'
  if (status === 'excused') return 'bg-blue-100 text-blue-700'
  return 'bg-gray-100 text-gray-600'
}

const getStatusIcon = (status) => {
  switch (status) {
    case 'present':
      return <CheckCircle className="w-4 h-4 text-green-600" />
    case 'late':
      return <Clock className="w-4 h-4 text-yellow-600" />
    case 'absent':
      return <XCircle className="w-4 h-4 text-red-600" />
    default:
      return null
  }
}

const buildCalendar = (monthDate, records) => {
  const year = monthDate.getFullYear()
  const month = monthDate.getMonth()
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const startWeekday = firstDay.getDay()
  const totalDays = lastDay.getDate()

  const map = new Map()
  records.forEach((record) => {
    const key = new Date(record.date).toISOString().split('T')[0]
    const existing = map.get(key)
    if (!existing || statusPriority[record.status] > statusPriority[existing]) {
      map.set(key, record.status)
    }
  })

  const today = new Date()
  const days = []

  for (let i = 0; i < startWeekday; i += 1) {
    days.push({ day: '', date: null, status: null, isWeekend: false, isFuture: false })
  }

  for (let d = 1; d <= totalDays; d += 1) {
    const date = new Date(year, month, d)
    const key = date.toISOString().split('T')[0]
    const status = map.get(key) || null
    const isWeekend = date.getDay() === 0 || date.getDay() === 6
    const isFuture = date > today
    days.push({ day: d, date, status, isWeekend, isFuture })
  }

  return days
}

export default function TeacherStudentStats() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [student, setStudent] = useState(null)
  const [summary, setSummary] = useState(null)
  const [attendance, setAttendance] = useState([])
  const [submissions, setSubmissions] = useState([])
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [gradeInputs, setGradeInputs] = useState({})
  const [feedbackInputs, setFeedbackInputs] = useState({})
  const [grading, setGrading] = useState({})

  useEffect(() => {
    fetchStats()
  }, [id, currentMonth])

  const fetchStats = async () => {
    setLoading(true)
    setError('')
    try {
      const year = currentMonth.getFullYear()
      const month = currentMonth.getMonth() + 1
      const { data } = await api.get(`/teacher/students/${id}/stats`, { params: { month, year } })
      const payload = data?.data
      setStudent(payload?.student || null)
      setSummary(payload?.attendance?.summary || null)
      setAttendance(Array.isArray(payload?.attendance?.records) ? payload.attendance.records : [])
      setSubmissions(Array.isArray(payload?.submissions) ? payload.submissions : [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load student stats')
    } finally {
      setLoading(false)
    }
  }

  const calendar = useMemo(() => buildCalendar(currentMonth, attendance), [currentMonth, attendance])

  const chartData = useMemo(() => {
    return (Array.isArray(submissions) ? submissions : []).map((submission) => ({
      name: submission.task?.title?.slice(0, 12) || 'Task',
      score: typeof submission.grade === 'number' ? submission.grade : 0,
      max: submission.task?.maxMarks || 100
    }))
  }, [submissions])

  const navigateMonth = (direction) => {
    setCurrentMonth(prev => {
      const newDate = new Date(prev)
      newDate.setMonth(prev.getMonth() + direction)
      return newDate
    })
  }

  const handleGradeChange = (idValue, value) => {
    setGradeInputs(prev => ({ ...prev, [idValue]: value }))
  }

  const handleFeedbackChange = (idValue, value) => {
    setFeedbackInputs(prev => ({ ...prev, [idValue]: value }))
  }

  const saveGrade = async (submissionId) => {
    const gradeValue = Number(gradeInputs[submissionId])
    if (Number.isNaN(gradeValue)) return

    setGrading(prev => ({ ...prev, [submissionId]: true }))
    try {
      const feedback = feedbackInputs[submissionId]
      const { data } = await api.put(`/teacher/submissions/${submissionId}/grade`, {
        grade: gradeValue,
        feedback
      })

      const updated = data?.data?.submission
      setSubmissions(prev => prev.map(item => (item._id === updated._id ? updated : item)))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to grade submission')
    } finally {
      setGrading(prev => ({ ...prev, [submissionId]: false }))
    }
  }

  const getPassFail = (grade) => {
    if (grade === null || grade === undefined) return 'Pending'
    return grade < 25 ? 'Fail' : 'Pass'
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
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/teacher/students')}
            className="btn btn-secondary"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div className="w-12 h-12 rounded-xl bg-primary-200 border border-ink/30 flex items-center justify-center font-display text-lg text-ink flex-shrink-0 overflow-hidden">
            {student?.avatar
              ? <img src={student.avatar} alt={student.name} className="w-full h-full object-cover" />
              : <span>{student?.name?.charAt(0) || '?'}</span>
            }
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-display text-ink truncate">{student?.name || 'Student'}</h1>
            <p className="text-sm text-ink/70 truncate">
              {student?.class || 'Class'}{student?.section ? ` · ${student.section}` : ''} · Roll {student?.rollNumber || '—'}
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="card p-4 bg-red-50 text-red-700 border border-red-200">
          {error}
        </div>
      )}

      {/* Attendance Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Calendar className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">{summary?.total || 0}</p>
              <p className="text-sm text-ink/60">Total Days</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">{summary?.present || 0}</p>
              <p className="text-sm text-ink/60">Present</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <XCircle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">{summary?.absent || 0}</p>
              <p className="text-sm text-ink/60">Absent</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">{summary?.percentage || 0}%</p>
              <p className="text-sm text-ink/60">Attendance</p>
            </div>
          </div>
        </div>
      </div>

      {/* Calendar */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-ink">
            {currentMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
          </h2>
          <div className="flex gap-2">
            <button onClick={() => navigateMonth(-1)} className="btn bg-paper text-ink">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button onClick={() => navigateMonth(1)} className="btn bg-paper text-ink">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-xs font-medium text-ink/60 py-2">
              {day}
            </div>
          ))}
          {(Array.isArray(calendar) ? calendar : []).map((day, index) => (
            <div
              key={index}
              className={`aspect-square flex flex-col items-center justify-center rounded-lg text-sm transition ${
                !day.date ? '' :
                day.status === 'present' ? 'bg-green-100 text-green-700' :
                day.status === 'late' ? 'bg-yellow-100 text-yellow-700' :
                day.status === 'absent' ? 'bg-red-100 text-red-700' :
                day.isWeekend ? 'bg-gray-100 text-gray-400' :
                day.isFuture ? 'text-gray-300' :
                'bg-gray-50 text-gray-600 hover:bg-gray-100'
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

        <div className="flex items-center justify-center gap-6 mt-6 pt-4 border-t border-ink/20">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-500 rounded"></div>
            <span className="text-sm text-ink/60">Present</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-yellow-500 rounded"></div>
            <span className="text-sm text-ink/60">Late</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-500 rounded"></div>
            <span className="text-sm text-ink/60">Absent</span>
          </div>
        </div>
      </div>

      {/* Attendance Records */}
      <div className="card overflow-hidden">
        <div className="p-4 border-b border-ink/20">
          <h2 className="text-lg font-semibold text-ink">Attendance Records</h2>
        </div>
        {attendance.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Subject</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Marked At</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Method</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {attendance.map((record) => (
                  <tr key={record._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-ink">
                      {new Date(record.date).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-ink/80">
                      {record.subject}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(record.status)}
                        <span className={`px-2 py-1 rounded text-xs ${statusColor(record.status)}`}>
                          {record.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-ink/70">
                      {record.markedAt ? new Date(record.markedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-ink/70">
                      {record.markedBy === 'face_recognition' ? 'Face' : 'Manual'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 text-ink/60">No attendance records for this month.</div>
        )}
      </div>

      {/* Tasks & Submissions */}
      <div className="grid lg:grid-cols-[1.1fr_1fr] gap-6">
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <ClipboardList className="w-5 h-5 text-ink" />
            <h2 className="text-lg font-semibold text-ink">Task Submissions</h2>
          </div>

          {submissions.length > 0 ? (
            <div className="space-y-4">
              {submissions.map((submission) => (
                <div key={submission._id} className="card p-4 bg-paper">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink">{submission.task?.title || 'Task'}</p>
                      <p className="text-sm text-ink/60">{submission.task?.subject || 'Subject'} · {submission.status}</p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs ${statusColor(submission.status)}`}>
                      {submission.status}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="label">Marks</label>
                      <input
                        type="number"
                        min="0"
                        max={submission.task?.maxMarks || 100}
                        value={gradeInputs[submission._id] ?? submission.grade ?? ''}
                        onChange={(e) => handleGradeChange(submission._id, e.target.value)}
                        className="input"
                        placeholder="Enter marks"
                      />
                      <p className="text-xs text-ink/60 mt-1">Max {submission.task?.maxMarks || 100}</p>
                    </div>
                    <div>
                      <label className="label">Feedback (optional)</label>
                      <input
                        type="text"
                        value={feedbackInputs[submission._id] ?? submission.feedback ?? ''}
                        onChange={(e) => handleFeedbackChange(submission._id, e.target.value)}
                        className="input"
                        placeholder="Add remarks"
                      />
                    </div>
                    <div className="flex flex-col justify-end gap-2">
                      <div className="text-sm text-ink/70">
                        Result: <span className={getPassFail(submission.grade) === 'Fail' ? 'text-red-600' : 'text-green-600'}>{getPassFail(submission.grade)}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => saveGrade(submission._id)}
                        className="btn btn-primary"
                        disabled={grading[submission._id]}
                      >
                        {grading[submission._id] ? 'Saving...' : 'Save Grade'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-ink/60">No submissions yet.</div>
          )}
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-5 h-5 text-ink" />
            <h2 className="text-lg font-semibold text-ink">Scores Overview</h2>
          </div>

          {chartData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="score" fill="#34d399" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="text-center py-12 text-ink/60">No grades to display.</div>
          )}
        </div>
      </div>
    </div>
  )
}
