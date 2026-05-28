import { create } from 'zustand'
import api from '../services/api'

export const useTaskStore = create((set, get) => ({
  tasks: [],
  currentTask: null,
  submissions: [],
  isLoading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    pages: 0
  },

  // Fetch tasks (teacher or student)
  fetchTasks: async (filters = {}, role = 'teacher') => {
    set({ isLoading: true })
    try {
      const endpoint = role === 'teacher' ? '/teacher/tasks' : '/student/tasks'
      const response = await api.get(endpoint, { params: filters })
      
      set({
        tasks: response.data.data.tasks,
        pagination: response.data.data.pagination,
        isLoading: false
      })
      
      return response.data.data
    } catch (error) {
      set({ isLoading: false, error: error.response?.data?.message })
      return { tasks: [] }
    }
  },

  // Create task (teacher)
  createTask: async (taskData) => {
    set({ isLoading: true })
    try {
      const response = await api.post('/teacher/tasks', taskData)
      
      set(state => ({
        tasks: [response.data.data.task, ...state.tasks],
        isLoading: false
      }))
      
      return { success: true, task: response.data.data.task }
    } catch (error) {
      set({ isLoading: false })
      return { success: false, error: error.response?.data?.message }
    }
  },

  // Get task details
  fetchTask: async (taskId, role = 'teacher') => {
    set({ isLoading: true })
    try {
      const endpoint = role === 'teacher' 
        ? `/teacher/tasks/${taskId}` 
        : `/student/tasks/${taskId}`
      const response = await api.get(endpoint)
      
      set({ 
        currentTask: response.data.data.task,
        isLoading: false 
      })
      
      return response.data.data
    } catch (error) {
      set({ isLoading: false })
      return null
    }
  },

  // Get submissions for a task (teacher)
  fetchSubmissions: async (taskId) => {
    set({ isLoading: true })
    try {
      const response = await api.get(`/teacher/tasks/${taskId}/submissions`)
      
      set({
        submissions: response.data.data.submissions,
        currentTask: response.data.data.task,
        isLoading: false
      })
      
      return response.data.data
    } catch (error) {
      set({ isLoading: false })
      return { submissions: [] }
    }
  },

  // Grade submission (teacher)
  gradeSubmission: async (submissionId, grade, feedback) => {
    try {
      const response = await api.put(`/teacher/submissions/${submissionId}/grade`, {
        grade,
        feedback
      })
      
      // Update local submissions
      set(state => ({
        submissions: state.submissions.map(s =>
          s._id === submissionId
            ? { ...s, grade, feedback, status: 'graded', gradedAt: new Date() }
            : s
        )
      }))
      
      return { success: true }
    } catch (error) {
      return { success: false, error: error.response?.data?.message }
    }
  },

  // Submit task (student)
  submitTask: async (taskId, submissionText, files) => {
    set({ isLoading: true })
    try {
      const formData = new FormData()
      formData.append('submissionText', submissionText)
      
      if (files && files.length > 0) {
        files.forEach(file => {
          formData.append('files', file)
        })
      }
      
      const response = await api.post(`/student/tasks/${taskId}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      
      set({ isLoading: false })
      return { success: true, submission: response.data.data.submission }
    } catch (error) {
      set({ isLoading: false })
      return { success: false, error: error.response?.data?.message }
    }
  },

  // Clear current task
  clearCurrentTask: () => set({ currentTask: null, submissions: [] }),

  // Clear error
  clearError: () => set({ error: null })
}))
