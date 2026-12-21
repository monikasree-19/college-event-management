import { useEffect, useState } from 'react'
import AdminDashboard from './AdminDashboard'
import AdminRegistrations from './AdminRegistrations'
import AdminUsers from './AdminUsers'
import AnalyticsDashboard from './AnalyticsDashboard'
import CertificateVerifier from './CertificateVerifier'
import CoordinatorDashboard from './CoordinatorDashboard'
import StudentDashboard from './StudentDashboard'
import Login from './Login'
import API from './services/api'
import './App.css'

function App() {
    const [user, setUser] = useState(null)
    const [restoring, setRestoring] = useState(() => Boolean(sessionStorage.getItem('eventhub_auth')))
    const [page, setPage] = useState('ADMIN')
    const [showVerifier, setShowVerifier] = useState(false)

    useEffect(() => {
        const savedToken = sessionStorage.getItem('eventhub_auth')
        if (!savedToken) {
            return
        }
        API.defaults.headers.common.Authorization = savedToken
        API.get('/auth/me')
            .then(res => setUser(res.data))
            .catch(() => {
                delete API.defaults.headers.common.Authorization
                sessionStorage.removeItem('eventhub_auth')
            })
            .finally(() => setRestoring(false))
    }, [])

    const logout = () => {
        delete API.defaults.headers.common.Authorization
        sessionStorage.removeItem('eventhub_auth')
        setUser(null)
        setPage('ADMIN')
        setShowVerifier(false)
    }

    const handleLogin = (loggedUser) => {
        setUser(loggedUser)
        setShowVerifier(false)
    }

    return (
        <>
            <header className="navbar">
                <div className="navbar-brand">
                    <h2>🎓 EventHub</h2>
                </div>

                <div className="navbar-actions">
                    <button
                        type="button"
                        onClick={() => setShowVerifier(prev => !prev)}
                        className={`nav-pill ${showVerifier ? 'active' : ''}`}
                    >
                        {showVerifier ? '← Back to Portal' : '🏅 Verify Certificate'}
                    </button>

                    {user && (
                        <>
                            {!showVerifier && user.role === 'ADMIN' && (
                                <nav className="nav-pills" aria-label="Admin Navigation">
                                    <button
                                        type="button"
                                        onClick={() => setPage('ADMIN')}
                                        className={`nav-pill ${page === 'ADMIN' ? 'active' : ''}`}
                                    >
                                        Events
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPage('REGISTRATIONS')}
                                        className={`nav-pill ${page === 'REGISTRATIONS' ? 'active' : ''}`}
                                    >
                                        Registrations &amp; QR
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPage('ANALYTICS')}
                                        className={`nav-pill ${page === 'ANALYTICS' ? 'active' : ''}`}
                                    >
                                        Analytics
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPage('USERS')}
                                        className={`nav-pill ${page === 'USERS' ? 'active' : ''}`}
                                    >
                                        Users &amp; Roles
                                    </button>
                                </nav>
                            )}

                            <span className="role-chip">{user.role}</span>

                            <button
                                type="button"
                                onClick={logout}
                                className="btn btn-outline btn-sm"
                            >
                                Logout ({user.name})
                            </button>
                        </>
                    )}
                </div>
            </header>

            {showVerifier ? (
                <CertificateVerifier />
            ) : restoring ? (
                <div className="page-container">
                    <div className="card">Checking login session...</div>
                </div>
            ) : !user ? (
                <Login onLogin={handleLogin} />
            ) : user.role === 'STUDENT' ? (
                <StudentDashboard studentId={user.userId} />
            ) : user.role === 'COORDINATOR' ? (
                <CoordinatorDashboard user={user} />
            ) : page === 'ADMIN' ? (
                <AdminDashboard />
            ) : page === 'ANALYTICS' ? (
                <AnalyticsDashboard />
            ) : page === 'USERS' ? (
                <AdminUsers />
            ) : (
                <AdminRegistrations />
            )}
        </>
    )
}

export default App
