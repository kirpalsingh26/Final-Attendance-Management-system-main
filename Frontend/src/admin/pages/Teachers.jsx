import { useState, useEffect } from 'react'
import api from '../../services/api'
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Mail,
  Phone,
  BookOpen,
  X,
  Loader2,
  UserCheck,
  AlertCircle,
  Copy
} from 'lucide-react'

export default function Teachers() {
  const [teachers, setTeachers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingTeacher, setEditingTeacher] = useState(null)
  const [createdTeacherId, setCreatedTeacherId] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    subject: '',
    assignedClasses: [],
    teacherId: ''
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const classOptions = ['10-A', '10-B', '11-A', '11-B', '12-A', '12-B']

  useEffect(() => {
    fetchTeachers()
  }, [])

  const fetchTeachers = async () => {
    try {
      const { data } = await api.get('/admin/teachers')
      const teacherData = data.data
      setTeachers(Array.isArray(teacherData) ? teacherData : [])
    } catch (error) {
      console.error('Failed to fetch teachers:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    setCreatedTeacherId('')

    try {
      if (editingTeacher) {
        const { teacherId, ...payload } = formData
        await api.put(`/admin/teachers/${editingTeacher._id}`, payload)
        fetchTeachers()
        closeModal()
      } else {
        const payload = { ...formData }
        if (!payload.teacherId) {
          payload.teacherId = generateTeacherKey()
        }
        const response = await api.post('/admin/teachers', payload)
        const newTeacherId = response.data?.data?.teacher?.teacherId || ''
        setCreatedTeacherId(newTeacherId)
        fetchTeachers()
        setFormData({
          name: '',
          email: '',
          phone: '',
          password: '',
          subject: '',
          assignedClasses: [],
          teacherId: ''
        })
      }
    } catch (error) {
      setError(error.response?.data?.message || 'Operation failed')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this teacher?')) return

    try {
      await api.delete(`/admin/teachers/${id}`)
      fetchTeachers()
    } catch (error) {
      alert(error.response?.data?.message || 'Delete failed')
    }
  }

  const openEditModal = (teacher) => {
    setEditingTeacher(teacher)
    setFormData({
      name: teacher.name,
      email: teacher.email,
      phone: teacher.phone || '',
      password: '',
      subject: teacher.subject || '',
      assignedClasses: teacher.assignedClasses || [],
      teacherId: teacher.teacherId || ''
    })
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingTeacher(null)
    setCreatedTeacherId('')
    setFormData({
      name: '',
      email: '',
      phone: '',
      password: '',
      subject: '',
      assignedClasses: [],
      teacherId: ''
    })
    setError('')
  }

  const generateTeacherKey = () => {
    const random = Math.random().toString(36).substring(2, 6).toUpperCase()
    const key = `TCH-${Date.now().toString(36).toUpperCase()}-${random}`
    setFormData(prev => ({ ...prev, teacherId: key }))
    return key
  }

  const toggleClass = (cls) => {
    setFormData(prev => ({
      ...prev,
      assignedClasses: prev.assignedClasses.includes(cls)
        ? prev.assignedClasses.filter(c => c !== cls)
        : [...prev.assignedClasses, cls]
    }))
  }

  const filteredTeachers = (Array.isArray(teachers) ? teachers : []).filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    t.email.toLowerCase().includes(search.toLowerCase()) ||
    t.teacherId?.toLowerCase().includes(search.toLowerCase())
  )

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
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Teachers</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Manage teacher accounts</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <Plus className="w-5 h-5" />
          Add Teacher
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search teachers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-dark-100 rounded-lg bg-white dark:bg-dark-200 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Teachers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTeachers.map((teacher) => (
          <div
            key={teacher._id}
            className="bg-white dark:bg-dark-200 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-dark-100"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 dark:text-blue-400 font-medium text-lg">
                    {teacher.name.charAt(0)}
                  </span>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">{teacher.name}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{teacher.teacherId}</p>
                </div>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => openEditModal(teacher)}
                  className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(teacher._id)}
                  className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                <Mail className="w-4 h-4" />
                <span className="truncate">{teacher.email}</span>
              </div>
              {teacher.phone && (
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                  <Phone className="w-4 h-4" />
                  <span>{teacher.phone}</span>
                </div>
              )}
              {teacher.subject && (
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                  <BookOpen className="w-4 h-4" />
                  <span>{teacher.subject}</span>
                </div>
              )}
            </div>

            {teacher.assignedClasses?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1">
                {teacher.assignedClasses.map((cls) => (
                  <span
                    key={cls}
                    className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded"
                  >
                    {cls}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {filteredTeachers.length === 0 && (
        <div className="text-center py-12">
          <UserCheck className="w-12 h-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-500 dark:text-gray-400">No teachers found</p>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-ink/20">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                {editingTeacher ? 'Edit Teacher' : 'Add Teacher'}
              </h2>
              <button onClick={closeModal} className="text-gray-500 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {createdTeacherId && !editingTeacher && (
                <div className="flex items-center justify-between gap-3 p-3 bg-green-50 text-green-700 rounded-lg text-sm border border-green-200">
                  <div>
                    <p className="font-semibold">Teacher Verification Key</p>
                    <p className="font-mono text-xs mt-1">{createdTeacherId}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(createdTeacherId)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-green-300 text-green-700 hover:bg-green-100"
                  >
                    <Copy className="w-4 h-4" />
                    Copy
                  </button>
                </div>
              )}
              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 text-red-600 rounded-lg text-sm border border-red-200">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              {!editingTeacher && (
                <div className="space-y-2">
                  <label className="label">Teacher Unique Key</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={formData.teacherId}
                      readOnly
                      className="input font-mono"
                      placeholder="Click generate to create"
                    />
                    <button
                      type="button"
                      onClick={generateTeacherKey}
                      className="btn btn-secondary"
                    >
                      Generate
                    </button>
                  </div>
                  <p className="text-xs text-ink/60">Share this key with the teacher for verification.</p>
                </div>
              )}

              <div>
                <label className="label">Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="input"
                />
              </div>

              <div>
                <label className="label">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="input"
                />
              </div>

              <div>
                <label className="label">Phone</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="input"
                />
              </div>

              <div>
                <label className="label">
                  Password {editingTeacher && '(leave blank to keep current)'}
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required={!editingTeacher}
                  minLength={6}
                  className="input"
                />
              </div>

              <div>
                <label className="label">Subject</label>
                <input
                  type="text"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="input"
                />
              </div>

              <div>
                <label className="label">Assigned Classes</label>
                <div className="flex flex-wrap gap-2">
                  {classOptions.map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => toggleClass(cls)}
                      className={`btn ${
                        formData.assignedClasses.includes(cls)
                          ? 'btn-primary'
                          : 'bg-paper text-ink hover:bg-primary-100'
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 btn"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 btn btn-primary disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingTeacher ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
