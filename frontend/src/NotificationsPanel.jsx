import { useEffect, useState } from 'react'
import API from './services/api'

function NotificationsPanel({ refreshKey = 0 }) {
    const [notifications, setNotifications] = useState([])
    const [expanded, setExpanded] = useState(true)

    const loadNotifications = () => {
        API.get('/notifications/my')
            .then(res => setNotifications(res.data))
            .catch(err => console.error('Error loading notifications:', err))
    }

    useEffect(() => {
        loadNotifications()
    }, [refreshKey])

    const unreadCount = notifications.filter(n => !n.isRead).length

    const markOneRead = async (id) => {
        try {
            await API.put(`/notifications/${id}/read`)
            setNotifications(old =>
                old.map(n => n.notificationId === id ? { ...n, isRead: true } : n)
            )
        } catch (err) {
            console.error('Could not mark notification read:', err)
        }
    }

    const markAllRead = async () => {
        try {
            await API.put('/notifications/read-all')
            setNotifications(old => old.map(n => ({ ...n, isRead: true })))
        } catch (err) {
            console.error('Could not mark all read:', err)
        }
    }

    return (
        <section className="card" style={{ marginBottom: '24px' }}>
            <div className="card-title-row" style={{ marginBottom: expanded ? '14px' : 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <h2>🔔 Notifications</h2>
                    {unreadCount > 0 && (
                        <span className="badge badge-danger">{unreadCount} unread</span>
                    )}
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {unreadCount > 0 && (
                        <button
                            type="button"
                            onClick={markAllRead}
                            className="btn btn-primary btn-sm"
                        >
                            Mark All Read
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => setExpanded(prev => !prev)}
                        className="btn btn-navy btn-sm"
                    >
                        {expanded ? 'Hide' : `Show (${notifications.length})`}
                    </button>
                </div>
            </div>

            {expanded && (
                <div>
                    {notifications.length === 0 ? (
                        <p className="muted-text">No notifications yet.</p>
                    ) : (
                        <div className="form-stack" style={{ gap: '8px' }}>
                            {notifications.map(n => (
                                <div
                                    key={n.notificationId}
                                    style={{
                                        background: n.isRead ? 'var(--surface-soft)' : 'var(--primary-soft)',
                                        borderLeft: n.isRead ? '4px solid #cbd5e1' : '4px solid var(--primary)',
                                        padding: '12px 14px',
                                        borderRadius: '8px',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        gap: '12px',
                                        flexWrap: 'wrap'
                                    }}
                                >
                                    <div>
                                        <p style={{ fontWeight: n.isRead ? 500 : 700, marginBottom: '3px' }}>
                                            {n.message}
                                        </p>
                                        <small className="muted-text">
                                            {n.createdAt ? n.createdAt.replace('T', ' ').substring(0, 19) : ''}
                                        </small>
                                    </div>

                                    {!n.isRead && (
                                        <button
                                            type="button"
                                            onClick={() => markOneRead(n.notificationId)}
                                            className="btn btn-success btn-sm"
                                        >
                                            Mark Read
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </section>
    )
}

export default NotificationsPanel
