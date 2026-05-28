import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import Cropper from 'react-easy-crop'
import api from '../../services/api'
import { useAuthStore } from '../../stores/authStore'
import {
  Search,
  Camera,
  Eye,
  TrendingUp,
  X,
  Loader2,
  AlertCircle,
  CheckCircle,
  Users,
  Plus,
  Upload,
  Phone,
  Mail,
  Hash,
  BookOpen,
  ShieldCheck,
  ShieldAlert,
  Copy,
  GraduationCap,
  BarChart3,
  KeyRound,
  MoreVertical,
  Trash2
} from 'lucide-react'

export default function TeacherStudents() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [addForm, setAddForm] = useState({
    name: '',
    class: '',
    rollNumber: '',
    phone: '',
    email: '',
    avatar: ''
  })
  const [showCropModal, setShowCropModal] = useState(false)
  const [rawPhoto, setRawPhoto] = useState('')
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null)
  const [photoError, setPhotoError] = useState('')
  const [addError, setAddError] = useState('')
  const [adding, setAdding] = useState(false)
  const [showFaceModal, setShowFaceModal] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [detailStudent, setDetailStudent] = useState(null)
  const [registering, setRegistering] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [newStudentCreds, setNewStudentCreds] = useState(null)
  const [openMenuId, setOpenMenuId] = useState(null)
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 })

  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const photoInputRef = useRef(null)

  const { user } = useAuthStore()
  const assignedClasses = user?.assignedClasses || ['10-A', '10-B', '11-A', '11-B', '12-A', '12-B']
  const navigate = useNavigate()

  useEffect(() => {
    fetchStudents()
  }, [classFilter])

  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [])

  const fetchStudents = async () => {
    setLoading(true)
    try {
      const params = classFilter ? { class: classFilter } : {}
      const { data } = await api.get('/teacher/students', { params })
      const studentData = data?.data?.students ?? data?.data
      setStudents(Array.isArray(studentData) ? studentData : [])
    } catch (error) {
      console.error('Failed to fetch students:', error)
    } finally {
      setLoading(false)
    }
  }

  const openFaceModal = (student) => {
    setSelectedStudent(student)
    setError('')
    setSuccess('')
    setShowFaceModal(true)
  }

  const closeFaceModal = () => {
    stopCamera()
    setShowFaceModal(false)
    setSelectedStudent(null)
  }

  const openDetailModal = (student) => {
    setDetailStudent(student)
    setShowDetailModal(true)
  }

  const closeDetailModal = () => {
    setShowDetailModal(false)
    setDetailStudent(null)
    setNewStudentCreds(null)
  }

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 }
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
      setCameraActive(true)
      setError('')
    } catch (error) {
      setError('Failed to access camera. Please ensure camera permissions are granted.')
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    setCameraActive(false)
  }

  const registerFace = async () => {
    if (!videoRef.current || !canvasRef.current || !selectedStudent) return

    setRegistering(true)
    setError('')
    setSuccess('')

    try {
      const video = videoRef.current
      const canvas = canvasRef.current
      const context = canvas.getContext('2d')

      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      context.drawImage(video, 0, 0)

      const imageData = canvas.toDataURL('image/jpeg', 0.8)

      await api.post(`/teacher/students/${selectedStudent._id}/register-face`, {
        photo: imageData
      })

      setSuccess('Face registered successfully!')

      // Update student in list
      setStudents(students.map(s =>
        s._id === selectedStudent._id ? { ...s, faceRegistered: true } : s
      ))

      // Close modal after 2 seconds
      setTimeout(() => {
        closeFaceModal()
      }, 2000)
    } catch (error) {
      setError(error.response?.data?.message || 'Face registration failed')
    } finally {
      setRegistering(false)
    }
  }

  const handleDelete = async (studentId) => {
    if (!window.confirm('Delete this student? This cannot be undone.')) return
    try {
      await api.delete(`/teacher/students/${studentId}`)
      setStudents(prev => prev.filter(s => s._id !== studentId))
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete student')
    } finally {
      setOpenMenuId(null)
    }
  }

  const filteredStudents = (Array.isArray(students) ? students : []).filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.email?.toLowerCase() || '').includes(search.toLowerCase()) ||
    s.studentId?.toLowerCase().includes(search.toLowerCase()) ||
    s.rollNumber?.toLowerCase().includes(search.toLowerCase())
  )

  const generateRollNumber = () => {
    const roll = Math.floor(1000 + Math.random() * 9000).toString()
    setAddForm(prev => ({ ...prev, rollNumber: roll }))
    return roll
  }

  const handleAddChange = (e) => {
    const { name, value } = e.target
    setAddForm(prev => ({ ...prev, [name]: value }))
    setAddError('')
  }

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setRawPhoto(reader.result)
      setCrop({ x: 0, y: 0 })
      setZoom(1)
      setCroppedAreaPixels(null)
      setPhotoError('')
      setShowCropModal(true)
    }
    reader.readAsDataURL(file)
  }

  const createImage = (url) => new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', (err) => reject(err))
    image.setAttribute('crossOrigin', 'anonymous')
    image.src = url
  })

  const getCroppedImage = async (imageSrc, pixelCrop) => {
    const image = await createImage(imageSrc)
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')

    canvas.width = pixelCrop.width
    canvas.height = pixelCrop.height

    ctx.drawImage(
      image,
      pixelCrop.x,
      pixelCrop.y,
      pixelCrop.width,
      pixelCrop.height,
      0,
      0,
      pixelCrop.width,
      pixelCrop.height
    )

    return canvas.toDataURL('image/jpeg', 0.9)
  }

  const onCropComplete = (_, croppedPixels) => {
    setCroppedAreaPixels(croppedPixels)
  }

  const closeCropModal = () => {
    setShowCropModal(false)
    setRawPhoto('')
    setCroppedAreaPixels(null)
    setPhotoError('')
  }

  const applyCroppedPhoto = async () => {
    if (!rawPhoto || !croppedAreaPixels) return
    try {
      const cropped = await getCroppedImage(rawPhoto, croppedAreaPixels)
      setAddForm(prev => ({ ...prev, avatar: cropped }))
      closeCropModal()
    } catch (error) {
      setPhotoError('Failed to crop image. Please try another photo.')
    }
  }

  const openPhotoPicker = () => {
    if (photoInputRef.current) {
      photoInputRef.current.value = ''
      photoInputRef.current.click()
    }
  }

  const openCropperFromCurrent = () => {
    if (!addForm.avatar) return
    setRawPhoto(addForm.avatar)
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCroppedAreaPixels(null)
    setPhotoError('')
    setShowCropModal(true)
  }

  const openAddModal = () => {
    setAddForm({
      name: '',
      class: assignedClasses?.[0] || '',
      section: '',
      rollNumber: '',
      phone: '',
      avatar: ''
    })
    setAddError('')
    setShowAddModal(true)
    generateRollNumber()
  }

  const closeAddModal = () => {
    setShowAddModal(false)
    setAddError('')
    closeCropModal()
  }

  const handleAddStudent = async (e) => {
    e.preventDefault()
    setAddError('')

    if (!addForm.name || !addForm.class) {
      setAddError('Name and class are required')
      return
    }

    const roll = addForm.rollNumber || generateRollNumber()

    setAdding(true)
    try {
      const response = await api.post('/teacher/students', {
        name: addForm.name,
        class: addForm.class,
        section: addForm.section,
        rollNumber: roll,
        phone: addForm.phone,
        avatar: addForm.avatar
      })
      const createdStudent = response?.data?.data?.student
      const creds = response?.data?.data?.loginCredentials
      if (createdStudent) {
        setStudents(prev => [createdStudent, ...(Array.isArray(prev) ? prev : [])])
        closeAddModal()
        // Open detail modal with credentials
        setNewStudentCreds(creds)
        setDetailStudent(createdStudent)
        setShowDetailModal(true)
      }
      setSearch('')
      setClassFilter('')
      fetchStudents()
    } catch (error) {
      setAddError(error.response?.data?.message || 'Failed to add student')
    } finally {
      setAdding(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 gap-3 text-ink/50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ink/40"></div>
        <span className="text-sm">Loading students…</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-200 border border-ink/30 shadow-[2px_2px_0_0_rgba(31,41,55,0.25)] flex items-center justify-center">
            <Users className="w-5 h-5 text-ink" />
          </div>
          <div>
            <h1 className="text-2xl font-display text-ink">Students</h1>
            <p className="text-sm text-ink/60 mt-0.5">Manage students in your assigned classes</p>
          </div>
        </div>
        <button
          onClick={openAddModal}
          className="btn btn-primary gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Student
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink/40" />
          <input
            type="text"
            placeholder="Search by name, ID, roll…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9"
          />
        </div>
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="input sm:w-44"
        >
          <option value="">All Classes</option>
          {assignedClasses.map((cls) => (
            <option key={cls} value={cls}>{cls}</option>
          ))}
        </select>
      </div>

      {/* Students Table */}
      <div className="card overflow-hidden">
        <div className="px-5 py-3 border-b border-ink/15 bg-primary-50/50 flex items-center justify-between">
          <span className="text-sm font-semibold text-ink">{filteredStudents.length} student{filteredStudents.length !== 1 ? 's' : ''}</span>
          <span className="text-xs text-ink/50">{classFilter || 'All classes'}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-primary-100/60 border-b border-ink/15">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-semibold text-ink/60 uppercase tracking-wider">Student</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-ink/60 uppercase tracking-wider">Class</th>
                <th className="px-5 py-3 text-center text-xs font-semibold text-ink/60 uppercase tracking-wider">Attendance</th>
                <th className="px-5 py-3 text-center text-xs font-semibold text-ink/60 uppercase tracking-wider">Face</th>
                <th className="px-5 py-3 text-center text-xs font-semibold text-ink/60 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {filteredStudents.map((student) => (
                <tr key={student._id} className="hover:bg-primary-50/40 transition-colors">
                  <td className="px-5 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-primary-200 border border-ink/30 flex items-center justify-center font-display text-sm text-ink flex-shrink-0 overflow-hidden">
                        {student.avatar
                          ? <img src={student.avatar} alt={student.name} className="w-full h-full object-cover" />
                          : student.name.charAt(0)
                        }
                      </div>
                      <div>
                        <p className="font-semibold text-ink">{student.name}</p>
                        <p className="text-xs text-ink/50">{student.studentId}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <span className="px-2 py-0.5 bg-primary-200 border border-ink/20 text-ink text-xs font-semibold rounded-full">
                      {student.class}
                    </span>
                    <span className="ml-2 text-xs text-ink/50">Roll: {student.rollNumber}</span>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap text-center">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-16 h-2 bg-ink/10 rounded-full overflow-hidden border border-ink/20">
                        <div
                          className={`h-full rounded-full ${
                            (student.attendancePercentage || 0) >= 75 ? 'bg-green-500' :
                            (student.attendancePercentage || 0) >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${student.attendancePercentage || 0}%` }}
                        />
                      </div>
                      <span className={`text-xs font-semibold ${
                        (student.attendancePercentage || 0) >= 75 ? 'text-green-700' :
                        (student.attendancePercentage || 0) >= 50 ? 'text-yellow-700' : 'text-red-700'
                      }`}>
                        {student.attendancePercentage || 0}%
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap text-center">
                    {student.faceRegistered ? (
                      <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 bg-green-100 border border-green-400 text-green-700 rounded-full">
                        <CheckCircle className="w-3 h-3" /> Registered
                      </span>
                    ) : (
                      <button
                        onClick={() => openFaceModal(student)}
                        className="inline-flex items-center gap-1 text-xs px-2 py-0.5 border border-blue-400 text-blue-700 hover:bg-blue-50 rounded-full transition"
                      >
                        <Camera className="w-3 h-3" /> Register
                      </button>
                    )}
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap text-center">
                    <div className="relative flex items-center justify-center gap-1">
                      <button
                        onClick={() => openDetailModal(student)}
                        className="p-1.5 rounded-lg border border-ink/20 text-ink/60 hover:bg-primary-100 hover:text-ink transition"
                        title="Quick View"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => navigate(`/teacher/students/${student._id}`)}
                        className="p-1.5 rounded-lg border border-ink/20 text-ink/60 hover:bg-primary-100 hover:text-ink transition"
                        title="Full Profile & Analytics"
                      >
                        <TrendingUp className="w-4 h-4" />
                      </button>
                      {/* 3-dot menu */}
                      <button
                        onClick={(e) => {
                          if (openMenuId === student._id) { setOpenMenuId(null); return }
                          const rect = e.currentTarget.getBoundingClientRect()
                          const menuWidth = 160
                          const menuHeight = 172
                          const spaceBelow = window.innerHeight - rect.bottom
                          const top = spaceBelow >= menuHeight
                            ? rect.bottom + 4
                            : rect.top - menuHeight - 4
                          const rawLeft = rect.right - menuWidth
                          const left = Math.max(8, Math.min(rawLeft, window.innerWidth - menuWidth - 8))
                          setMenuPos({ top, left })
                          setOpenMenuId(student._id)
                        }}
                        className="p-1.5 rounded-lg border border-ink/20 text-ink/60 hover:bg-primary-100 hover:text-ink transition"
                        title="More options"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                      {openMenuId === student._id && (
                        <>
                          {/* backdrop to close */}
                          <div className="fixed inset-0 z-10" onClick={() => setOpenMenuId(null)} />
                          <div className="fixed z-20 w-40 card shadow-lg py-1 border border-ink/20" style={{ top: menuPos.top, left: menuPos.left }}>
                            <button
                              onClick={() => { openDetailModal(student); setOpenMenuId(null) }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-ink hover:bg-primary-50 transition"
                            >
                              <Eye className="w-4 h-4 text-ink/50" /> Quick View
                            </button>
                            <button
                              onClick={() => { navigate(`/teacher/students/${student._id}`); setOpenMenuId(null) }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-ink hover:bg-primary-50 transition"
                            >
                              <TrendingUp className="w-4 h-4 text-ink/50" /> Full Profile
                            </button>
                            <button
                              onClick={() => { openFaceModal(student); setOpenMenuId(null) }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-ink hover:bg-primary-50 transition"
                            >
                              <Camera className="w-4 h-4 text-ink/50" /> Register Face
                            </button>
                            <div className="border-t border-ink/10 my-1" />
                            <button
                              onClick={() => handleDelete(student._id)}
                              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition"
                            >
                              <Trash2 className="w-4 h-4" /> Delete Student
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredStudents.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3 text-ink/40">
            <Users className="w-12 h-12" />
            <p className="text-sm">No students found</p>
            <button onClick={openAddModal} className="btn btn-primary gap-2 mt-1">
              <Plus className="w-4 h-4" /> Add First Student
            </button>
          </div>
        )}
      </div>

      {/* Face Registration Modal */}
      {showFaceModal && selectedStudent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b border-ink/20">
              <div>
                <h2 className="font-display text-ink">Register Face</h2>
                <p className="text-sm text-ink/60 mt-0.5">{selectedStudent.name} · {selectedStudent.rollNumber}</p>
              </div>
              <button onClick={closeFaceModal} className="text-ink/60 hover:text-ink"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-4">
              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-300 text-red-700 rounded-lg text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
                </div>
              )}
              {success && (
                <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-300 text-green-700 rounded-lg text-sm">
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />{success}
                </div>
              )}
              <div className="relative aspect-video bg-black rounded-xl overflow-hidden border-2 border-ink/30">
                <video ref={videoRef} autoPlay playsInline muted
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: cameraActive ? 'block' : 'none' }} />
                {!cameraActive && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/50">
                    <Camera className="w-12 h-12" />
                    <p className="text-sm">Camera preview</p>
                  </div>
                )}
                <canvas ref={canvasRef} className="hidden" />
              </div>
              <div className="flex gap-3">
                {!cameraActive ? (
                  <button onClick={startCamera} className="flex-1 btn btn-primary gap-2">
                    <Camera className="w-4 h-4" /> Start Camera
                  </button>
                ) : (
                  <>
                    <button onClick={stopCamera} className="btn gap-2">Stop</button>
                    <button onClick={registerFace} disabled={registering} className="flex-1 btn btn-success gap-2 disabled:opacity-50">
                      {registering ? <><Loader2 className="w-4 h-4 animate-spin" /> Registering…</> : <><CheckCircle className="w-4 h-4" /> Capture &amp; Register</>}
                    </button>
                  </>
                )}
              </div>
              <p className="text-xs text-ink/50 text-center">Ensure the student's face is clearly visible before capturing.</p>
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-ink/20">
              <h2 className="text-lg font-semibold text-ink">Add Student</h2>
              <button onClick={closeAddModal} className="text-gray-500 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddStudent} className="p-6 space-y-4">
              {addError && (
                <div className="flex items-center gap-2 p-3 bg-red-50 text-red-600 rounded-lg text-sm border border-red-200">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {addError}
                </div>
              )}

              <div>
                <label className="label">Student Photo</label>
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-full bg-primary-50 border border-ink/30 flex items-center justify-center overflow-hidden">
                    {addForm.avatar ? (
                      <img src={addForm.avatar} alt="Student" className="w-full h-full object-cover" />
                    ) : (
                      <Users className="w-6 h-6 text-ink/50" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={openPhotoPicker}
                    className="btn btn-secondary"
                  >
                    <Upload className="w-4 h-4" />
                    Upload
                  </button>
                  {addForm.avatar && (
                    <button
                      type="button"
                      onClick={openCropperFromCurrent}
                      className="btn btn-secondary"
                    >
                      Edit
                    </button>
                  )}
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoChange}
                  />
                </div>
              </div>

              <div>
                <label className="label">Name</label>
                <input
                  type="text"
                  name="name"
                  value={addForm.name}
                  onChange={handleAddChange}
                  required
                  className="input"
                />
              </div>

              <div>
                <label className="label">Class</label>
                <select
                  name="class"
                  value={addForm.class}
                  onChange={handleAddChange}
                  required
                  className="input"
                >
                  <option value="">Select class</option>
                  {assignedClasses.map((cls) => (
                    <option key={cls} value={cls}>{cls}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Section <span className="text-ink/40 font-normal">(optional)</span></label>
                <input
                  type="text"
                  name="section"
                  value={addForm.section}
                  onChange={handleAddChange}
                  placeholder="e.g. A"
                  className="input"
                />
              </div>

              <div>
                <label className="label">Roll Number</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    name="rollNumber"
                    value={addForm.rollNumber}
                    readOnly
                    className="input font-mono"
                  />
                  <button
                    type="button"
                    onClick={generateRollNumber}
                    className="btn btn-secondary"
                  >
                    Generate
                  </button>
                </div>
                <p className="text-xs text-ink/60 mt-1">4-digit auto-generated roll number.</p>
              </div>

              <div>
                <label className="label">Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  value={addForm.phone}
                  onChange={handleAddChange}
                  className="input"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeAddModal}
                  className="flex-1 btn"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="flex-1 btn btn-primary disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {adding && <Loader2 className="w-4 h-4 animate-spin" />}
                  Add Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDetailModal && detailStudent && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-2xl overflow-hidden max-h-[94vh] flex flex-col shadow-[6px_6px_0_0_rgba(31,41,55,0.4)]">

            {/* Top bar */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-ink/15 bg-primary-100">
              <p className="text-xs font-semibold text-ink/50 uppercase tracking-widest">Student Profile</p>
              <button onClick={closeDetailModal} className="w-7 h-7 rounded-lg bg-white/60 hover:bg-white border border-ink/20 flex items-center justify-center transition-colors">
                <X className="w-3.5 h-3.5 text-ink" />
              </button>
            </div>

            {/* Two-column body */}
            <div className="flex flex-col sm:flex-row overflow-hidden flex-1 min-h-0">

              {/* LEFT — identity panel */}
              <div className="sm:w-56 flex-shrink-0 bg-primary-200 border-b sm:border-b-0 sm:border-r border-ink/15 flex flex-col items-center gap-4 p-6">
                {/* Avatar */}
                <div className="relative">
                  <div className="w-24 h-24 rounded-2xl bg-primary-50 border-2 border-ink/30 shadow-[3px_3px_0_0_rgba(31,41,55,0.25)] flex items-center justify-center overflow-hidden">
                    {detailStudent.avatar
                      ? <img src={detailStudent.avatar} alt={detailStudent.name} className="w-full h-full object-cover" />
                      : <GraduationCap className="w-10 h-10 text-ink/30" />}
                  </div>
                  <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-2 border-white flex items-center justify-center ${detailStudent.faceRegistered ? 'bg-green-400' : 'bg-amber-400'}`}>
                    {detailStudent.faceRegistered ? <ShieldCheck className="w-3 h-3 text-white" /> : <ShieldAlert className="w-3 h-3 text-white" />}
                  </div>
                </div>

                {/* Name + badges */}
                <div className="text-center w-full">
                  <h2 className="font-display text-ink text-base leading-snug break-words">{detailStudent.name}</h2>
                  <p className="text-xs text-ink/50 mt-0.5">{detailStudent.studentId || '—'}</p>
                  <div className="flex flex-wrap justify-center gap-1.5 mt-2">
                    {detailStudent.class && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-ink/10 border border-ink/20 text-[11px] font-medium text-ink">
                        <BookOpen className="w-2.5 h-2.5" />
                        {detailStudent.class}{detailStudent.section ? `-${detailStudent.section}` : ''}
                      </span>
                    )}
                    {detailStudent.rollNumber && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-ink/10 border border-ink/20 text-[11px] font-medium text-ink">
                        <Hash className="w-2.5 h-2.5" />
                        Roll {detailStudent.rollNumber}
                      </span>
                    )}
                  </div>
                </div>

                {/* Attendance ring */}
                <div className="w-full bg-white/50 border border-ink/15 rounded-xl px-3 py-3 text-center">
                  <p className="text-[10px] text-ink/40 uppercase tracking-widest mb-1">Attendance</p>
                  <p className={`text-3xl font-bold ${
                    (detailStudent.attendancePercentage ?? 0) >= 75 ? 'text-green-600' :
                    (detailStudent.attendancePercentage ?? 0) >= 50 ? 'text-yellow-600' : 'text-red-500'
                  }`}>{detailStudent.attendancePercentage ?? 0}%</p>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-ink/10 overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${
                      (detailStudent.attendancePercentage ?? 0) >= 75 ? 'bg-green-500' :
                      (detailStudent.attendancePercentage ?? 0) >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                    }`} style={{ width: `${detailStudent.attendancePercentage ?? 0}%` }} />
                  </div>
                </div>

                {/* Face status pill */}
                <div className={`w-full flex items-center gap-2 rounded-xl border px-3 py-2 ${detailStudent.faceRegistered ? 'bg-green-50 border-green-300' : 'bg-amber-50 border-amber-300'}`}>
                  {detailStudent.faceRegistered
                    ? <ShieldCheck className="w-4 h-4 text-green-600 flex-shrink-0" />
                    : <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0" />}
                  <p className={`text-xs font-semibold ${detailStudent.faceRegistered ? 'text-green-700' : 'text-amber-700'}`}>
                    {detailStudent.faceRegistered ? 'Face Registered' : 'No Face Data'}
                  </p>
                </div>
              </div>

              {/* RIGHT — details panel */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5 min-w-0">

                {/* Contact */}
                <div>
                  <p className="text-[10px] font-semibold text-ink/40 uppercase tracking-widest mb-2">Contact</p>
                  <div className="space-y-2">
                    {[
                      { icon: <Mail className="w-3.5 h-3.5 text-ink/50" />, label: 'Email', value: detailStudent.email || '—', mono: false, wrap: true },
                      { icon: <Phone className="w-3.5 h-3.5 text-ink/50" />, label: 'Phone', value: detailStudent.phone || '—', mono: false },
                    ].map(row => (
                      <div key={row.label} className="flex items-center gap-3 bg-primary-50/70 border border-ink/10 rounded-xl px-3 py-2.5">
                        <div className="w-7 h-7 rounded-lg bg-primary-200 border border-ink/20 flex items-center justify-center flex-shrink-0">{row.icon}</div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] text-ink/40">{row.label}</p>
                          <p className={`text-sm font-medium text-ink ${row.wrap ? 'break-all' : 'truncate'} ${row.mono ? 'font-mono' : ''}`}>{row.value}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Login Credentials */}
                {newStudentCreds ? (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <p className="text-[10px] font-semibold text-ink/40 uppercase tracking-widest">Login Credentials</p>
                      <span className="text-[10px] bg-amber-100 text-amber-700 border border-amber-300 px-1.5 py-0.5 rounded-full">Save now</span>
                    </div>
                    <div className="bg-amber-50 border border-amber-300 rounded-xl overflow-hidden divide-y divide-amber-200">
                      {[{label: 'Email', value: newStudentCreds.email}, {label: 'Password', value: newStudentCreds.password}].map(({label, value}) => (
                        <div key={label} className="flex items-center gap-3 px-3 py-2.5">
                          <div className="w-7 h-7 rounded-lg bg-amber-200 border border-amber-300 flex items-center justify-center flex-shrink-0">
                            <KeyRound className="w-3.5 h-3.5 text-amber-700" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[10px] text-amber-600">{label}</p>
                            <p className="font-mono text-sm font-semibold text-ink select-all break-all">{value}</p>
                          </div>
                          <button type="button" onClick={() => navigator.clipboard.writeText(value)}
                            className="w-7 h-7 rounded-lg bg-amber-100 hover:bg-amber-200 border border-amber-300 flex items-center justify-center flex-shrink-0 transition-colors" title={`Copy ${label}`}>
                            <Copy className="w-3.5 h-3.5 text-amber-700" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="text-[10px] font-semibold text-ink/40 uppercase tracking-widest mb-2">Login Info</p>
                    <div className="flex items-center gap-3 bg-primary-50/70 border border-ink/10 rounded-xl px-3 py-2.5">
                      <div className="w-7 h-7 rounded-lg bg-primary-200 border border-ink/20 flex items-center justify-center flex-shrink-0">
                        <KeyRound className="w-3.5 h-3.5 text-ink/60" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] text-ink/40">Default password format</p>
                        <p className="font-mono text-sm text-ink/70">firstname_roll_section</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Quick actions */}
                <div>
                  <p className="text-[10px] font-semibold text-ink/40 uppercase tracking-widest mb-2">Actions</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => { closeDetailModal(); openFaceModal(detailStudent); }}
                      className="btn gap-1.5 text-sm">
                      <Camera className="w-4 h-4" />
                      {detailStudent.faceRegistered ? 'Update Face' : 'Register Face'}
                    </button>
                    <button type="button" onClick={() => { closeDetailModal(); navigate(`/teacher/students/${detailStudent._id}`); }}
                      className="btn btn-primary gap-1.5 text-sm">
                      <TrendingUp className="w-4 h-4" />
                      Full Stats
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end px-5 py-3 border-t border-ink/15 bg-paper">
              <button type="button" onClick={closeDetailModal} className="btn btn-secondary text-sm">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showCropModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[60] p-4">
          <div className="card w-full max-w-lg">
            <div className="flex items-center justify-between p-6 border-b border-ink/20">
              <h2 className="text-lg font-semibold text-ink">Edit Photo (1:1)</h2>
              <button onClick={closeCropModal} className="text-gray-500 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {photoError && (
                <div className="flex items-center gap-2 p-3 bg-red-50 text-red-600 rounded-lg text-sm border border-red-200">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {photoError}
                </div>
              )}

              <div className="relative w-full aspect-square bg-ink/5 border border-ink/20 rounded-xl overflow-hidden">
                {rawPhoto ? (
                  <Cropper
                    image={rawPhoto}
                    crop={crop}
                    zoom={zoom}
                    aspect={1}
                    onCropChange={setCrop}
                    onZoomChange={setZoom}
                    onCropComplete={onCropComplete}
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-ink/60">
                    No photo selected
                  </div>
                )}
              </div>

              <div>
                <label className="label">Zoom</label>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeCropModal} className="flex-1 btn">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={applyCroppedPhoto}
                  className="flex-1 btn btn-primary"
                >
                  Crop Photo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
