import { useState, useEffect, useRef } from 'react'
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
  Users
} from 'lucide-react'

export default function TeacherStudents() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState('')
  const [showFaceModal, setShowFaceModal] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [registering, setRegistering] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)

  const { user } = useAuthStore()
  const assignedClasses = user?.assignedClasses || ['10-A', '10-B', '11-A', '11-B', '12-A', '12-B']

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
      setStudents(data.data)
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

      await api.post('/teacher/students/register-face', {
        studentId: selectedStudent._id,
        image: imageData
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

  const filteredStudents = students.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.email.toLowerCase().includes(search.toLowerCase()) ||
    s.studentId?.toLowerCase().includes(search.toLowerCase()) ||
    s.rollNumber?.toLowerCase().includes(search.toLowerCase())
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
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Students</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">View and manage students in your classes</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search students..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-dark-100 rounded-lg bg-white dark:bg-dark-200 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 dark:border-dark-100 rounded-lg bg-white dark:bg-dark-200 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Classes</option>
          {assignedClasses.map((cls) => (
            <option key={cls} value={cls}>{cls}</option>
          ))}
        </select>
      </div>

      {/* Students Table */}
      <div className="bg-white dark:bg-dark-200 rounded-xl shadow-sm border border-gray-100 dark:border-dark-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-dark-100">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Student</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Class</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Attendance</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Face</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-dark-100">
              {filteredStudents.map((student) => (
                <tr key={student._id} className="hover:bg-gray-50 dark:hover:bg-dark-100/50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                        <span className="text-green-600 dark:text-green-400 font-medium">
                          {student.name.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{student.name}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{student.studentId}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-sm rounded">
                      {student.class}
                    </span>
                    <span className="ml-2 text-sm text-gray-500">Roll: {student.rollNumber}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-16 h-2 bg-gray-200 dark:bg-dark-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            (student.attendancePercentage || 0) >= 75 ? 'bg-green-500' :
                            (student.attendancePercentage || 0) >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${student.attendancePercentage || 0}%` }}
                        />
                      </div>
                      <span className={`text-sm font-medium ${
                        (student.attendancePercentage || 0) >= 75 ? 'text-green-600' :
                        (student.attendancePercentage || 0) >= 50 ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {student.attendancePercentage || 0}%
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    {student.faceRegistered ? (
                      <span className="inline-flex items-center gap-1 text-green-600 dark:text-green-400 text-sm">
                        <CheckCircle className="w-4 h-4" />
                        Registered
                      </span>
                    ) : (
                      <button
                        onClick={() => openFaceModal(student)}
                        className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm"
                      >
                        <Camera className="w-4 h-4" />
                        Register
                      </button>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <button
                      className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      className="p-2 text-gray-500 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition"
                      title="View Progress"
                    >
                      <TrendingUp className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredStudents.length === 0 && (
          <div className="text-center py-12">
            <Users className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-500 dark:text-gray-400">No students found</p>
          </div>
        )}
      </div>

      {/* Face Registration Modal */}
      {showFaceModal && selectedStudent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-dark-200 rounded-xl w-full max-w-lg">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-dark-100">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Register Face</h2>
                <p className="text-sm text-gray-500">{selectedStudent.name} - {selectedStudent.rollNumber}</p>
              </div>
              <button onClick={closeFaceModal} className="text-gray-500 hover:text-gray-700">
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

              {success && (
                <div className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-lg text-sm">
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                  {success}
                </div>
              )}

              <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
                {cameraActive ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-gray-400">
                    <div className="text-center">
                      <Camera className="w-16 h-16 mx-auto mb-2" />
                      <p>Camera preview will appear here</p>
                    </div>
                  </div>
                )}
                <canvas ref={canvasRef} className="hidden" />
              </div>

              <div className="flex gap-3">
                {!cameraActive ? (
                  <button
                    onClick={startCamera}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                  >
                    <Camera className="w-5 h-5" />
                    Start Camera
                  </button>
                ) : (
                  <>
                    <button
                      onClick={stopCamera}
                      className="px-4 py-2 border border-gray-300 dark:border-dark-100 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-dark-100 transition"
                    >
                      Stop Camera
                    </button>
                    <button
                      onClick={registerFace}
                      disabled={registering}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
                    >
                      {registering ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Registering...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-5 h-5" />
                          Capture & Register
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>

              <p className="text-sm text-gray-500 text-center">
                Make sure the student's face is clearly visible in the camera frame before registering.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
