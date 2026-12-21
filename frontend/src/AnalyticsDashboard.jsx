import { useEffect, useState } from 'react'
import API from './services/api'

function AnalyticsDashboard() {
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const fetchAnalytics = () => {
        API.get('/analytics/overview')
            .then(res => {
                setData(res.data)
                setError('')
            })
            .catch(err => {
                console.error('Error loading analytics:', err)
                setError(err.response?.data?.message || 'Could not load analytics.')
            })
            .finally(() => setLoading(false))
    }

    const loadAnalytics = () => {
        setLoading(true)
        setError('')
        fetchAnalytics()
    }

    useEffect(() => {
        fetchAnalytics()
    }, [])

    const downloadCsv = () => {
        if (!data || !data.events || data.events.length === 0) return

        const headers = [
            'Event ID', 'Event Name', 'Date', 'Venue', 'Status', 'Coordinator',
            'Capacity', 'Registered', 'Seats Left', 'Fill Rate %',
            'Present', 'Attendance Rate %', 'Certificates Issued'
        ]

        const escapeCell = (val) => {
            const text = String(val ?? '').replace(/"/g, '""')
            return `"${text}"`
        }

        const rows = data.events.map(ev => [
            ev.eventId, ev.eventName, ev.eventDate, ev.venue, ev.status,
            ev.coordinatorName, ev.capacity, ev.registeredCount, ev.seatsLeft,
            ev.fillRatePercent, ev.presentCount, ev.attendanceRatePercent,
            ev.certificatesCount
        ].map(escapeCell).join(','))

        const csv = [headers.map(escapeCell).join(','), ...rows].join('\n')
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = 'event-analytics.csv'
        document.body.appendChild(link)
        link.click()
        link.remove()
        URL.revokeObjectURL(url)
    }

    if (loading) {
        return (
            <main className="page-container">
                <div className="card">Loading analytics...</div>
            </main>
        )
    }

    if (error) {
        return (
            <main className="page-container">
                <div className="alert alert-error">{error}</div>
            </main>
        )
    }

    if (!data) {
        return null
    }

    return (
        <main className="page-container">
            <section className="hero-banner">
                <div>
                    <h1>📊 Event &amp; Participation Analytics</h1>
                    <p>
                        {data.scope === 'ALL'
                            ? 'College-wide overview of events, seat utilization, attendance turnout, and certificates.'
                            : 'Analytics summary for your coordinated events.'}
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                        type="button"
                        onClick={loadAnalytics}
                        className="btn btn-outline"
                    >
                        🔄 Refresh
                    </button>
                    {data.events.length > 0 && (
                        <button
                            type="button"
                            onClick={downloadCsv}
                            className="btn btn-success"
                        >
                            ⬇ Export CSV
                        </button>
                    )}
                </div>
            </section>

            {/* KPI Cards */}
            <section className="kpi-grid">
                <div className="kpi-card">
                    <div className="kpi-label">Total Events</div>
                    <div className="kpi-value">{data.totalEvents}</div>
                    <small className="muted-text">
                        ✅ {data.approvedEvents} Approved · ⏳ {data.pendingEvents} Pending · ❌ {data.rejectedEvents} Rejected
                    </small>
                </div>

                <div className="kpi-card">
                    <div className="kpi-label">Total Registrations</div>
                    <div className="kpi-value">{data.totalRegistrations}</div>
                    <small className="muted-text">
                        Out of {data.totalCapacity} total seats ({data.capacityUtilizationPercent}% filled)
                    </small>
                    <ProgressBar percent={data.capacityUtilizationPercent} color="var(--primary)" />
                </div>

                <div className="kpi-card">
                    <div className="kpi-label">Attendance Turnout</div>
                    <div className="kpi-value">{data.totalPresent}</div>
                    <small className="muted-text">
                        {data.attendanceRatePercent}% of registered students attended
                    </small>
                    <ProgressBar percent={data.attendanceRatePercent} color="var(--success)" />
                </div>

                <div className="kpi-card">
                    <div className="kpi-label">Certificates Issued</div>
                    <div className="kpi-value">{data.totalCertificates}</div>
                    <small className="muted-text">
                        {data.scope === 'ALL'
                            ? `${data.totalStudents} registered student account(s)`
                            : 'Issued to verified attendees'}
                    </small>
                </div>
            </section>

            {/* Visual Event Performance Chart */}
            <section className="card" style={{ marginBottom: '24px' }}>
                <h2 style={{ marginBottom: '14px' }}>📈 Seat Fill &amp; Attendance Rate by Event</h2>

                {data.events.length === 0 ? (
                    <p className="muted-text">No events available for analytics yet.</p>
                ) : (
                    data.events.map(ev => (
                        <div key={ev.eventId} style={{
                            marginBottom: '16px',
                            paddingBottom: '14px',
                            borderBottom: '1px solid var(--border)'
                        }}>
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                flexWrap: 'wrap',
                                gap: '8px',
                                marginBottom: '8px'
                            }}>
                                <strong>{ev.eventName}</strong>
                                <span className="muted-text">
                                    Status: <strong>{ev.status}</strong> · {ev.registeredCount}/{ev.capacity} Seats · {ev.presentCount} Present
                                </span>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                                <div>
                                    <small className="muted-text">
                                        Seat Utilization: {ev.fillRatePercent}%
                                    </small>
                                    <ProgressBar percent={ev.fillRatePercent} color="var(--primary)" />
                                </div>
                                <div>
                                    <small className="muted-text">
                                        Attendance Turnout: {ev.attendanceRatePercent}%
                                    </small>
                                    <ProgressBar percent={ev.attendanceRatePercent} color="var(--success)" />
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </section>

            {/* Detailed Table */}
            <section>
                <div className="section-header">
                    <h2>📋 Event Breakdown Table</h2>
                </div>

                {data.events.length === 0 ? (
                    <div className="card">No events found.</div>
                ) : (
                    <div className="table-wrapper">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Event</th>
                                    <th>Date</th>
                                    <th>Status</th>
                                    <th>Coordinator</th>
                                    <th>Capacity</th>
                                    <th>Registered</th>
                                    <th>Seats Left</th>
                                    <th>Present</th>
                                    <th>Turnout %</th>
                                    <th>Certificates</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.events.map(ev => (
                                    <tr key={ev.eventId}>
                                        <td><strong>{ev.eventName}</strong></td>
                                        <td>{ev.eventDate}</td>
                                        <td>{ev.status}</td>
                                        <td>{ev.coordinatorName}</td>
                                        <td>{ev.capacity}</td>
                                        <td>{ev.registeredCount}</td>
                                        <td>{ev.seatsLeft}</td>
                                        <td>{ev.presentCount}</td>
                                        <td>{ev.attendanceRatePercent}%</td>
                                        <td>{ev.certificatesCount}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </main>
    )
}

function ProgressBar({ percent, color }) {
    return (
        <div className="progress-track">
            <div
                className="progress-fill"
                style={{
                    width: `${Math.max(0, Math.min(100, percent || 0))}%`,
                    background: color
                }}
            />
        </div>
    )
}

export default AnalyticsDashboard
