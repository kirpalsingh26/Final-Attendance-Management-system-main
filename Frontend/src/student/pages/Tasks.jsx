import { useState, useEffect } from 'react'
import api from '../../services/api'
import {
  Calendar,
  Clock,
  FileText,
  Upload,
  CheckCircle,
  AlertCircle,
  Loader2,
  X
} from 'lucide-react'

export default function StudentTasks() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all') // all, pending, submitted
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [selectedTask, setSelectedTask] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submission, setSubmission] = useState({ content: '', file: null })
  const [error, setError] = useState('')

  useEffect(() => {
    fetchTasks()
  }, [filter])

  const fetchTasks = async () => {
    try {
      const params = filter !== 'all' ? { status: filter } : {}
      const { data } = await api.get('/student/tasks', { params })
      const taskData = data.data
      setTasks(Array.isArray(taskData) ? taskData : [])
    } catch (error) {
      console.error('Failed to fetch tasks:', error)
    } finally {
      setLoading(false)
    }
  }

  const openSubmitModal = (task) => {
    setSelectedTask(task)
    setSubmission({ content: '', file: null })
    setError('')
    setShowSubmitModal(true)
  }

  const handleSubmit = async () => {
    if (!submission.content && !submission.file) {
      setError('Please provide content or upload a file')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const formData = new FormData()
      formData.append('content', submission.content)
      if (submission.file) {
        formData.append('file', submission.file)
      }

      await api.post(`/student/tasks/${selectedTask._id}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      fetchTasks()
      setShowSubmitModal(false)
    } catch (error) {
      setError(error.response?.data?.message || 'Submission failed')
    } finally {
      setSubmitting(false)
    }
  }

  const getTaskStatus = (task) => {
    if (task.submission) {
      if (task.submission.marks !== undefined) {
        return { label: 'Graded', color: 'badge-green' }
      }
      return { label: 'Submitted', color: 'badge-blue' }
    }
    const now = new Date()
    const dueDate = new Date(task.dueDate)
    if (dueDate < now) return { label: 'Overdue', color: 'badge-red' }
    const daysLeft = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24))
    if (daysLeft <= 2) return { label: 'Due Soon', color: 'badge-yellow' }
    return { label: 'Pending', color: 'badge-orange' }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner w-8 h-8" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">My Tasks</h1>
          <p className="page-subtitle">View and submit your assignments</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {[
          { value: 'all', label: 'All Tasks' },
          { value: 'pending', label: 'Pending' },
          { value: 'submitted', label: 'Submitted' }
        ].map((opt) => (
          <button key={opt.value} onClick={() => setFilter(opt.value)}
            className={filter === opt.value ? 'btn btn-primary' : 'btn'}>
            {opt.label}
          </button>
        ))}
      </div>

      {/* Tasks List */}
      <div className="space-y-3">
        {(Array.isArray(tasks) ? tasks : []).map((task) => {
          const status = getTaskStatus(task)
          return (
            <div key={task._id} className="card-hover p-5">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <h3 className="font-semibold text-ink">{task.title}</h3>
                    <span className={`badge ${status.color}`}>{status.label}</span>
                  </div>
                  {task.description && (
                    <p className="text-ink/60 text-sm mb-3">{task.description}</p>
                  )}
                  <div className="flex flex-wrap gap-4 text-xs text-ink/50">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Due: {new Date(task.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" />
                      <span>Max: {task.maxMarks} marks</span>
                    </div>
                    {task.teacher && (
                      <span>By: {task.teacher.name}</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-2 flex-shrink-0">
                  {task.submission ? (
                    <div className="text-right">
                      {task.submission.marks !== undefined ? (
                        <div className="px-4 py-2 bg-green-100 border-2 border-green-300 rounded-xl text-center">
                          <p className="text-lg font-bold text-green-700">
                            {task.submission.marks}/{task.maxMarks}
                          </p>
                          <p className="text-xs text-green-600 font-medium">Score</p>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 badge badge-blue">
                          <CheckCircle className="w-3.5 h-3.5" />
                          Submitted
                        </div>
                      )}
                      <p className="text-[11px] text-ink/40 mt-1">
                        {new Date(task.submission.submittedAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                  ) : (
                    <button
                      onClick={() => openSubmitModal(task)}
                      disabled={new Date(task.dueDate) < new Date()}
                      className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Upload className="w-4 h-4" />
                      Submit
                    </button>
                  )}
                </div>
              </div>

              {/* Feedback */}
              {task.submission?.feedback && (
                <div className="mt-3 p-3 bg-secondary-50 border border-secondary-200 rounded-xl">
                  <p className="text-xs font-semibold text-secondary-700 mb-1">Teacher Feedback:</p>
                  <p className="text-sm text-ink/70">{task.submission.feedback}</p>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {tasks.length === 0 && (
        <div className="empty-state card py-14">
          <FileText className="w-10 h-10 mb-3" />
          <p className="text-sm font-medium">No tasks found</p>
          <p className="text-xs mt-1">Your teacher hasn't assigned anything yet</p>
        </div>
      )}

      {/* Submit Modal */}
      {showSubmitModal && selectedTask && (
        <div className="fixed inset-0 bg-ink/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-ink/15">
              <div>
                <h2 className="font-semibold text-ink">Submit Task</h2>
                <p className="text-xs text-ink/55 mt-0.5">{selectedTask.title}</p>
              </div>
              <button onClick={() => setShowSubmitModal(false)} className="btn-ghost p-1.5 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </div>
              )}
              <div>
                <label className="label">Your Answer</label>
                <textarea value={submission.content}
                  onChange={(e) => setSubmission({ ...submission, content: e.target.value })}
                  rows={5} placeholder="Type your answer here..."
                  className="input" />
              </div>
              <div>
                <label className="label">Attach File <span className="text-ink/40 font-normal">(Optional)</span></label>
                <div className="border-2 border-dashed border-ink/25 rounded-xl p-4 text-center hover:border-primary-400 transition-colors">
                  <input type="file" id="file-upload" className="hidden"
                    onChange={(e) => setSubmission({ ...submission, file: e.target.files[0] })} />
                  <label htmlFor="file-upload" className="cursor-pointer">
                    {submission.file ? (
                      <div className="flex items-center justify-center gap-2 text-primary-600">
                        <FileText className="w-4 h-4" />
                        <span className="text-sm font-medium">{submission.file.name}</span>
                      </div>
                    ) : (
                      <div className="text-ink/50">
                        <Upload className="w-7 h-7 mx-auto mb-2" />
                        <p className="text-sm font-medium">Click to upload</p>
                        <p className="text-xs mt-0.5">PDF, DOC, DOCX, JPG, PNG · Max 10MB</p>
                      </div>
                    )}
                  </label>
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowSubmitModal(false)} className="flex-1 btn">
                  Cancel
                </button>
                <button onClick={handleSubmit} disabled={submitting} className="flex-1 btn btn-primary">
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Submit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
