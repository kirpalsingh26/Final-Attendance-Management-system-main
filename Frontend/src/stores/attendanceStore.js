import { create } from 'zustand'
import api from '../services/api'

export const useAttendanceStore = create((set, get) => ({
  // Attendance session
  activeSession: null,
  sessionRecords: [],
  isSessionActive: false,
  recognizedStudents: [],

  // History
  attendanceHistory: [],
  isLoading: false,
  error: null,

  // Start attendance session
  startSession: async (classId, subject, section, period) => {
    set({ isLoading: true, error: null })
    try {
      const response = await api.post('/teacher/attendance/start-session', {
        class: classId,
        section,
        subject,
        period
      })
      
      set({
        activeSession: response.data.data.attendance,
        sessionRecords: response.data.data.attendance.records || [],
        isSessionActive: true,
        recognizedStudents: [],
        isLoading: false
      })
      
      return { success: true, session: response.data.data.attendance }
    } catch (error) {
      set({ isLoading: false, error: error.response?.data?.message })
      return { success: false, error: error.response?.data?.message }
    }
  },

  // Mark attendance (manual or face recognition)
  markAttendance: async (studentId, status, markedBy = 'manual', confidence = null) => {
    const { activeSession } = get()
    if (!activeSession) return { success: false, error: 'No active session' }

    try {
      const response = await api.post('/teacher/attendance/mark', {
        attendanceId: activeSession._id,
        studentId,
        status,
        markedBy,
        confidence
      })

      // Update local records
      set(state => ({
        sessionRecords: state.sessionRecords.map(r =>
          r.student === studentId || r.student._id === studentId
            ? { ...r, status, markedAt: new Date(), markedBy }
            : r
        )
      }))

      return { success: true }
    } catch (error) {
      return { success: false, error: error.response?.data?.message }
    }
  },

  // Process face recognition frame
  recognizeFace: async (frame) => {
    const { activeSession, recognizedStudents } = get()
    if (!activeSession) return { success: false, error: 'No active session' }

    try {
      const response = await api.post('/teacher/attendance/recognize', {
        attendanceId: activeSession._id,
        frame
      })

      if (response.data.success && response.data.data?.student) {
        const student = response.data.data.student
        
        // Add to recognized list if not already present
        if (!recognizedStudents.find(s => s.id === student.id)) {
          set(state => ({
            recognizedStudents: [...state.recognizedStudents, {
              ...student,
              confidence: response.data.data.confidence,
              recognizedAt: new Date()
            }]
          }))
        }

        // Update session records
        set(state => ({
          sessionRecords: state.sessionRecords.map(r =>
            (r.student === student.id || r.student._id === student.id)
              ? { ...r, status: 'present', markedAt: new Date(), markedBy: 'face_recognition' }
              : r
          )
        }))
      }

      return response.data
    } catch (error) {
      return { success: false, error: error.response?.data?.message }
    }
  },

  // End session
  endSession: async () => {
    const { activeSession } = get()
    if (!activeSession) return { success: false }

    try {
      const response = await api.post('/teacher/attendance/end-session', {
        attendanceId: activeSession._id
      })

      set({
        activeSession: null,
        sessionRecords: [],
        isSessionActive: false,
        recognizedStudents: []
      })

      return { success: true, summary: response.data.data }
    } catch (error) {
      return { success: false, error: error.response?.data?.message }
    }
  },

  // Get attendance history
  fetchHistory: async (filters = {}) => {
    set({ isLoading: true })
    try {
      const response = await api.get('/teacher/attendance', { params: filters })
      set({ attendanceHistory: response.data.data.attendance, isLoading: false })
      return response.data.data
    } catch (error) {
      set({ isLoading: false })
      return { attendance: [] }
    }
  },

  // Get heatmap data
  fetchHeatmap: async (classId, subject, month, year) => {
    try {
      const response = await api.get('/teacher/attendance/heatmap', {
        params: { class: classId, subject, month, year }
      })
      return response.data.data
    } catch (error) {
      return { heatmap: {} }
    }
  },

  // Clear error
  clearError: () => set({ error: null })
}))
