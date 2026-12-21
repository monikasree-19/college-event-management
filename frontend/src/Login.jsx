import { useState } from 'react'
import API from './services/api'

function Login({ onLogin }) {
    const [isSignup, setIsSignup] = useState(false)
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const saveAuthAndFetchMe = async (cleanEmail, rawPassword) => {
        const token = 'Basic ' + btoa(`${cleanEmail}:${rawPassword}`)
        API.defaults.headers.common.Authorization = token
        try {
            const response = await API.get('/auth/me')
            sessionStorage.setItem('eventhub_auth', token)
            onLogin(response.data)
        } catch (err) {
            delete API.defaults.headers.common.Authorization
            sessionStorage.removeItem('eventhub_auth')
            throw err
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setLoading(true)

        const cleanEmail = email.trim()

        try {
            if (isSignup) {
                await API.post('/auth/register', {
                    name: name.trim(),
                    email: cleanEmail,
                    password
                })
                await saveAuthAndFetchMe(cleanEmail, password)
            } else {
                await saveAuthAndFetchMe(cleanEmail, password)
            }
        } catch (err) {
            if (err.response?.data?.message) {
                setError(err.response.data.message)
            } else if (err.response?.status === 401) {
                setError('Wrong email or password.')
            } else {
                setError('Cannot reach the server.')
            }
        } finally {
            setLoading(false)
        }
    }

    const toggleMode = () => {
        setIsSignup(prev => !prev)
        setError('')
    }

    return (
        <div className="auth-wrapper">
            <div className="auth-card">
                <div className="auth-header">
                    <h2>{isSignup ? 'Create Student Account' : 'Welcome Back'}</h2>
                    <p className="muted-text">
                        {isSignup
                            ? 'Register as a student to join college events, get QR passes, and download certificates.'
                            : 'Sign in with your Admin, Coordinator, or Student account.'}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="form-stack">
                    {isSignup && (
                        <div className="form-group">
                            <label className="form-label" htmlFor="auth-name">Full Name</label>
                            <input
                                id="auth-name"
                                className="input"
                                type="text"
                                placeholder="e.g. Priya Sharma"
                                value={name}
                                onChange={e => setName(e.target.value)}
                                required
                            />
                        </div>
                    )}

                    <div className="form-group">
                        <label className="form-label" htmlFor="auth-email">Email</label>
                        <input
                            id="auth-email"
                            className="input"
                            type="email"
                            placeholder="name@college.com"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="auth-password">Password</label>
                        <input
                            id="auth-password"
                            className="input"
                            type="password"
                            placeholder={isSignup ? 'Minimum 6 characters' : 'Enter your password'}
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            minLength={isSignup ? 6 : undefined}
                            required
                        />
                    </div>

                    {error && <div className="alert alert-error" style={{ marginBottom: 0 }}>{error}</div>}

                    <button type="submit" disabled={loading} className="btn btn-primary btn-block">
                        {loading
                            ? 'Please wait...'
                            : isSignup
                                ? 'Create Student Account'
                                : 'Login'}
                    </button>
                </form>

                <div style={{ textAlign: 'center', marginTop: '18px', fontSize: '14px' }} className="muted-text">
                    {isSignup ? 'Already have an account?' : 'New student?'}{' '}
                    <button
                        type="button"
                        onClick={toggleMode}
                        style={{
                            background: 'none',
                            color: 'var(--primary)',
                            border: 'none',
                            padding: 0,
                            fontWeight: 700,
                            textDecoration: 'underline',
                            cursor: 'pointer',
                            fontSize: '14px'
                        }}
                    >
                        {isSignup ? 'Back to Login' : 'Create Student Account'}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default Login
