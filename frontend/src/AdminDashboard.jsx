import { useEffect, useState } from 'react'
import API from './services/api'

function AdminDashboard() {
    const [events, setEvents] = useState([])
    const [coordinators, setCoordinators] = useState([])
    const [counts, setCounts] = useState({})
    const [capacityInputs, setCapacityInputs] = useState({})
    const [notifyTarget, setNotifyTarget] = useState('ALL_STUDENTS')
    const [notifyMessage, setNotifyMessage] = useState('')
    const [form, setForm] = useState({
        eventName: '',
        description: '',
        eventDate: '',
        eventTime: '',
        venue: '',
        capacity: '',
        coordinatorId: '1'
    })

    const loadEvents = () => {
        API.get('/events')
            .then(response => {
                setEvents(response.data)

                const initialCapacities = {}
                response.data.forEach(event => {
                    initialCapacities[event.eventId] = String(event.capacity ?? '')
                    API.get(`/registrations/event/${event.eventId}/count`)
                        .then(res => setCounts(old => ({ ...old, [event.eventId]: res.data })))
                        .catch(err => console.error('Error loading count:', err))
                })
                setCapacityInputs(initialCapacities)
            })
            .catch(error => console.error('Error loading events:', error))
    }

    const loadCoordinators = () => {
        API.get('/users')
            .then(response => {
                const staff = response.data.filter(
                    u => u.role === 'COORDINATOR' || u.role === 'ADMIN'
                )
                setCoordinators(staff)
                const firstCoord = staff.find(u => u.role === 'COORDINATOR') || staff[0]
                if (firstCoord) {
                    setForm(prev => ({ ...prev, coordinatorId: String(firstCoord.userId) }))
                }
            })
            .catch(error => console.error('Error loading coordinators:', error))
    }

    useEffect(() => {
        loadEvents()
        loadCoordinators()
    }, [])

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        })
    }

    const addEvent = async (e) => {
        e.preventDefault()

        try {
            await API.post('/events', {
                eventName: form.eventName,
                description: form.description,
                eventDate: form.eventDate,
                eventTime: form.eventTime,
                venue: form.venue,
                capacity: Number(form.capacity),
                coordinator: { userId: Number(form.coordinatorId) || 1 }
            })

            alert('Event added successfully! It is waiting for approval.')

            setForm(prev => ({
                eventName: '',
                description: '',
                eventDate: '',
                eventTime: '',
                venue: '',
                capacity: '',
                coordinatorId: prev.coordinatorId
            }))

            loadEvents()
        } catch (error) {
            console.error(error)
            alert(error.response?.data?.message || 'Could not add event. Please try again.')
        }
    }

    const updateStatus = async (eventId, status) => {
        try {
            await API.put(`/events/${eventId}/status/${status}`)
            alert(`Event ${status.toLowerCase()} successfully!`)
            loadEvents()
        } catch (error) {
            console.error(error)
            alert(error.response?.data?.message || 'Could not update event status.')
        }
    }

    const updateCapacity = async (eventId) => {
        const newCapacity = Number(capacityInputs[eventId])
        if (!Number.isInteger(newCapacity) || newCapacity < 1) {
            alert('Please enter a valid capacity (at least 1).')
            return
        }

        try {
            await API.put(`/events/${eventId}/capacity`, { capacity: newCapacity })
            alert('Event capacity updated successfully!')
            loadEvents()
        } catch (error) {
            console.error(error)
            alert(error.response?.data?.message || 'Could not update capacity.')
        }
    }

    const deleteEvent = async (eventId) => {
        if (!window.confirm('Are you sure you want to delete this event?')) {
            return
        }

        try {
            await API.delete(`/events/${eventId}`)
            alert('Event deleted successfully!')
            loadEvents()
        } catch (error) {
            console.error(error)
            alert(error.response?.data?.message || 'Could not delete event.')
        }
    }

    const sendAnnouncement = async (e) => {
        e.preventDefault()
        try {
            const res = notifyTarget === 'ALL_STUDENTS'
                ? await API.post('/notifications/broadcast', { message: notifyMessage })
                : await API.post(`/notifications/event/${notifyTarget}`, { message: notifyMessage })
            alert(res.data.message || 'Notification sent!')
            setNotifyMessage('')
        } catch (error) {
            alert(error.response?.data?.message || 'Could not send notification.')
        }
    }

    const statusBadgeClass = (status) => {
        if (status === 'APPROVED') return 'badge-approved'
        if (status === 'REJECTED') return 'badge-rejected'
        return 'badge-pending'
    }

    return (
        <main className="page-container">
            <section className="hero-banner">
                <div>
                    <h1>🛠️ Admin Dashboard</h1>
                    <p>Create college events, assign coordinators, approve proposals, manage capacity, and send announcements.</p>
                </div>
            </section>

            <div className="two-col-grid" style={{ marginBottom: '26px' }}>
                <section className="card">
                    <h2 style={{ marginBottom: '12px' }}>➕ Add New Event</h2>

                    <form onSubmit={addEvent} className="form-stack">
                        <input
                            className="input"
                            name="eventName"
                            placeholder="Event Name"
                            value={form.eventName}
                            onChange={handleChange}
                            required
                        />

                        <textarea
                            className="textarea"
                            name="description"
                            placeholder="Event Description"
                            value={form.description}
                            onChange={handleChange}
                            required
                        />

                        <div className="form-group">
                            <label className="form-label">Event Date</label>
                            <input
                                className="input"
                                type="date"
                                name="eventDate"
                                value={form.eventDate}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Event Time</label>
                            <input
                                className="input"
                                type="time"
                                name="eventTime"
                                value={form.eventTime}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <input
                            className="input"
                            name="venue"
                            placeholder="Venue"
                            value={form.venue}
                            onChange={handleChange}
                            required
                        />

                        <input
                            className="input"
                            type="number"
                            name="capacity"
                            placeholder="Capacity"
                            min="1"
                            value={form.capacity}
                            onChange={handleChange}
                            required
                        />

                        <div className="form-group">
                            <label className="form-label">Assign Coordinator</label>
                            <select
                                className="select"
                                name="coordinatorId"
                                value={form.coordinatorId}
                                onChange={handleChange}
                            >
                                {coordinators.length === 0 ? (
                                    <option value="1">Admin (Default)</option>
                                ) : (
                                    coordinators.map(user => (
                                        <option key={user.userId} value={user.userId}>
                                            {user.name} ({user.role}) - {user.email}
                                        </option>
                                    ))
                                )}
                            </select>
                        </div>

                        <button type="submit" className="btn btn-primary">Add Event</button>
                    </form>
                </section>

                <section className="card">
                    <h2 style={{ marginBottom: '12px' }}>📢 Send Student Notifications</h2>
                    <p className="muted-text" style={{ marginBottom: '14px' }}>
                        Broadcast an announcement to all students or message students registered for a specific event.
                    </p>
                    <form onSubmit={sendAnnouncement} className="form-stack">
                        <div className="form-group">
                            <label className="form-label">Send To</label>
                            <select
                                className="select"
                                value={notifyTarget}
                                onChange={e => setNotifyTarget(e.target.value)}
                            >
                                <option value="ALL_STUDENTS">All Students (Broadcast)</option>
                                {events.map(ev => (
                                    <option key={ev.eventId} value={ev.eventId}>
                                        Students registered in: {ev.eventName}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <textarea
                            className="textarea"
                            placeholder="Write notification message for students..."
                            value={notifyMessage}
                            onChange={e => setNotifyMessage(e.target.value)}
                            required
                        />
                        <button type="submit" className="btn btn-navy">Send Notification</button>
                    </form>
                </section>
            </div>

            <div className="section-header">
                <h2>📅 Manage Events</h2>
                <span className="muted-text">{events.length} total event(s)</span>
            </div>

            {events.length === 0 ? (
                <div className="card">No events available.</div>
            ) : (
                <div className="card-grid">
                    {events.map(event => {
                        const registeredCount = counts[event.eventId] ?? 0
                        const totalCapacity = event.capacity ?? 0
                        const seatsLeft = Math.max(0, totalCapacity - registeredCount)

                        return (
                            <article key={event.eventId} className="card">
                                <div className="card-title-row">
                                    <h2>{event.eventName}</h2>
                                    <span className={`badge ${statusBadgeClass(event.status)}`}>
                                        {event.status}
                                    </span>
                                </div>

                                <p className="muted-text">{event.description}</p>

                                <div className="meta-list">
                                    <p>👤 <strong>Coordinator:</strong> {event.coordinator ? `${event.coordinator.name} (${event.coordinator.email})` : 'Unassigned'}</p>
                                    <p>📅 <strong>Date:</strong> {event.eventDate} &nbsp;|&nbsp; 🕒 <strong>Time:</strong> {event.eventTime}</p>
                                    <p>📍 <strong>Venue:</strong> {event.venue}</p>
                                    <p>
                                        👥 <strong>Capacity:</strong> {totalCapacity} &nbsp;|&nbsp;
                                        <strong>Registered:</strong> {registeredCount} &nbsp;|&nbsp;
                                        <strong>Seats left:</strong> {seatsLeft}
                                        {seatsLeft === 0 && (
                                            <span className="badge badge-danger" style={{ marginLeft: '8px' }}>Full</span>
                                        )}
                                    </p>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
                                    <label htmlFor={`capacity-${event.eventId}`} className="form-label">
                                        Change Capacity:
                                    </label>
                                    <input
                                        id={`capacity-${event.eventId}`}
                                        className="input"
                                        type="number"
                                        min="1"
                                        value={capacityInputs[event.eventId] ?? ''}
                                        onChange={e => setCapacityInputs({
                                            ...capacityInputs,
                                            [event.eventId]: e.target.value
                                        })}
                                        style={{ width: '90px', padding: '7px 10px' }}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => updateCapacity(event.eventId)}
                                        className="btn btn-primary btn-sm"
                                    >
                                        Update Capacity
                                    </button>
                                </div>

                                <div className="card-actions">
                                    {event.status === 'PENDING' && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => updateStatus(event.eventId, 'APPROVED')}
                                                className="btn btn-success btn-sm"
                                            >
                                                Approve
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => updateStatus(event.eventId, 'REJECTED')}
                                                className="btn btn-danger btn-sm"
                                            >
                                                Reject
                                            </button>
                                        </>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => deleteEvent(event.eventId)}
                                        className="btn btn-navy btn-sm"
                                    >
                                        Delete Event
                                    </button>
                                </div>
                            </article>
                        )
                    })}
                </div>
            )}
        </main>
    )
}

export default AdminDashboard
