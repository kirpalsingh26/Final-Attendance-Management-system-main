import { useState } from 'react'
import { Bell, Moon, ShieldCheck, ToggleLeft, ToggleRight } from 'lucide-react'

export default function StudentSettings() {
  const [preferences, setPreferences] = useState({
    notifications: true,
    emailUpdates: true,
    darkMode: false
  })

  const toggle = (key) => {
    setPreferences((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage your preferences and account</p>
        </div>
      </div>

      <div className="card p-6 space-y-5">
        {[{ key: 'notifications', icon: Bell, label: 'In-app notifications', desc: 'Receive alerts for tasks and attendance' },
          { key: 'emailUpdates', icon: ShieldCheck, label: 'Email updates', desc: 'Weekly performance and announcements' },
          { key: 'darkMode', icon: Moon, label: 'Dark mode', desc: 'Use darker interface theme' }
        ].map(({ key, icon: Icon, label, desc }) => (
          <div key={key} className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary-100 border border-ink/15 flex items-center justify-center">
                <Icon className="w-4 h-4 text-ink" />
              </div>
              <div>
                <p className="font-semibold text-ink text-sm">{label}</p>
                <p className="text-xs text-ink/50">{desc}</p>
              </div>
            </div>
            <button onClick={() => toggle(key)} className={preferences[key] ? 'text-primary-500' : 'text-ink/30'}>
              {preferences[key] ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
            </button>
          </div>
        ))}
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-semibold text-ink mb-2">Security</h2>
        <p className="text-ink/70 text-sm mb-4">Keep your account secure with strong passwords.</p>
        <button className="btn btn-secondary">Change Password</button>
      </div>
    </div>
  )
}
