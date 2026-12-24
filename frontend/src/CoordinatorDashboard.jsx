import { useEffect, useState } from 'react'
import API from './services/api'
import AnalyticsDashboard from './AnalyticsDashboard'
import NotificationsPanel from './NotificationsPanel'
import QrAttendanceScanner from './QrAttendanceScanner'

function CoordinatorDashboard({ user }) {
    const [showAnalytics, setShowAnalytics] = useState(false)
    const [events, setEvents] = useState([])
    const [counts, setCounts] = useState({})
    const [registrationsByEvent, setRegistrationsByEvent] = useState({})
    const [attendanceByEvent, setAttendanceByEvent] = useState({})
    const [certificatesByEvent, setCertificatesByEvent] = useState({})
    const [openRegistrationsFor, setOpenRegistrationsFor] = useState(null)
    const [notifyEventId, setNotifyEventId] = useState('')
    const [notifyMessage, setNotifyMessage] = useState('')
    const [editingEventId, setEditingEventId] = useState(null)

    const emptyForm = {
        eventName: '',
        description: '',
        eventDate: '',
        eventTime: '',
        venue: '',
        capacity: ''
    }

    const [editForm, setEditForm] = useState(emptyForm)
    const [form, setForm] = useState(emptyForm)
    const [message, setMessage] = useState('')
    const [error, setError] = useState('')

    // Load events assigned to the logged-in coordinator
    const loadMyEvents = async () => {
        try {
            const response = await API.get('/events/my', {
                params: {
                    userId: user.userId
                }
            })

            setEvents(response.data)

            const newCounts = {}

            await Promise.all(
                response.data.map(async event => {
                    try {
                        const res = await API.get(
                            `/registrations/event/${event.eventId}/count`
                        )
                        newCounts[event.eventId] = res.data
                    } catch (err) {
                        console.error('Error loading registration count:', err)
                        newCounts[event.eventId] = 0
                    }
                })
            )

            setCounts(newCounts)
            setError('')
        } catch (err) {
            console.error('Error loading coordinator events:', err)
            setError(
                err.response?.data?.message ||
                'Could not load your events.'
            )
        }
    }

    useEffect(() => {
        if (user?.userId) {
            loadMyEvents()
        }
    }, [user?.userId])

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value })
    }

    // Create event and assign it to the logged-in coordinator
    const createEvent = async (e) => {
        e.preventDefault()
        setMessage('')
        setError('')

        try {
            await API.post('/events', {
                ...form,
                capacity: Number(form.capacity),
                coordinator: {
                    userId: user.userId
                }
            })

            setMessage('Event created! It is now PENDING Admin approval.')
            setForm(emptyForm)
            await loadMyEvents()
        } catch (err) {
            console.error('Event creation error:', err)
            setError(err.response?.data?.message || 'Could not create event.')
        }
    }

    const startEdit = (event) => {
        setEditingEventId(event.eventId)

        setEditForm({
            eventName: event.eventName || '',
            description: event.description || '',
            eventDate: event.eventDate || '',
            eventTime: event.eventTime || '',
            venue: event.venue || '',
            capacity: String(event.capacity ?? '')
        })

        setMessage('')
        setError('')
    }

    const saveEdit = async (eventId) => {
        setMessage('')
        setError('')

        try {
            await API.put(`/events/${eventId}`, {
                ...editForm,
                capacity: Number(editForm.capacity),
                coordinator: {
                    userId: user.userId
                }
            })

            setMessage('Event updated successfully!')
            setEditingEventId(null)
            await loadMyEvents()
        } catch (err) {
            setError(err.response?.data?.message || 'Could not update event.')
        }
    }

    const deleteEvent = async (eventId) => {
        if (!window.confirm('Are you sure you want to delete this event?')) {
            return
        }

        setMessage('')
        setError('')

        try {
            await API.delete(`/events/${eventId}`)
            setMessage('Event deleted successfully!')
            await loadMyEvents()
        } catch (err) {
            setError(err.response?.data?.message || 'Could not delete event.')
        }
    }

    const loadEventRegistrationsAndAttendance = async (eventId) => {
        try {
            const [regsRes, attRes, certRes] = await Promise.all([
                API.get(`/registrations/event/${eventId}`),
                API.get(`/attendance/event/${eventId}`),
                API.get(`/certificates/event/${eventId}`).catch(() => ({
                    data: []
                }))
            ])

            const attMap = {}
            attRes.data.forEach(a => {
                if (a.registration?.registrationId) {
                    attMap[a.registration.registrationId] = a
                }
            })

            const certMap = {}
            certRes.data.forEach(c => {
                if (c.registration?.registrationId) {
                    certMap[c.registration.registrationId] = c
                }
            })

            setRegistrationsByEvent(old => ({
                ...old,
                [eventId]: regsRes.data
            }))

            setAttendanceByEvent(old => ({
                ...old,
                [eventId]: attMap
            }))

            setCertificatesByEvent(old => ({
                ...old,
                [eventId]: certMap
            }))
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Could not load registered students.'
            )
        }
    }

    const toggleRegistrations = async (eventId) => {
        if (openRegistrationsFor === eventId) {
            setOpenRegistrationsFor(null)
            return
        }

        await loadEventRegistrationsAndAttendance(eventId)
        setOpenRegistrationsFor(eventId)
    }

    const handleAttendanceMarked = async (attendance) => {
        const eventId = attendance?.registration?.event?.eventId

        if (eventId && openRegistrationsFor === eventId) {
            await loadEventRegistrationsAndAttendance(eventId)
        }
    }

    const markStudentPresent = async (qrToken, eventId) => {
        setMessage('')
        setError('')

        try {
            const res = await API.post('/attendance/scan', {
                qrToken,
                eventId
            })

            setMessage(
                `Marked PRESENT & issued certificate for ${res.data.registration?.user?.name || 'student'}!`
            )

            await loadEventRegistrationsAndAttendance(eventId)
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Could not mark attendance.'
            )
        }
    }

    const issueCertificate = async (registrationId, eventId) => {
        setMessage('')
        setError('')

        try {
            const res = await API.post(
                `/certificates/generate/${registrationId}`
            )

            setMessage(`Certificate issued: ${res.data.certificateCode}`)
            await loadEventRegistrationsAndAttendance(eventId)
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Could not issue certificate.'
            )
        }
    }

    const downloadCertificatePdf = async (registrationId, certificateCode) => {
        try {
            const res = await API.get(
                `/certificates/registration/${registrationId}/pdf`,
                { responseType: 'blob' }
            )

            const url = URL.createObjectURL(res.data)
            const link = document.createElement('a')

            link.href = url
            link.download = `${certificateCode || 'certificate'}.pdf`

            document.body.appendChild(link)
            link.click()
            link.remove()

            URL.revokeObjectURL(url)
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Could not download certificate PDF.'
            )
        }
    }

    const sendEventNotification = async (e) => {
        e.preventDefault()
        setMessage('')
        setError('')

        if (!notifyEventId) {
            setError('Please select an event to notify.')
            return
        }

        try {
            const res = await API.post(
                `/notifications/event/${notifyEventId}`,
                { message: notifyMessage }
            )

            setMessage(res.data.message || 'Notification sent!')
            setNotifyMessage('')
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Could not send notification.'
            )
        }
    }

    const approvedCount = events.filter(
        e => e.status === 'APPROVED'
    ).length

    const pendingCount = events.filter(
        e => e.status === 'PENDING'
    ).length

    const totalRegistered = events.reduce(
        (sum, e) => sum + (counts[e.eventId] ?? 0),
        0
    )

    const statusBadgeClass = (status) => {
        if (status === 'APPROVED') return 'badge-approved'
        if (status === 'REJECTED') return 'badge-rejected'
        return 'badge-pending'
    }

    if (showAnalytics) {
        return (
            <div>
                <div className="page-container" style={{ paddingBottom: 0 }}>
                    <button
                        type="button"
                        onClick={() => setShowAnalytics(false)}
                        className="btn btn-outline btn-sm"
                    >
                        ← Back to Coordinator Dashboard
                    </button>
                </div>

                <AnalyticsDashboard />
            </div>
        )
    }

    return (
        <main className="page-container">

            <section className="hero-banner">
                <div>
                    <h1>📋 Coordinator Dashboard</h1>
                    <p>
                        Welcome, <strong>{user.name}</strong>!
                        Propose events, scan attendance QR codes,
                        and issue certificates.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setShowAnalytics(true)}
                    className="btn btn-outline"
                >
                    📊 View My Event Analytics
                </button>
            </section>

            <section className="kpi-grid">
                <div className="kpi-card">
                    <div className="kpi-label">My Events</div>
                    <div className="kpi-value">{events.length}</div>
                    <small className="muted-text">Assigned to you</small>
                </div>

                <div className="kpi-card">
                    <div className="kpi-label">Approved</div>
                    <div className="kpi-value">{approvedCount}</div>
                    <small className="muted-text">Open to students</small>
                </div>

                <div className="kpi-card">
                    <div className="kpi-label">Pending Approval</div>
                    <div className="kpi-value">{pendingCount}</div>
                    <small className="muted-text">Awaiting Admin review</small>
                </div>

                <div className="kpi-card">
                    <div className="kpi-label">Total Registrations</div>
                    <div className="kpi-value">{totalRegistered}</div>
                    <small className="muted-text">Across your events</small>
                </div>
            </section>

            {message && (
                <div className="alert alert-success">✅ {message}</div>
            )}

            {error && (
                <div className="alert alert-error">❌ {error}</div>
            )}

            <NotificationsPanel />

            <div className="two-col-grid" style={{ marginBottom: '26px' }}>

                <section className="card">
                    <h2 style={{ marginBottom: '12px' }}>
                        ➕ Propose New Event
                    </h2>

                    <form onSubmit={createEvent} className="form-stack">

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

                        <button type="submit" className="btn btn-primary">
                            Submit Event for Approval
                        </button>
                    </form>
                </section>

                <div>

                    <QrAttendanceScanner
                        events={events.filter(e => e.status === 'APPROVED')}
                        onMarked={handleAttendanceMarked}
                    />

                    <section className="card">
                        <h2 style={{ marginBottom: '10px' }}>
                            📢 Notify Registered Students
                        </h2>

                        <form
                            onSubmit={sendEventNotification}
                            className="form-stack"
                        >
                            <select
                                className="select"
                                value={notifyEventId}
                                onChange={e => setNotifyEventId(e.target.value)}
                                required
                            >
                                <option value="">-- Select Your Event --</option>

                                {events.map(ev => (
                                    <option
                                        key={ev.eventId}
                                        value={ev.eventId}
                                    >
                                        {ev.eventName} (
                                        {counts[ev.eventId] ?? 0} registered)
                                    </option>
                                ))}
                            </select>

                            <textarea
                                className="textarea"
                                placeholder="Write an announcement for registered students..."
                                value={notifyMessage}
                                onChange={e => setNotifyMessage(e.target.value)}
                                required
                            />

                            <button type="submit" className="btn btn-navy">
                                Send Notification to Event Students
                            </button>
                        </form>
                    </section>
                </div>
            </div>

            <div className="section-header">
                <h2>📅 My Events</h2>
                <span className="muted-text">
                    {events.length} event(s)
                </span>
            </div>

            {events.length === 0 ? (
                <div className="card">
                    You do not have any events yet. Create one above!
                </div>
            ) : (

                <div className="form-stack" style={{ gap: '20px' }}>

                    {events.map(event => {

                        const registeredCount = counts[event.eventId] ?? 0
                        const totalCapacity = event.capacity ?? 0
                        const seatsLeft = Math.max(
                            0,
                            totalCapacity - registeredCount
                        )

                        const isEditing = editingEventId === event.eventId
                        const eventRegs =
                            registrationsByEvent[event.eventId] || []

                        return (
                            <article key={event.eventId} className="card">

                                {isEditing ? (

                                    <div className="form-stack">
                                        <h3>Edit Event</h3>

                                        <input
                                            className="input"
                                            value={editForm.eventName}
                                            onChange={e => setEditForm({
                                                ...editForm,
                                                eventName: e.target.value
                                            })}
                                            placeholder="Event Name"
                                        />

                                        <textarea
                                            className="textarea"
                                            value={editForm.description}
                                            onChange={e => setEditForm({
                                                ...editForm,
                                                description: e.target.value
                                            })}
                                            placeholder="Description"
                                        />

                                        <input
                                            className="input"
                                            type="date"
                                            value={editForm.eventDate}
                                            onChange={e => setEditForm({
                                                ...editForm,
                                                eventDate: e.target.value
                                            })}
                                        />

                                        <input
                                            className="input"
                                            type="time"
                                            value={editForm.eventTime}
                                            onChange={e => setEditForm({
                                                ...editForm,
                                                eventTime: e.target.value
                                            })}
                                        />

                                        <input
                                            className="input"
                                            value={editForm.venue}
                                            onChange={e => setEditForm({
                                                ...editForm,
                                                venue: e.target.value
                                            })}
                                            placeholder="Venue"
                                        />

                                        <input
                                            className="input"
                                            type="number"
                                            min="1"
                                            value={editForm.capacity}
                                            onChange={e => setEditForm({
                                                ...editForm,
                                                capacity: e.target.value
                                            })}
                                            placeholder="Capacity"
                                        />

                                        <div className="card-actions">
                                            <button
                                                type="button"
                                                onClick={() => saveEdit(event.eventId)}
                                                className="btn btn-success btn-sm"
                                            >
                                                Save Changes
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => setEditingEventId(null)}
                                                className="btn btn-muted btn-sm"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>

                                ) : (

                                    <>
                                        <div className="card-title-row">
                                            <h2>{event.eventName}</h2>

                                            <span className={`badge ${statusBadgeClass(event.status)}`}>
                                                {event.status}
                                            </span>
                                        </div>

                                        <p className="muted-text">
                                            {event.description}
                                        </p>

                                        <div className="meta-list">
                                            <p>
                                                📅 <strong>Date:</strong> {event.eventDate}
                                                &nbsp;|&nbsp;
                                                🕒 <strong>Time:</strong> {event.eventTime}
                                            </p>

                                            <p>
                                                📍 <strong>Venue:</strong> {event.venue}
                                            </p>

                                            <p>
                                                👥 <strong>Capacity:</strong> {totalCapacity}
                                                &nbsp;|&nbsp;
                                                <strong>Registered:</strong> {registeredCount}
                                                &nbsp;|&nbsp;
                                                <strong>Seats left:</strong> {seatsLeft}
                                            </p>
                                        </div>

                                        <div className="card-actions">

                                            <button
                                                type="button"
                                                onClick={() => startEdit(event)}
                                                className="btn btn-primary btn-sm"
                                            >
                                                Edit Event
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => toggleRegistrations(event.eventId)}
                                                className="btn btn-navy btn-sm"
                                            >
                                                {openRegistrationsFor === event.eventId
                                                    ? 'Hide Students'
                                                    : `View Students (${registeredCount})`}
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => deleteEvent(event.eventId)}
                                                className="btn btn-danger btn-sm"
                                            >
                                                Delete Event
                                            </button>
                                        </div>

                                        {openRegistrationsFor === event.eventId && (

                                            <div className="table-wrapper" style={{ marginTop: '16px' }}>

                                                {eventRegs.length === 0 ? (

                                                    <p
                                                        style={{ padding: '16px' }}
                                                        className="muted-text"
                                                    >
                                                        No students registered for this event yet.
                                                    </p>

                                                ) : (

                                                    <table className="data-table">

                                                        <thead>
                                                        <tr>
                                                            <th>Reg ID</th>
                                                            <th>Student Name</th>
                                                            <th>Email</th>
                                                            <th>QR Token</th>
                                                            <th>Attendance</th>
                                                            <th>Certificate</th>
                                                        </tr>
                                                        </thead>

                                                        <tbody>

                                                        {eventRegs.map(reg => {

                                                            const att = attendanceByEvent[event.eventId]?.[reg.registrationId]
                                                            const isPresent = att?.attendanceStatus === 'PRESENT'
                                                            const cert = certificatesByEvent[event.eventId]?.[reg.registrationId]

                                                            return (
                                                                <tr key={reg.registrationId}>

                                                                    <td>{reg.registrationId}</td>

                                                                    <td>
                                                                        <strong>{reg.user?.name}</strong>
                                                                    </td>

                                                                    <td>{reg.user?.email}</td>

                                                                    <td>
                                                                        <code>{reg.qrToken}</code>
                                                                    </td>

                                                                    <td>

                                                                        {isPresent ? (

                                                                            <span className="badge badge-approved">
                                                                                    ✅ PRESENT
                                                                                </span>

                                                                        ) : (

                                                                            <div style={{
                                                                                display: 'flex',
                                                                                alignItems: 'center',
                                                                                gap: '8px',
                                                                                flexWrap: 'wrap'
                                                                            }}>

                                                                                    <span className="badge badge-muted">
                                                                                        Not Marked
                                                                                    </span>

                                                                                {event.status === 'APPROVED' && reg.qrToken && (

                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => markStudentPresent(reg.qrToken, event.eventId)}
                                                                                        className="btn btn-success btn-sm"
                                                                                    >
                                                                                        Mark Present
                                                                                    </button>
                                                                                )}

                                                                            </div>
                                                                        )}

                                                                    </td>

                                                                    <td>

                                                                        {cert ? (

                                                                            <div style={{
                                                                                display: 'flex',
                                                                                alignItems: 'center',
                                                                                gap: '6px',
                                                                                flexWrap: 'wrap'
                                                                            }}>

                                                                                <code>{cert.certificateCode}</code>

                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => downloadCertificatePdf(reg.registrationId, cert.certificateCode)}
                                                                                    className="btn btn-primary btn-sm"
                                                                                >
                                                                                    PDF
                                                                                </button>
                                                                            </div>

                                                                        ) : isPresent ? (

                                                                            <button
                                                                                type="button"
                                                                                onClick={() => issueCertificate(reg.registrationId, event.eventId)}
                                                                                className="btn btn-navy btn-sm"
                                                                            >
                                                                                Issue Certificate
                                                                            </button>

                                                                        ) : (

                                                                            <span className="muted-text">—</span>
                                                                        )}

                                                                    </td>
                                                                </tr>
                                                            )
                                                        })}

                                                        </tbody>
                                                    </table>
                                                )}

                                            </div>
                                        )}
                                    </>
                                )}
                            </article>
                        )
                    })}
                </div>
            )}
        </main>
    )
}

export default CoordinatorDashboard