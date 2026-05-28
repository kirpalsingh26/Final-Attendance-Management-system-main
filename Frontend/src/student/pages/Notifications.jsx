import { useEffect, useMemo, useState } from 'react'
import { Bell, CheckCircle, MailOpen, X } from 'lucide-react'
import { useNotificationStore } from '../../stores/notificationStore'

export default function StudentNotifications() {
  const {
    notifications,
    unreadCount,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    isLoading
  } = useNotificationStore()

  const [selected, setSelected] = useState(null)

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  const stats = useMemo(() => {
    const total = notifications.length
    const unread = unreadCount
    const read = Math.max(0, total - unread)
    return { total, unread, read }
  }, [notifications.length, unreadCount])

  const handleOpen = async (item) => {
    setSelected(item)
    if (!item.isRead) {
      await markAsRead(item._id)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display text-ink">Notifications</h1>
          <p className="text-ink/70 mt-1">Campus updates and alerts</p>
        </div>
        <button onClick={markAllAsRead} className="btn btn-secondary">
          Mark all as read
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-200 rounded-lg border-2 border-ink flex items-center justify-center">
              <Bell className="w-5 h-5 text-ink" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">{stats.total}</p>
              <p className="text-sm text-ink/70">Total</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-secondary-200 rounded-lg border-2 border-ink flex items-center justify-center">
              <MailOpen className="w-5 h-5 text-ink" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">{stats.unread}</p>
              <p className="text-sm text-ink/70">Unread</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-200 rounded-lg border-2 border-ink flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-ink" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">{stats.read}</p>
              <p className="text-sm text-ink/70">Read</p>
            </div>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-ink/15">
          <h2 className="section-title mb-0 pb-0 border-0">All Notifications</h2>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="spinner w-7 h-7" />
          </div>
        ) : notifications.length > 0 ? (
          <div className="divide-y divide-ink/10">
            {notifications.map((item) => (
              <button key={item._id} onClick={() => handleOpen(item)}
                className={`w-full text-left px-5 py-4 hover:bg-primary-50/80 transition flex items-start gap-4 ${
                  item.isRead ? '' : 'bg-primary-50/40'
                }`}>
                <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                  item.isRead ? 'bg-ink/25' : 'bg-accent-500'
                }`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <p className={`font-semibold text-sm text-ink ${item.isRead ? 'font-medium' : ''}`}>
                      {item.title || 'Notification'}
                    </p>
                    <span className="text-[11px] text-ink/45 flex-shrink-0">
                      {new Date(item.createdAt || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                  <p className="text-sm text-ink/60 mt-0.5 line-clamp-2">
                    {item.message || item.body || 'No details available'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Bell className="w-10 h-10 mb-3" />
            <p className="text-sm font-medium">No notifications yet</p>
            <p className="text-xs mt-1">You're all caught up!</p>
          </div>
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="card max-w-lg w-full p-6 relative">
            <button
              onClick={() => setSelected(null)}
              className="absolute top-4 right-4 text-ink/60 hover:text-ink"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-display text-ink">{selected.title || 'Notification'}</h3>
            <p className="text-ink/60 text-sm mt-1">
              {new Date(selected.createdAt || Date.now()).toLocaleString('en-IN')}
            </p>
            <p className="mt-4 text-ink/80 whitespace-pre-line">
              {selected.message || selected.body || 'No details available'}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
