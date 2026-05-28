import { useState, useMemo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { GraduationCap, ShieldCheck, BookOpen, Mail, Lock, Eye, EyeOff, Loader2 } from 'lucide-react'

// Detect role from email domain suffix
const detectRoleFromEmail = (email) => {
  const lower = (email || '').toLowerCase()
  if (lower.endsWith('@admin.com')) return 'admin'
  if (lower.endsWith('@teacher.com')) return 'teacher'
  if (lower.endsWith('@student.com')) return 'student'
  return null
}

const roleHints = {
  admin: {
    label: 'Admin',
    icon: ShieldCheck,
    badge: 'bg-rose-100 text-rose-700 border-rose-300',
    hint: 'Logging in as Admin'
  },
  teacher: {
    label: 'Teacher',
    icon: BookOpen,
    badge: 'bg-indigo-100 text-indigo-700 border-indigo-300',
    hint: 'Logging in as Teacher'
  },
  student: {
    label: 'Student',
    icon: GraduationCap,
    badge: 'bg-emerald-100 text-emerald-700 border-emerald-300',
    hint: 'Logging in as Student'
  }
}

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const { login, isLoading } = useAuthStore()
  const navigate = useNavigate()

  const detectedRole = useMemo(() => detectRoleFromEmail(formData.email), [formData.email])
  const roleInfo = detectedRole ? roleHints[detectedRole] : null

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!formData.email || !formData.password) {
      setError('Please fill in all fields')
      return
    }

    const result = await login(formData.email, formData.password)

    if (result.success) {
      const role = result.user.role
      if (role === 'admin') navigate('/admin')
      else if (role === 'teacher') navigate('/teacher')
      else navigate('/student')
    } else {
      setError(result.error || 'Login failed')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 relative overflow-hidden">

      {/* Decorative blobs */}
      <div className="absolute -top-24 -left-24 w-72 h-72 bg-primary-200/40 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-secondary-200/40 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative">
        {/* Logo */}
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-primary-500 rounded-2xl
            border-2 border-ink shadow-[4px_4px_0_0_rgba(31,41,55,0.55)] mb-4">
            {roleInfo ? <roleInfo.icon className="w-7 h-7 text-white" /> : <GraduationCap className="w-7 h-7 text-white" />}
          </div>
          <h1 className="text-base font-display text-ink leading-snug">
            {roleInfo ? `${roleInfo.label} Portal` : 'Campus Login'}
          </h1>
          <p className="text-ink/50 mt-1.5 text-xs">
            {roleInfo ? `Signing in as ${roleInfo.label.toLowerCase()}` : 'Use your campus email to sign in'}
          </p>
        </div>

        {/* Login Card */}
        <div className="card p-7">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Detected role badge */}
            {roleInfo && (
              <div className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border-2 text-xs font-bold tracking-wide uppercase ${roleInfo.badge}`}>
                <roleInfo.icon className="w-3.5 h-3.5 flex-shrink-0" />
                {roleInfo.hint}
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl text-sm border-2 border-red-200 flex items-center gap-2">
                <span className="text-red-400 text-base leading-none">⚠</span> {error}
              </div>
            )}

            {/* Email */}
            <div>
              <label htmlFor="email" className="label">Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-4 w-4 text-ink/40" />
                </div>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="input pl-9 pr-4"
                  placeholder="you@teacher.com"
                  autoComplete="email"
                />
              </div>
              {!detectedRole && formData.email.includes('@') && (
                <p className="text-[11px] text-amber-600 mt-1.5 flex items-center gap-1">
                  <span>💡</span> Use @student.com, @teacher.com, or @admin.com
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="label">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-ink/40" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="input pl-9 pr-12"
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-ink/40 hover:text-ink transition"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Forgot Password */}
            <div className="flex items-center justify-end -mt-1">
              <a href="#" className="text-xs text-secondary-600 hover:text-secondary-800 hover:underline transition">
                Forgot password?
              </a>
            </div>

            {/* Submit Button */}
            <button type="submit" disabled={isLoading} className="w-full btn btn-primary py-3 mt-1">
              {isLoading
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Signing in…</>
                : 'Sign In →'}
            </button>
          </form>

          {/* Divider */}
          <div className="retro-divider my-5" />

          <Link to="/student/login" className="w-full btn btn-ghost justify-center text-sm">
            🎓 Student? Use student login
          </Link>
        </div>

        {/* Footer */}
        <div className="text-center mt-7 space-y-1">
          <p className="text-[9px] font-display text-ink/30 tracking-widest">CAMPUS ATTENDANCE v2.0</p>
          <div className="flex items-center justify-center gap-1.5 text-[10px] text-ink/30 font-mono">
            <span>@student.com</span><span className="text-ink/20">·</span>
            <span>@teacher.com</span><span className="text-ink/20">·</span>
            <span>@admin.com</span>
          </div>
        </div>
      </div>
    </div>
  )
}
