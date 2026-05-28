import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { GraduationCap, Mail, Lock, User, Eye, EyeOff, Loader2 } from 'lucide-react'
import { useAuthStore } from '../stores/authStore'

export default function Register() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const { register, isLoading } = useAuthStore()
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!formData.name || !formData.email || !formData.password) {
      setError('Please fill in all fields')
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    const result = await register({
      name: formData.name,
      email: formData.email,
      password: formData.password,
      role: 'student'
    })

    if (result.success) {
      navigate('/student')
    } else {
      setError(result.message || 'Registration failed')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 relative overflow-hidden">

      <div className="absolute -top-24 -right-24 w-72 h-72 bg-primary-200/40 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-secondary-200/40 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative">
        {/* Header */}
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-primary-500 rounded-2xl
            border-2 border-ink shadow-[4px_4px_0_0_rgba(31,41,55,0.55)] mb-4">
            <GraduationCap className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-base font-display text-ink leading-snug">Create Account</h1>
          <p className="text-ink/50 mt-1.5 text-xs">Join your campus attendance space</p>
        </div>

        {/* Card */}
        <div className="card p-7">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl text-sm border-2 border-red-200 flex items-center gap-2">
                <span className="text-red-400 text-base leading-none">⚠</span> {error}
              </div>
            )}

            <div>
              <label htmlFor="name" className="label">Full Name</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-4 w-4 text-ink/40" />
                </div>
                <input type="text" id="name" name="name" value={formData.name}
                  onChange={handleChange} className="input pl-9 pr-4" placeholder="Alex Carter" autoComplete="name" />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="label">Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-4 w-4 text-ink/40" />
                </div>
                <input type="email" id="email" name="email" value={formData.email}
                  onChange={handleChange} className="input pl-9 pr-4" placeholder="you@student.com" autoComplete="email" />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="label">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-ink/40" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password" name="password" value={formData.password}
                  onChange={handleChange} className="input pl-9 pr-12" placeholder="Min. 6 characters"
                  autoComplete="new-password"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-ink/40 hover:text-ink transition">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="label">Confirm Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-ink/40" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="confirmPassword" name="confirmPassword" value={formData.confirmPassword}
                  onChange={handleChange} className="input pl-9 pr-4" placeholder="••••••••"
                  autoComplete="new-password"
                />
              </div>
            </div>

            <button type="submit" disabled={isLoading} className="w-full btn btn-primary py-3 mt-1">
              {isLoading
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating account…</>
                : 'Create Account →'}
            </button>
          </form>

          <div className="retro-divider my-5" />

          <p className="text-center text-xs text-ink/50">
            Already have an account?{' '}
            <Link to="/login" className="text-secondary-600 hover:text-secondary-800 hover:underline font-semibold transition">
              Sign in
            </Link>
          </p>
        </div>

        {/* Footer */}
        <div className="text-center mt-7">
          <p className="text-[9px] font-display text-ink/30 tracking-widest">CAMPUS ATTENDANCE v2.0</p>
        </div>
      </div>
    </div>
  )
}
