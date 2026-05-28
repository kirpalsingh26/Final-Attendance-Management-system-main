import { useState, useEffect, useRef, useCallback } from 'react'
import api from '../../services/api'
import { useAuthStore } from '../../stores/authStore'
import {
  Camera,
  Play,
  Square,
  CheckCircle,
  XCircle,
  Clock,
  Users,
  AlertCircle,
  Loader2,
  RefreshCw,
  Scan
} from 'lucide-react'

export default function Attendance() {
  const [selectedClass, setSelectedClass] = useState('')
  const [students, setStudents] = useState([])
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(false)
  const [recognizing, setRecognizing] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [recognizedStudent, setRecognizedStudent] = useState(null)
  const [error, setError] = useState('')
  
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  
  const { user } = useAuthStore()
  const assignedClasses = user?.assignedClasses || ['10-A', '10-B', '11-A', '11-B', '12-A', '12-B']

  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [])

  useEffect(() => {
    if (selectedClass) {
      fetchStudents()
    }
  }, [selectedClass])

  const fetchStudents = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/teacher/students', { params: { class: selectedClass } })
      setStudents(data.data.map(s => ({ ...s, status: null })))
    } catch (error) {
      console.error('Failed to fetch students:', error)
    } finally {
      setLoading(false)
    }
  }

  const startSession = async () => {
    if (!selectedClass) {
      setError('Please select a class first')
      return
    }

    try {
      const { data } = await api.post('/teacher/attendance/start', { class: selectedClass })
      setSession(data.data)
      setError('')
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to start session')
    }
  }

  const endSession = async () => {
    if (!session) return

    try {
      await api.post(`/teacher/attendance/${session._id}/end`, {
        records: students.map(s => ({
          student: s._id,
          status: s.status || 'absent'
        }))
      })
      setSession(null)
      setStudents(students.map(s => ({ ...s, status: null })))
      stopCamera()
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to end session')
    }
  }

  const markAttendance = async (studentId, status) => {
    if (!session) return

    try {
      await api.post(`/teacher/attendance/${session._id}/mark`, {
        studentId,
        status,
        method: 'manual'
      })
      
      setStudents(students.map(s => 
        s._id === studentId ? { ...s, status } : s
      ))
    } catch (error) {
      console.error('Failed to mark attendance:', error)
    }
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

  const captureAndRecognize = async () => {
    if (!videoRef.current || !canvasRef.current || !session) return

    setRecognizing(true)
    setRecognizedStudent(null)

    try {
      const video = videoRef.current
      const canvas = canvasRef.current
      const context = canvas.getContext('2d')
      
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      context.drawImage(video, 0, 0)
      
      const imageData = canvas.toDataURL('image/jpeg', 0.8)

      const { data } = await api.post(`/teacher/attendance/${session._id}/recognize`, {
        image: imageData,
        class: selectedClass
      })

      if (data.success && data.data.student) {
        const student = data.data.student
        setRecognizedStudent(student)
        
        // Auto mark as present
        setStudents(students.map(s => 
          s._id === student._id ? { ...s, status: 'present' } : s
        ))

        // Clear after 3 seconds
        setTimeout(() => setRecognizedStudent(null), 3000)
      } else {
        setError('No face recognized. Please try again.')
        setTimeout(() => setError(''), 3000)
      }
    } catch (error) {
      setError(error.response?.data?.message || 'Recognition failed')
      setTimeout(() => setError(''), 3000)
    } finally {
      setRecognizing(false)
    }
  }

  const stats = {
    total: students.length,
    present: students.filter(s => s.status === 'present').length,
    absent: students.filter(s => s.status === 'absent').length,
    late: students.filter(s => s.status === 'late').length,
    unmarked: students.filter(s => !s.status).length
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Take Attendance</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Mark attendance using face recognition or manually</p>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-4 py-3 rounded-lg flex items-center gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Class Selection & Session Control */}
      <div className="bg-white dark:bg-dark-200 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-dark-100">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Select Class</label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              disabled={!!session}
              className="w-full px-4 py-2 border border-gray-300 dark:border-dark-100 rounded-lg bg-white dark:bg-dark-100 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            >
              <option value="">Select a class</option>
              {assignedClasses.map((cls) => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>
          </div>

          <div className="flex gap-3">
            {!session ? (
              <button
                onClick={startSession}
                disabled={!selectedClass}
                className="inline-flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
              >
                <Play className="w-5 h-5" />
                Start Session
              </button>
            ) : (
              <button
                onClick={endSession}
                className="inline-flex items-center gap-2 px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
              >
                <Square className="w-5 h-5" />
                End Session
              </button>
            )}
          </div>
        </div>

        {session && (
          <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <p className="text-green-800 dark:text-green-300">
              <span className="font-semibold">Session Active:</span> {selectedClass} | Started at {new Date(session.startTime).toLocaleTimeString()}
            </p>
          </div>
        )}
      </div>

      {session && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-white dark:bg-dark-200 rounded-xl p-4 shadow-sm border border-gray-100 dark:border-dark-100 text-center">
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
              <p className="text-sm text-gray-500">Total</p>
            </div>
            <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-green-600">{stats.present}</p>
              <p className="text-sm text-green-700 dark:text-green-400">Present</p>
            </div>
            <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-red-600">{stats.absent}</p>
              <p className="text-sm text-red-700 dark:text-red-400">Absent</p>
            </div>
            <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-yellow-600">{stats.late}</p>
              <p className="text-sm text-yellow-700 dark:text-yellow-400">Late</p>
            </div>
            <div className="bg-gray-50 dark:bg-dark-100 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-gray-600 dark:text-gray-400">{stats.unmarked}</p>
              <p className="text-sm text-gray-500">Unmarked</p>
            </div>
          </div>

          {/* Face Recognition Section */}
          <div className="bg-white dark:bg-dark-200 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-dark-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Camera className="w-5 h-5" />
                Face Recognition
              </h2>
              {!cameraActive ? (
                <button
                  onClick={startCamera}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  <Camera className="w-4 h-4" />
                  Start Camera
                </button>
              ) : (
                <button
                  onClick={stopCamera}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition"
                >
                  Stop Camera
                </button>
              )}
            </div>

            {cameraActive && (
              <div className="space-y-4">
                <div className="relative aspect-video max-w-2xl mx-auto bg-black rounded-lg overflow-hidden">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <canvas ref={canvasRef} className="hidden" />
                  
                  {/* Recognition overlay */}
                  {recognizing && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <div className="text-center text-white">
                        <Loader2 className="w-12 h-12 mx-auto animate-spin mb-2" />
                        <p>Recognizing...</p>
                      </div>
                    </div>
                  )}

                  {/* Recognized student overlay */}
                  {recognizedStudent && (
                    <div className="absolute bottom-4 left-4 right-4 bg-green-600 text-white p-4 rounded-lg animate-fade-in">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="w-8 h-8" />
                        <div>
                          <p className="font-semibold">{recognizedStudent.name}</p>
                          <p className="text-sm">Roll: {recognizedStudent.rollNumber} | Marked Present</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-center">
                  <button
                    onClick={captureAndRecognize}
                    disabled={recognizing}
                    className="inline-flex items-center gap-2 px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    {recognizing ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Recognizing...
                      </>
                    ) : (
                      <>
                        <Scan className="w-5 h-5" />
                        Capture & Recognize
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {!cameraActive && (
              <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                <Camera className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p>Click "Start Camera" to use face recognition</p>
                <p className="text-sm mt-1">Or mark attendance manually below</p>
              </div>
            )}
          </div>

          {/* Students List */}
          <div className="bg-white dark:bg-dark-200 rounded-xl shadow-sm border border-gray-100 dark:border-dark-100 overflow-hidden">
            <div className="p-4 border-b border-gray-200 dark:border-dark-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Students</h2>
              <button
                onClick={fetchStudents}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-dark-100 rounded-lg transition"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 dark:bg-dark-100">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Student</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Roll No</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Face</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-dark-100">
                    {students.map((student) => (
                      <tr key={student._id} className={`hover:bg-gray-50 dark:hover:bg-dark-100/50 ${
                        student.status === 'present' ? 'bg-green-50/50 dark:bg-green-900/10' : 
                        student.status === 'absent' ? 'bg-red-50/50 dark:bg-red-900/10' : ''
                      }`}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                              <span className="text-blue-600 dark:text-blue-400 font-medium">
                                {student.name.charAt(0)}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium text-gray-900 dark:text-white">{student.name}</p>
                              <p className="text-sm text-gray-500">{student.studentId}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-gray-600 dark:text-gray-400">
                          {student.rollNumber}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {student.faceRegistered ? (
                            <span className="text-green-600 dark:text-green-400 text-sm">Registered</span>
                          ) : (
                            <span className="text-gray-400 text-sm">Not registered</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {student.status === 'present' && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 text-sm rounded">
                              <CheckCircle className="w-3 h-3" /> Present
                            </span>
                          )}
                          {student.status === 'absent' && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-sm rounded">
                              <XCircle className="w-3 h-3" /> Absent
                            </span>
                          )}
                          {student.status === 'late' && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400 text-sm rounded">
                              <Clock className="w-3 h-3" /> Late
                            </span>
                          )}
                          {!student.status && (
                            <span className="text-gray-400 text-sm">Not marked</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => markAttendance(student._id, 'present')}
                              className={`p-2 rounded-lg transition ${student.status === 'present' ? 'bg-green-600 text-white' : 'text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20'}`}
                              title="Mark Present"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => markAttendance(student._id, 'late')}
                              className={`p-2 rounded-lg transition ${student.status === 'late' ? 'bg-yellow-600 text-white' : 'text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20'}`}
                              title="Mark Late"
                            >
                              <Clock className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => markAttendance(student._id, 'absent')}
                              className={`p-2 rounded-lg transition ${student.status === 'absent' ? 'bg-red-600 text-white' : 'text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20'}`}
                              title="Mark Absent"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!loading && students.length === 0 && (
              <div className="text-center py-12">
                <Users className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <p className="text-gray-500 dark:text-gray-400">No students in this class</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
