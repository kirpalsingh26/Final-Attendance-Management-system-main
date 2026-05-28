import { useEffect, useState } from 'react'
import { User, Mail, Phone, MapPin, Calendar } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'

export default function StudentProfile() {
  const { user, updateProfile } = useAuthStore()
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    dateOfBirth: ''
  })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    setFormData({
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      address: user?.address || '',
      dateOfBirth: user?.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : ''
    })
  }, [user])

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
    setMessage('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')

    const result = await updateProfile({
      name: formData.name,
      phone: formData.phone,
      address: formData.address,
      dateOfBirth: formData.dateOfBirth || null
    })

    setSaving(false)
    setMessage(result.success ? 'Profile updated successfully.' : result.error || 'Update failed.')
  }

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile</h1>
          <p className="page-subtitle">Manage your personal details</p>
        </div>
      </div>

      {/* Identity card */}
      <div className="card p-5 flex items-center gap-4">
        <div className="w-16 h-16 rounded-full border-2 border-ink bg-primary-200
          flex items-center justify-center flex-shrink-0
          shadow-[2px_2px_0_0_rgba(31,41,55,0.4)]">
          <span className="text-2xl font-bold text-ink">{user?.name?.charAt(0) || 'S'}</span>
        </div>
        <div>
          <p className="text-lg font-semibold text-ink">{user?.name || 'Student'}</p>
          <div className="flex flex-wrap gap-2 mt-1.5">
            <span className="badge badge-blue">{user?.class}</span>
            <span className="badge badge-orange">Roll: {user?.rollNumber}</span>
            <span className="badge">{user?.studentId}</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        {message && (
          <div className="bg-primary-100 border-2 border-ink text-ink px-4 py-3 rounded-lg text-sm">
            {message}
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="label">Full Name</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <User className="h-5 w-5 text-ink/60" />
              </div>
              <input
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="input pl-10"
                placeholder="Your name"
              />
            </div>
          </div>
          <div>
            <label className="label">Email</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail className="h-5 w-5 text-ink/60" />
              </div>
              <input
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="input pl-10"
                placeholder="you@example.com"
                disabled
              />
            </div>
          </div>
          <div>
            <label className="label">Phone</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Phone className="h-5 w-5 text-ink/60" />
              </div>
              <input
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="input pl-10"
                placeholder="9876543210"
              />
            </div>
          </div>
          <div>
            <label className="label">Date of Birth</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Calendar className="h-5 w-5 text-ink/60" />
              </div>
              <input
                type="date"
                name="dateOfBirth"
                value={formData.dateOfBirth}
                onChange={handleChange}
                className="input pl-10"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="label">Address</label>
          <div className="relative">
            <div className="absolute top-3 left-3 text-ink/60">
              <MapPin className="h-5 w-5" />
            </div>
            <textarea
              name="address"
              value={formData.address}
              onChange={handleChange}
              className="input pl-10 min-h-[96px]"
              placeholder="Street, City, State"
            />
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  )
}
