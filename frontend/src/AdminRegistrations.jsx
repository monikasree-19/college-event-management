import { useCallback, useEffect, useState } from 'react'
import API from './services/api'
import QrAttendanceScanner from './QrAttendanceScanner'

function AdminRegistrations() {
    const [registrations, setRegistrations] = useState([])
    const [events, setEvents] = useState([])
    const [attendanceByReg, setAttendanceByReg] = useState({})
    const [certificateByReg, setCertificateByReg] = useState({})
    const [loading, setLoading] = useState(true)

    const loadData = useCallback(() => {
        Promise.all([
            API.get('/registrations'),
            API.get('/events')
        ])
            .then(([regsRes, eventsRes]) => {
                const regs = regsRes.data
                const approvedEvents = eventsRes.data.filter(e => e.status === 'APPROVED')
                setRegistrations(regs)
                setEvents(approvedEvents)

                return Promise.all([
                    Promise.all(
                        approvedEvents.map(ev =>
                            API.get(`/attendance/event/${ev.eventId}`).catch(() => ({ data: [] }))
                        )
                    ),
                    Promise.all(
                        approvedEvents.map(ev =>
                            API.get(`/certificates/event/${ev.eventId}`).catch(() => ({ data: [] }))
                        )
                    )
                ])
            })
            .then(([attResults, certResults]) => {
                const attMap = {}
                attResults.forEach(res => {
                    res.data.forEach(a => {
                        if (a.registration?.registrationId) {
                            attMap[a.registration.registrationId] = a
                        }
                    })
                })
                const certMap = {}
                certResults.forEach(res => {
                    res.data.forEach(c => {
                        if (c.registration?.registrationId) {
                            certMap[c.registration.registrationId] = c
                        }
                    })
                })
                setAttendanceByReg(attMap)
                setCertificateByReg(certMap)
            })
            .catch(error => console.error('Error loading registrations:', error))
            .finally(() => setLoading(false))
    }, [])

    useEffect(() => {
        loadData()
    }, [loadData])

    const issueCertificate = async (registrationId) => {
        try {
            await API.post(`/certificates/generate/${registrationId}`)
            loadData()
        } catch (error) {
            alert(error.response?.data?.message || 'Could not issue certificate.')
        }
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
            alert(error.response?.data?.message || 'Could not download certificate PDF.')
        }
    }

    return (
        <main className="page-container">
            <section className="hero-banner">
                <div>
                    <h1>📋 Registration &amp; Attendance Management</h1>
                    <p>Scan QR codes to record attendance, manage certificates, and track student registrations.</p>
                </div>
            </section>

            <QrAttendanceScanner events={events} onMarked={loadData} />

            <div className="section-header">
                <h2>All Registrations</h2>
                <span className="badge badge-primary">Total: {registrations.length}</span>
            </div>

            {loading ? (
                <div className="card">Loading registrations...</div>
            ) : registrations.length === 0 ? (
                <div className="card">No registrations found.</div>
            ) : (
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Reg ID</th>
                                <th>Student Name</th>
                                <th>Email</th>
                                <th>Event</th>
                                <th>QR Token</th>
                                <th>Attendance</th>
                                <th>Certificate</th>
                                <th>Registration Date</th>
                            </tr>
                        </thead>

                        <tbody>
                            {registrations.map(registration => {
                                const att = attendanceByReg[registration.registrationId]
                                const isPresent = att?.attendanceStatus === 'PRESENT'
                                const cert = certificateByReg[registration.registrationId]

                                return (
                                    <tr key={registration.registrationId}>
                                        <td>{registration.registrationId}</td>
                                        <td><strong>{registration.user?.name}</strong></td>
                                        <td>{registration.user?.email}</td>
                                        <td>{registration.event?.eventName}</td>
                                        <td><code>{registration.qrToken}</code></td>
                                        <td>
                                            <span className={`badge ${isPresent ? 'badge-approved' : 'badge-muted'}`}>
                                                {isPresent ? '✅ PRESENT' : 'Not Marked'}
                                            </span>
                                        </td>
                                        <td>
                                            {cert ? (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                                    <code>{cert.certificateCode}</code>
                                                    <button
                                                        type="button"
                                                        onClick={() => downloadCertificatePdf(registration.registrationId, cert.certificateCode)}
                                                        className="btn btn-primary btn-sm"
                                                    >
                                                        PDF
                                                    </button>
                                                </div>
                                            ) : isPresent ? (
                                                <button
                                                    type="button"
                                                    onClick={() => issueCertificate(registration.registrationId)}
                                                    className="btn btn-navy btn-sm"
                                                >
                                                    Issue Certificate
                                                </button>
                                            ) : (
                                                <span className="muted-text">—</span>
                                            )}
                                        </td>
                                        <td>{registration.registrationDate}</td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </main>
    )
}

export default AdminRegistrations
