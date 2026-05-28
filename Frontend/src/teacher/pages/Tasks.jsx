import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuthStore } from '../../stores/authStore'
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Calendar,
  Clock,
  Users,
  X,
  Loader2,
  AlertCircle,
  FileText,
  CheckCircle,
  Eye
} from 'lucide-react'

export default function Tasks() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [showSubmissionsModal, setShowSubmissionsModal] = useState(false)
  const [selectedTask, setSelectedTask] = useState(null)
  const [submissions, setSubmissions] = useState([])
  const [editingTask, setEditingTask] = useState(null)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    class: '',
    dueDate: '',
    maxMarks: 100
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const { user } = useAuthStore()
  const assignedClasses = user?.assignedClasses || ['10-A', '10-B', '11-A', '11-B', '12-A', '12-B']

  useEffect(() => {
    fetchTasks()
  }, [classFilter])

  const fetchTasks = async () => {
    try {
      const params = classFilter ? { class: classFilter } : {}
      const { data } = await api.get('/teacher/tasks', { params })
      const taskData = data?.data?.tasks || data?.data || []
      const normalized = Array.isArray(taskData)
        ? taskData.map((t) => ({ ...t, class: t.class || t.assignedClass || '' }))
        : []
      setTasks(normalized)
    } catch (error) {
      console.error('Failed to fetch tasks:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const payload = {
        title: formData.title,
        description: formData.description,
        dueDate: formData.dueDate,
        maxMarks: formData.maxMarks,
        assignedClass: formData.class,
        assignmentType: 'class',
        subject: user?.subjects?.[0] || 'General'
      }

      if (editingTask) {
        await api.put(`/teacher/tasks/${editingTask._id}`, payload)
      } else {
        await api.post('/teacher/tasks', payload)
      }
      fetchTasks()
      closeModal()
    } catch (error) {
      setError(error.response?.data?.message || 'Operation failed')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this task?')) return

    try {
      await api.delete(`/teacher/tasks/${id}`)
      fetchTasks()
    } catch (error) {
      alert(error.response?.data?.message || 'Delete failed')
    }
  }

  const viewSubmissions = async (task) => {
    setSelectedTask(task)
    try {
      const { data } = await api.get(`/teacher/tasks/${task._id}/submissions`)
      setSubmissions(data?.data?.submissions || data?.data || [])
      setShowSubmissionsModal(true)
    } catch (error) {
      alert('Failed to fetch submissions')
    }
  }

  const gradeSubmission = async (submissionId, marks, feedback) => {
    try {
      await api.put(`/teacher/submissions/${submissionId}/grade`, { marks, feedback })
      // Refresh submissions
      const { data } = await api.get(`/teacher/tasks/${selectedTask._id}/submissions`)
      setSubmissions(data.data)
    } catch (error) {
      alert('Failed to grade submission')
    }
  }

  const openEditModal = (task) => {
    setEditingTask(task)
    setFormData({
      title: task.title,
      description: task.description || '',
      class: task.class,
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '',
      maxMarks: task.maxMarks || 100
    })
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingTask(null)
    setFormData({
      title: '',
      description: '',
      class: '',
      dueDate: '',
      maxMarks: 100
    })
    setError('')
  }

  const filteredTasks = (Array.isArray(tasks) ? tasks : []).filter(t =>
    t.title.toLowerCase().includes(search.toLowerCase())
  )

  const getStatusBadge = (task) => {
    const now = new Date()
    const dueDate = new Date(task.dueDate)
    if (dueDate < now) return <span className="badge badge-red">Overdue</span>
    const daysLeft = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24))
    if (daysLeft <= 2) return <span className="badge badge-yellow">Due Soon</span>
    return <span className="badge badge-green">Active</span>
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
          <h1 className="page-title">Tasks</h1>
          <p className="page-subtitle">Create and manage assignments</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          <Plus className="w-4 h-4" />
          Create Task
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink/40" />
          <input
            type="text"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9"
          />
        </div>
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="input sm:w-40"
        >
          <option value="">All Classes</option>
          {assignedClasses.map((cls) => (
            <option key={cls} value={cls}>{cls}</option>
          ))}
        </select>
      </div>

      {/* Tasks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTasks.map((task) => (
          <div key={task._id} className="card-hover p-5 flex flex-col">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <h3 className="font-semibold text-ink truncate">{task.title}</h3>
                  {getStatusBadge(task)}
                </div>
                <span className="badge badge-blue text-[11px]">{task.class}</span>
              </div>
              <div className="flex gap-0.5 ml-2 flex-shrink-0">
                <button onClick={() => openEditModal(task)}
                  className="p-1.5 text-ink/50 hover:text-secondary-700 hover:bg-secondary-100 rounded-lg transition">
                  <Edit className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => handleDelete(task._id)}
                  className="p-1.5 text-ink/50 hover:text-red-600 hover:bg-red-50 rounded-lg transition">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {task.description && (
              <p className="text-sm text-ink/60 mb-3 line-clamp-2 flex-1">{task.description}</p>
            )}

            <div className="space-y-1.5 text-xs text-ink/60 mt-auto">
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Due: {new Date(task.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              </div>
              <div className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Max Marks: {task.maxMarks}</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{task.submissionCount || 0} submissions</span>
              </div>
            </div>

            <button onClick={() => viewSubmissions(task)}
              className="w-full mt-4 btn btn-sm justify-center gap-1.5 text-xs">
              <Eye className="w-3.5 h-3.5" />
              View Submissions
            </button>
          </div>
        ))}
      </div>

      {filteredTasks.length === 0 && (
        <div className="empty-state">
          <FileText className="w-10 h-10 mb-3" />
          <p className="text-sm font-medium">No tasks found</p>
          <p className="text-xs mt-1">Create your first task to get started</p>
        </div>
      )}

      {/* Create/Edit Task Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-ink/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-ink/15">
              <h2 className="font-semibold text-ink">{editingTask ? 'Edit Task' : 'Create Task'}</h2>
              <button onClick={closeModal} className="btn-ghost p-1.5 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </div>
              )}
              <div>
                <label className="label">Title</label>
                <input type="text" value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required className="input" placeholder="Task title" />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3} className="input" placeholder="Describe the task..." />
              </div>
              <div>
                <label className="label">Class</label>
                <select value={formData.class}
                  onChange={(e) => setFormData({ ...formData, class: e.target.value })}
                  required className="input">
                  <option value="">Select Class</option>
                  {assignedClasses.map((cls) => <option key={cls} value={cls}>{cls}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Due Date</label>
                  <input type="date" value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    required className="input" />
                </div>
                <div>
                  <label className="label">Max Marks</label>
                  <input type="number" value={formData.maxMarks}
                    onChange={(e) => setFormData({ ...formData, maxMarks: parseInt(e.target.value) })}
                    required min={1} className="input" />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={closeModal} className="flex-1 btn">Cancel</button>
                <button type="submit" disabled={submitting}
                  className="flex-1 btn btn-primary">
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingTask ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submissions Modal */}
      {showSubmissionsModal && selectedTask && (
        <div className="fixed inset-0 bg-ink/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-ink/15">
              <div>
                <h2 className="font-semibold text-ink">Submissions</h2>
                <p className="text-xs text-ink/55 mt-0.5">{selectedTask.title}</p>
              </div>
              <button onClick={() => setShowSubmissionsModal(false)} className="btn-ghost p-1.5 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5">
              {submissions.length > 0 ? (
                <div className="space-y-3">
                  {submissions.map((sub) => (
                    <div key={sub._id} className="p-4 bg-primary-50/60 rounded-xl border border-ink/10">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-ink text-sm">{sub.student?.name}</p>
                          <p className="text-[11px] text-ink/55">{sub.student?.rollNumber} · {sub.student?.class}</p>
                          <p className="text-[11px] text-ink/40 mt-0.5">
                            {new Date(sub.submittedAt).toLocaleString('en-IN')}
                          </p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          {sub.marks !== undefined ? (
                            <span className="badge badge-green">{sub.marks}/{selectedTask.maxMarks}</span>
                          ) : (
                            <span className="badge badge-yellow">Pending</span>
                          )}
                        </div>
                      </div>
                      {sub.content && (
                        <p className="mt-2 text-sm text-ink/70 p-2.5 bg-paper rounded-lg border border-ink/10">
                          {sub.content}
                        </p>
                      )}
                      {sub.file && (
                        <a href={sub.file} target="_blank" rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 mt-2 text-sm text-secondary-700 hover:underline">
                          <FileText className="w-3.5 h-3.5" /> View Attachment
                        </a>
                      )}
                      {sub.marks === undefined && (
                        <div className="mt-3 flex items-center gap-2">
                          <input type="number" placeholder="Marks" max={selectedTask.maxMarks} min={0}
                            className="input w-24 py-1.5 text-sm"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') gradeSubmission(sub._id, parseInt(e.target.value), '')
                            }} />
                          <span className="text-sm text-ink/50">/ {selectedTask.maxMarks}</span>
                          <span className="text-xs text-ink/40">Press Enter to grade</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <FileText className="w-10 h-10 mb-3" />
                  <p className="text-sm font-medium">No submissions yet</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}