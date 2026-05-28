import { create } from 'zustand'
import api from '../services/api'
import { io } from 'socket.io-client'

let socket = null

export const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  isConnected: false,

  // Initialize socket connection
  initSocket: (token) => {
    if (socket) return

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5005'
    
    socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling']
    })

    socket.on('connect', () => {
      console.log('🔌 Socket connected')
      set({ isConnected: true })
    })

    socket.on('disconnect', () => {
      console.log('🔌 Socket disconnected')
      set({ isConnected: false })
    })

    socket.on('notification:new', (notification) => {
      set(state => ({
        notifications: [notification, ...state.notifications],
        unreadCount: state.unreadCount + 1
      }))
    })

    socket.on('attendance:marked', (data) => {
      // Handle real-time attendance update
      console.log('Attendance marked:', data)
    })

    socket.on('task:assigned', (data) => {
      // Handle new task assignment
      console.log('New task assigned:', data)
    })

    socket.on('task:graded', (data) => {
      // Handle task grading
      console.log('Task graded:', data)
    })
  },

  // Disconnect socket
  disconnectSocket: () => {
    if (socket) {
      socket.disconnect()
      socket = null
      set({ isConnected: false })
    }
  },

  // Fetch notifications
  fetchNotifications: async (page = 1, limit = 20) => {
    set({ isLoading: true })
    try {
      const response = await api.get('/notifications', { params: { page, limit } })
      
      set({
        notifications: page === 1 
          ? response.data.data.notifications 
          : [...get().notifications, ...response.data.data.notifications],
        unreadCount: response.data.data.unreadCount,
        isLoading: false
      })
      
      return response.data.data
    } catch (error) {
      set({ isLoading: false })
      return { notifications: [] }
    }
  },

  // Mark as read
  markAsRead: async (notificationId) => {
    try {
      await api.put(`/notifications/${notificationId}/read`)
      
      set(state => ({
        notifications: state.notifications.map(n =>
          n._id === notificationId ? { ...n, isRead: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1)
      }))
      
      return { success: true }
    } catch (error) {
      return { success: false }
    }
  },

  // Mark all as read
  markAllAsRead: async () => {
    try {
      await api.put('/notifications/read-all')
      
      set(state => ({
        notifications: state.notifications.map(n => ({ ...n, isRead: true })),
        unreadCount: 0
      }))
      
      return { success: true }
    } catch (error) {
      return { success: false }
    }
  },

  // Get unread count
  fetchUnreadCount: async () => {
    try {
      const response = await api.get('/notifications/unread-count')
      set({ unreadCount: response.data.data.count })
    } catch (error) {
      console.error('Failed to fetch unread count:', error)
    }
  },

  // Emit socket event
  emit: (event, data) => {
    if (socket && socket.connected) {
      socket.emit(event, data)
    }
  }
}))
