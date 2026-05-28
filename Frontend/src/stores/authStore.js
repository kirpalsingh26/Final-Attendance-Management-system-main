import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '../services/api'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      // Login
      login: async (email, password) => {
        set({ isLoading: true, error: null })
        try {
          const response = await api.post('/auth/login', { email, password })
          const { user, accessToken, refreshToken } = response.data.data
          
          set({
            user,
            accessToken,
            refreshToken,
            isAuthenticated: true,
            isLoading: false,
            error: null
          })
          
          // Set token in API instance
          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`
          
          return { success: true, user }
        } catch (error) {
          const message = error.response?.data?.message || 'Login failed'
          set({ isLoading: false, error: message })
          return { success: false, error: message }
        }
      },

      // Register
      register: async ({ name, username, email, password, role }) => {
        set({ isLoading: true, error: null })
        try {
          const payload = {
            name: name || username,
            email,
            password,
            role
          }
          const response = await api.post('/auth/register', payload)
          const { user, accessToken, refreshToken } = response.data.data

          set({
            user,
            accessToken,
            refreshToken,
            isAuthenticated: true,
            isLoading: false,
            error: null
          })

          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`

          return { success: true, user }
        } catch (error) {
          const message = error.response?.data?.message || 'Registration failed'
          set({ isLoading: false, error: message })
          return { success: false, message }
        }
      },

      // Logout
      logout: async () => {
        try {
          await api.post('/auth/logout')
        } catch (error) {
          console.error('Logout error:', error)
        } finally {
          set({
            user: null,
            accessToken: null,
            refreshToken: null,
            isAuthenticated: false,
            error: null
          })
          delete api.defaults.headers.common['Authorization']
        }
      },

      // Refresh token
      refreshAccessToken: async () => {
        const { refreshToken } = get()
        if (!refreshToken) return false

        try {
          const response = await api.post('/auth/refresh', { refreshToken })
          const { accessToken: newAccessToken, refreshToken: newRefreshToken } = response.data.data
          
          set({
            accessToken: newAccessToken,
            refreshToken: newRefreshToken
          })
          
          api.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`
          return true
        } catch (error) {
          // If refresh fails, logout
          get().logout()
          return false
        }
      },

      // Update profile
      updateProfile: async (data) => {
        try {
          const response = await api.put('/auth/profile', data)
          set({ user: response.data.data.user })
          return { success: true }
        } catch (error) {
          return { success: false, error: error.response?.data?.message }
        }
      },

      // Change password
      changePassword: async (currentPassword, newPassword) => {
        try {
          await api.put('/auth/change-password', { currentPassword, newPassword })
          return { success: true }
        } catch (error) {
          return { success: false, error: error.response?.data?.message }
        }
      },

      // Initialize auth state (check token validity)
      initAuth: async () => {
        const { accessToken } = get()
        if (!accessToken) return

        api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`
        
        try {
          const response = await api.get('/auth/me')
          set({ user: response.data.data.user, isAuthenticated: true })
        } catch (error) {
          // Try refresh token
          const refreshed = await get().refreshAccessToken()
          if (!refreshed) {
            get().logout()
          }
        }
      },

      // Clear error
      clearError: () => set({ error: null })
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
)
