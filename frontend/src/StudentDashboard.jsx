import { useCallback, useEffect, useState } from 'react'
import API from './services/api'
import NotificationsPanel from './NotificationsPanel'

function StudentDashboard({ studentId }) {
    const [counts, setCounts] = useState({})
    const [events, setEvents] = useState([])
    const [registrations, setRegistrations] = useState([])
    const [attendanceByReg, setAttendanceByReg] = useState({})
    const [certificateByReg, setCertificateByReg] = useState({})
    const [qrUrls, setQrUrls] = useState({})
    const [openQrRegId, setOpenQrRegId] = useState(null)
    const [notifRefreshKey, setNotifRefreshKey] = useState(0)
    const [loading, setLoading] = useState(true)
    const [message, setMessage] = useState('')

    const loadEvents = useCallback(() => {
        API.get('/events')
            .then(response => {
                const approvedEvents = response.data.filter(
                    event => event.status === 'APPROVED'
                )

                setEvents(approvedEvents)
                approvedEvents.forEach(event =>
                    API.get(`/registrations/event/${event.eventId}/count`)
                        .then(res => setCounts(old => ({ ...old, [event.eventId]: res.data })))
                        .catch(err => console.error('Error loading count:', err))
                )
            })
            .catch(error => console.error('Error loading events:', error))
            .finally(() => setLoading(false))
    }, [])

    const loadRegistrations = useCallback(() => {
        API.get(`/registrations/student/${studentId}`)
            .then(async response => {
                const regs = response.data
                setRegistrations(regs)

                const details = await Promise.all(
                    regs.map(async reg => {
                        const attRes = await API.get(`/attendance/registration/${reg.registrationId}`)
                            .catch(() => ({ data: null }))
                        const att = attRes.data
                        let cert = null
                        if (att?.attendanceStatus === 'PRESENT') {
                            const certRes = await API.get(`/certificates/registration/${reg.registrationId}`)
                                .catch(() => ({ data: null }))
                            cert = certRes.data
                        }
                        return { regId: reg.registrationId, att, cert }
                    })
                )

                const attMap = {}
                const certMap = {}
                details.forEach(({ regId, att, cert }) => {
                    if (att) attMap[regId] = att
                    if (cert) certMap[regId] = cert
                })
                setAttendanceByReg(attMap)
                setCertificateByReg(certMap)
            })
            .catch(error => console.error('Error loading registrations:', error))
    }, [studentId])

    const toggleQrPass = async (registrationId) => {
        if (openQrRegId === registrationId) {
            setOpenQrRegId(null)
            return
        }

        if (!qrUrls[registrationId]) {
            try {
                const res = await API.get(`/registrations/${registrationId}/qr`, {
                    responseType: 'blob'
                })
                const blobUrl = URL.createObjectURL(res.data)
                setQrUrls(old => ({ ...old, [registrationId]: blobUrl }))
            } catch (error) {
                setMessage(error.response?.data?.message || 'Could not load QR pass.')
                return
            }
        }
        setOpenQrRegId(registrationId)
    }

    const downloadCertificatePdf = async (registrationId, certificateCode) => {
        try {
            const res = await API.get(`/certificates/registration/${registrationId}/pdf`, {
                responseType: 'blob'
            })
            const url = URL.createObjectURL(res.data)
            const link = document.createElement('a')
            link.href = url
            link.download = `${certificateCode || 'certificate'}.pdf`
            document.body.appendChild(link)
            link.click()
            link.remove()
            URL.revokeObjectURL(url)
        } catch (error) {
            setMessage(error.response?.data?.message || 'Could not download certificate PDF.')
        }
    }

    useEffect(() => {
        loadEvents()
        loadRegistrations()
    }, [loadEvents, loadRegistrations])

    const registerEvent = async (eventId) => {
        try {
            await API.post('/registrations', {
                user: { userId: studentId },
                event: { eventId: eventId }
            })

            setMessage('Successfully registered!')
            loadEvents()
            loadRegistrations()
            setNotifRefreshKey(k => k + 1)

        } catch (error) {
            console.error(error)

            setMessage(
                error.response?.data?.message ||
                'Registration failed.'
            )

            loadEvents()
            loadRegistrations()
        }
    }

    const cancelRegistration = async (id) => {
        if (!window.confirm('Cancel this registration?')) return
        try {
            await API.delete(`/registrations/${id}`)
            setMessage('Registration cancelled.')
            loadEvents()
            loadRegistrations()
            setNotifRefreshKey(k => k + 1)
        } catch (error) {
            setMessage(error.response?.data?.message || 'Could not cancel.')
        }
    }

    const presentCount = registrations.filter(
        r => attendanceByReg[r.registrationId]?.attendanceStatus === 'PRESENT'
    ).length
    const certificatesCount = registrations.filter(
        r => Boolean(certificateByReg[r.registrationId])
    ).length

    return (
        <main className="page-container">
            <section className="hero-banner">
                <div>
                    <h1>🎓 Student Dashboard</h1>
                    <p>Explore upcoming college events, access your entry QR passes, and download verified certificates.</p>
                </div>
            </section>

            <section className="kpi-grid">
                <div className="kpi-card">
                    <div className="kpi-label">Available Events</div>
                    <div className="kpi-value">{events.length}</div>
                    <small className="muted-text">Approved for registration</small>
                </div>
                <div className="kpi-card">
                    <div className="kpi-label">My Registrations</div>
                    <div className="kpi-value">{registrations.length}</div>
                    <small className="muted-text">Active event passes</small>
                </div>
                <div className="kpi-card">
                    <div className="kpi-label">Events Attended</div>
                    <div className="kpi-value">{presentCount}</div>
                    <small className="muted-text">Marked via QR attendance</small>
                </div>
                <div className="kpi-card">
                    <div className="kpi-label">Certificates Earned</div>
                    <div className="kpi-value">{certificatesCount}</div>
                    <small className="muted-text">Ready for PDF download</small>
                </div>
            </section>

            <NotificationsPanel refreshKey={notifRefreshKey} />

            {message && <div className="alert alert-info">{message}</div>}

            <div className="section-header">
                <h2>Available College Events</h2>
                <span className="muted-text">{events.length} approved event(s)</span>
            </div>

            {loading ? (
                <div className="card">Loading events...</div>
            ) : events.length === 0 ? (
                <div className="card">No approved events available currently.</div>
            ) : (
                <div className="card-grid">
                    {events.map(event => {
                        const registeredCount = counts[event.eventId] ?? 0
                        const totalCapacity = event.capacity ?? 0
                        const seatsLeft = Math.max(0, totalCapacity - registeredCount)
                        const isFull = seatsLeft === 0
                        const isAlreadyRegistered = registrations.some(
                            r => r.event?.eventId === event.eventId
                        )
                        const isDisabled = isAlreadyRegistered || isFull

                        return (
                            <article key={event.eventId} className="card">
                                <div className="card-title-row">
                                    <h2>{event.eventName}</h2>
                                    <span className={`badge ${isAlreadyRegistered ? 'badge-primary' : isFull ? 'badge-danger' : 'badge-approved'}`}>
                                        {isAlreadyRegistered ? 'Registered' : isFull ? 'Full' : `${seatsLeft} left`}
                                    </span>
                                </div>

                                <p className="muted-text">{event.description}</p>

                                <div className="meta-list">
                                    <p>📅 <strong>Date:</strong> {event.eventDate}</p>
                                    <p>🕒 <strong>Time:</strong> {event.eventTime}</p>
                                    <p>📍 <strong>Venue:</strong> {event.venue}</p>
                                    <p>👥 <strong>Capacity:</strong> {seatsLeft} of {totalCapacity} seats left</p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => registerEvent(event.eventId)}
                                    disabled={isDisabled}
                                    className={`btn btn-block ${isAlreadyRegistered ? 'btn-muted' : isFull ? 'btn-danger' : 'btn-primary'}`}
                                >
                                    {isAlreadyRegistered
                                        ? 'Already Registered'
                                        : isFull
                                            ? 'Event Full'
                                            : 'Register Now'}
                                </button>
                            </article>
                        )
                    })}
                </div>
            )}

            <div className="section-header">
                <h2>📋 My Registrations</h2>
                <span className="muted-text">{registrations.length} registration(s)</span>
            </div>

            {registrations.length === 0 ? (
                <div className="card">You haven&apos;t registered for any events yet.</div>
            ) : (
                <div className="card-grid">
                    {registrations.map(registration => {
                        const attendance = attendanceByReg[registration.registrationId]
                        const isPresent = attendance?.attendanceStatus === 'PRESENT'
                        const certificate = certificateByReg[registration.registrationId]
                        const isQrOpen = openQrRegId === registration.registrationId
                        const qrUrl = qrUrls[registration.registrationId]

                        return (
                            <article key={registration.registrationId} className="card">
                                <div className="card-title-row">
                                    <h3>{registration.event.eventName}</h3>
                                    <span className={`badge ${isPresent ? 'badge-approved' : 'badge-muted'}`}>
                                        {isPresent ? '✅ PRESENT' : '⏳ Pending'}
                                    </span>
                                </div>

                                <div className="meta-list">
                                    <p>📅 <strong>Date:</strong> {registration.event.eventDate}</p>
                                    <p>🕒 <strong>Time:</strong> {registration.event.eventTime}</p>
                                    <p>📍 <strong>Venue:</strong> {registration.event.venue}</p>
                                    <p>🆔 <strong>Registration ID:</strong> {registration.registrationId}</p>
                                    {certificate && (
                                        <p>🏅 <strong>Certificate:</strong> <code>{certificate.certificateCode}</code></p>
                                    )}
                                </div>

                                <div className="card-actions">
                                    <button
                                        type="button"
                                        onClick={() => toggleQrPass(registration.registrationId)}
                                        className="btn btn-primary btn-sm"
                                    >
                                        {isQrOpen ? 'Hide QR Pass' : '🎫 Show QR Pass'}
                                    </button>

                                    {certificate && (
                                        <button
                                            type="button"
                                            onClick={() => downloadCertificatePdf(
                                                registration.registrationId,
                                                certificate.certificateCode
                                            )}
                                            className="btn btn-success btn-sm"
                                        >
                                            📄 Download PDF Certificate
                                        </button>
                                    )}

                                    {!isPresent && (
                                        <button
                                            type="button"
                                            onClick={() => cancelRegistration(registration.registrationId)}
                                            className="btn btn-danger btn-sm"
                                        >
                                            Cancel Registration
                                        </button>
                                    )}
                                </div>

                                {isQrOpen && qrUrl && (
                                    <div className="qr-pass-box">
                                        <p style={{ fontWeight: 700 }}>Entry QR Pass</p>
                                        <img
                                            src={qrUrl}
                                            alt={`QR Pass for ${registration.event.eventName}`}
                                        />
                                        <p style={{ fontSize: '13px', marginBottom: '10px', wordBreak: 'break-all' }}>
                                            QR Token: <code>{registration.qrToken}</code>
                                        </p>
                                        <a
                                            href={qrUrl}
                                            download={`qr-pass-reg-${registration.registrationId}.png`}
                                            className="btn btn-navy btn-sm"
                                        >
                                            Download QR PNG
                                        </a>
                                    </div>
                                )}
                            </article>
                        )
                    })}
                </div>
            )}
        </main>
    )
}

export default StudentDashboard
