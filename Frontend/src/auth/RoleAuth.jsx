import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  GraduationCap,
  ShieldCheck,
  BookOpen,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Sparkles
} from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import Input from '../components/Input'
import Button from '../components/Button'

const roleConfig = {
  admin: {
    label: 'Admin',
    accent: 'from-rose-500 to-amber-400',
    badge: 'bg-rose-100 text-rose-700 border-rose-300',
    icon: ShieldCheck,
    features: ['Manage teachers & students', 'Analytics & reports', 'Campus-wide announcements']
  },
  teacher: {
    label: 'Teacher',
    accent: 'from-indigo-500 to-cyan-400',
    badge: 'bg-indigo-100 text-indigo-700 border-indigo-300',
    icon: BookOpen,
    features: ['Take attendance quickly', 'Assign tasks', 'Track class performance']
  },
  student: {
    label: 'Student',
    accent: 'from-emerald-500 to-lime-400',
    badge: 'bg-emerald-100 text-emerald-700 border-emerald-300',
    icon: GraduationCap,
    features: ['View attendance', 'Manage tasks', 'Check academic progress']
  }
}

export default function RoleAuth({ role = 'student', mode = 'login' }) {
  const config = roleConfig[role] || roleConfig.student
  const RoleIcon = config.icon
  const navigate = useNavigate()
  const { login, register, isLoading } = useAuthStore()
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    teacherUniqueId: ''
  })

  const title = useMemo(() => {
    if (mode === 'register') return `Create ${config.label} Account`
    return `${config.label} Sign In`
  }, [mode, config.label])

  const subtitle = useMemo(() => {
    if (mode === 'register') return `Join the ${config.label.toLowerCase()} portal in minutes.`
    return `Access your ${config.label.toLowerCase()} workspace.`
  }, [mode, config.label])

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!formData.email || !formData.password || (mode === 'register' && !formData.name)) {
      setError('Please fill in all required fields')
      return
    }

    if (mode === 'register') {
      if (formData.password !== formData.confirmPassword) {
        setError('Passwords do not match')
        return
      }
      if (formData.password.length < 6) {
        setError('Password must be at least 6 characters')
        return
      }
      if (role === 'teacher' && !formData.teacherUniqueId) {
        setError('Teacher verification key is required')
        return
      }

      const result = await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role
      })

      if (result.success) {
        navigate(`/${role}`)
      } else {
        setError(result.message || 'Registration failed')
      }
      return
    }

    const result = await login(formData.email, formData.password)
    if (result.success) {
      const redirects = { admin: '/admin', teacher: '/teacher', student: '/student' }
      // Always redirect based on actual role returned by server (email domain is a hint only)
      navigate(redirects[result.user.role] || '/')
    } else {
      // Give a helpful hint if email domain doesn't match expected role
      const emailRole = formData.email.endsWith('@student.com') ? 'student'
        : formData.email.endsWith('@teacher.com') ? 'teacher'
        : formData.email.endsWith('@admin.com') ? 'admin' : null
      if (emailRole && emailRole !== role) {
        setError(`This email belongs to a ${emailRole} account. Please use the ${emailRole} login page.`)
      } else {
        setError(result.error || 'Login failed')
      }
    }
  }

  return (
    <div className="min-h-screen bg-paper px-4 py-10">
      <div className="max-w-5xl mx-auto grid lg:grid-cols-2 gap-8 items-center">
        {/* Left Panel */}
        <div className="hidden lg:block">
          <div className="card p-8 bg-paper">
            <div className={`inline-flex items-center gap-2 px-3 py-1.5 border-2 rounded-full text-xs font-semibold ${config.badge}`}>
              <Sparkles className="w-4 h-4" />
              {config.label} Portal
            </div>
            <h1 className="mt-4 text-3xl font-display text-ink">
              Smart Attendance, retro‑polished for {config.label.toLowerCase()}s.
            </h1>
            <p className="mt-3 text-ink/70">
              Stay connected, accurate, and on time with tools designed for your role.
            </p>
            <div className="mt-6 space-y-3">
              {config.features.map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-lg border-2 border-ink bg-gradient-to-br ${config.accent} flex items-center justify-center`}>
                    <RoleIcon className="w-5 h-5 text-ink" />
                  </div>
                  <span className="text-ink font-medium">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Form Panel */}
        <div className="card p-8">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-2xl border-2 border-ink bg-gradient-to-br ${config.accent} flex items-center justify-center shadow-[4px_4px_0_0_rgba(31,41,55,0.9)]`}>
              <RoleIcon className="w-6 h-6 text-ink" />
            </div>
            <div>
              <h2 className="text-2xl font-display text-ink">{title}</h2>
              <p className="text-ink/70 text-sm">{subtitle}</p>
            </div>
          </div>

          {error && (
            <div className="mt-5 bg-red-100 text-red-700 px-4 py-3 rounded-lg text-sm border-2 border-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <Input
                label="Full Name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                icon={<User className="w-5 h-5 text-ink/60" />}
                placeholder="Alex Carter"
                required
              />
            )}

            <Input
              label="Email Address"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              icon={<Mail className="w-5 h-5 text-ink/60" />}
              placeholder="you@example.com"
              required
            />

            <div>
              <label htmlFor="password" className="label">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-ink/60" />
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={handleChange}
                  className="input pl-10 pr-12"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5 text-ink/60 hover:text-ink" />
                  ) : (
                    <Eye className="h-5 w-5 text-ink/60 hover:text-ink" />
                  )}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label htmlFor="confirmPassword" className="label">Confirm Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-ink/60" />
                  </div>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className="input pl-10 pr-12"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>
            )}

            {mode === 'register' && role === 'teacher' && (
              <Input
                label="Teacher Verification Key"
                name="teacherUniqueId"
                type="text"
                value={formData.teacherUniqueId}
                onChange={handleChange}
                icon={<BookOpen className="w-5 h-5 text-ink/60" />}
                placeholder="TCH-XXXX"
                required
              />
            )}

            <Button type="submit" className="w-full" variant="primary" disabled={isLoading}>
              {isLoading
                ? mode === 'register'
                  ? 'Creating account...'
                  : 'Signing in...'
                : mode === 'register'
                ? 'Create Account'
                : 'Sign In'}
            </Button>
          </form>

          <div className="mt-6 text-sm text-ink/70 flex items-center justify-end">
            <Link to="/login" className="text-ink/60 hover:text-ink">All roles</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
