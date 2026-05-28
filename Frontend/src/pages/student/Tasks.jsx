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
      setTasks(data.data)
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
        return { label: 'Graded', color: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400' }
      }
      return { label: 'Submitted', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' }
    }
    
    const now = new Date()
    const dueDate = new Date(task.dueDate)
    
    if (dueDate < now) {
      return { label: 'Overdue', color: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' }
    }
    
    const daysLeft = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24))
    if (daysLeft <= 2) {
      return { label: 'Due Soon', color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400' }
    }
    
    return { label: 'Pending', color: 'bg-gray-100 dark:bg-dark-100 text-gray-600 dark:text-gray-400' }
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
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Tasks</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">View and submit your assignments</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {[
          { value: 'all', label: 'All Tasks' },
          { value: 'pending', label: 'Pending' },
          { value: 'submitted', label: 'Submitted' }
        ].map((opt) => (
          <button
            key={opt.value}
            onClick={() => setFilter(opt.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              filter === opt.value
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-dark-100 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-dark-300'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Tasks List */}
      <div className="space-y-4">
        {tasks.map((task) => {
          const status = getTaskStatus(task)
          return (
            <div
              key={task._id}
              className="bg-white dark:bg-dark-200 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-dark-100"
            >
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-semibold text-gray-900 dark:text-white">{task.title}</h3>
                    <span className={`px-2 py-1 rounded text-xs ${status.color}`}>
                      {status.label}
                    </span>
                  </div>
                  
                  {task.description && (
                    <p className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                      {task.description}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      <span>Due: {new Date(task.dueDate).toLocaleDateString('en-IN')}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <FileText className="w-4 h-4" />
                      <span>Max Marks: {task.maxMarks}</span>
                    </div>
                    {task.teacher && (
                      <div className="flex items-center gap-1">
                        <span>By: {task.teacher.name}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {task.submission ? (
                    <div className="text-right">
                      {task.submission.marks !== undefined ? (
                        <div className="px-4 py-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                          <p className="text-lg font-bold text-green-600 dark:text-green-400">
                            {task.submission.marks}/{task.maxMarks}
                          </p>
                          <p className="text-sm text-green-700 dark:text-green-400">Score</p>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                          <CheckCircle className="w-5 h-5" />
                          <span className="text-sm">Submitted</span>
                        </div>
                      )}
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(task.submission.submittedAt).toLocaleDateString()}
                      </p>
                    </div>
                  ) : (
                    <button
                      onClick={() => openSubmitModal(task)}
                      disabled={new Date(task.dueDate) < new Date()}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Upload className="w-4 h-4" />
                      Submit
                    </button>
                  )}
                </div>
              </div>

              {/* Feedback */}
              {task.submission?.feedback && (
                <div className="mt-4 p-3 bg-gray-50 dark:bg-dark-100 rounded-lg">
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Teacher Feedback:</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{task.submission.feedback}</p>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {tasks.length === 0 && (
        <div className="text-center py-12 bg-white dark:bg-dark-200 rounded-xl">
          <FileText className="w-12 h-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-500 dark:text-gray-400">No tasks found</p>
        </div>
      )}

      {/* Submit Modal */}
      {showSubmitModal && selectedTask && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-dark-200 rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-dark-100">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Submit Task</h2>
                <p className="text-sm text-gray-500">{selectedTask.title}</p>
              </div>
              <button onClick={() => setShowSubmitModal(false)} className="text-gray-500 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Your Answer
                </label>
                <textarea
                  value={submission.content}
                  onChange={(e) => setSubmission({ ...submission, content: e.target.value })}
                  rows={5}
                  placeholder="Type your answer here..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-dark-100 rounded-lg bg-white dark:bg-dark-100 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Attach File (Optional)
                </label>
                <div className="border-2 border-dashed border-gray-300 dark:border-dark-100 rounded-lg p-4 text-center">
                  <input
                    type="file"
                    id="file-upload"
                    className="hidden"
                    onChange={(e) => setSubmission({ ...submission, file: e.target.files[0] })}
                  />
                  <label htmlFor="file-upload" className="cursor-pointer">
                    {submission.file ? (
                      <div className="flex items-center justify-center gap-2 text-blue-600">
                        <FileText className="w-5 h-5" />
                        <span>{submission.file.name}</span>
                      </div>
                    ) : (
                      <div className="text-gray-500">
                        <Upload className="w-8 h-8 mx-auto mb-2" />
                        <p className="text-sm">Click to upload file</p>
                        <p className="text-xs mt-1">PDF, DOC, DOCX, JPG, PNG (Max 10MB)</p>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-dark-100 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-dark-100 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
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
