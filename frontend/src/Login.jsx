
import { useState } from 'react'
import API from './services/api'

function Login({ onLogin }) {
    const [isSignup, setIsSignup] = useState(false)
    const [isOtpStep, setIsOtpStep] = useState(false)

    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [otp, setOtp] = useState('')

    const [error, setError] = useState('')
    const [message, setMessage] = useState('')
    const [loading, setLoading] = useState(false)

    const cleanEmail = email.trim().toLowerCase()

    const saveAuthAndFetchMe = async () => {
        const token = 'Basic ' + btoa(`${cleanEmail}:${password}`)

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
        setMessage('')
        setLoading(true)

        try {
            if (isSignup) {
                await API.post('/auth/register', {
                    name: name.trim(),
                    email: cleanEmail,
                    password
                })

                setIsOtpStep(true)
                setMessage('OTP sent to your email. Please verify your account.')

            } else {
                await saveAuthAndFetchMe()
            }

        } catch (err) {
            if (!isSignup && err.response?.status === 403) {
                setIsOtpStep(true)
                setOtp('')
                setMessage(
                    'Your email is not verified. Please enter the OTP sent to your email.'
                )

                try {
                    await API.post('/auth/resend-otp', {
                        email: cleanEmail
                    })
                    setMessage('Your email is not verified. A new OTP has been sent.')
                } catch (otpError) {
                    setError(
                        otpError.response?.data?.message ||
                        'Unable to send OTP. Please try again later.'
                    )
                }

            } else {
                setError(
                    err.response?.data?.message ||
                    'Something went wrong. Please try again.'
                )
            }

        } finally {
            setLoading(false)
        }
    }

    const handleVerifyOtp = async (e) => {
        e.preventDefault()
        setError('')
        setMessage('')
        setLoading(true)

        try {
            await API.post('/auth/verify-otp', {
                email: cleanEmail,
                otp: otp.trim()
            })

            setMessage('Email verified successfully! Logging you in...')

            await saveAuthAndFetchMe()

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'OTP verification failed. Please try again.'
            )

        } finally {
            setLoading(false)
        }
    }

    const handleResendOtp = async () => {
        setError('')
        setMessage('')
        setLoading(true)

        try {
            const response = await API.post('/auth/resend-otp', {
                email: cleanEmail
            })

            setMessage(response.data.message)

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to resend OTP. Please try again.'
            )

        } finally {
            setLoading(false)
        }
    }

    const toggleMode = () => {
        setIsSignup(prev => !prev)
        setIsOtpStep(false)
        setOtp('')
        setError('')
        setMessage('')
    }

    return (
        <div className="auth-wrapper">
            <div className="auth-card">

                <div className="auth-header">
                    <h2>
                        {isOtpStep
                            ? 'Verify Your Email'
                            : isSignup
                                ? 'Create Student Account'
                                : 'Welcome Back'}
                    </h2>

                    <p className="muted-text">
                        {isOtpStep
                            ? `Enter the 6-digit OTP sent to ${email}`
                            : isSignup
                                ? 'Register as a student to join college events, get QR passes, and download certificates.'
                                : 'Sign in with your Admin, Coordinator, or Student account.'}
                    </p>
                </div>

                {!isOtpStep ? (

                    <form onSubmit={handleSubmit} className="form-stack">

                        {isSignup && (
                            <div className="form-group">
                                <label className="form-label" htmlFor="auth-name">
                                    Full Name
                                </label>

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
                            <label className="form-label" htmlFor="auth-email">
                                Email
                            </label>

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
                            <label className="form-label" htmlFor="auth-password">
                                Password
                            </label>

                            <input
                                id="auth-password"
                                className="input"
                                type="password"
                                placeholder={isSignup
                                    ? 'Minimum 6 characters'
                                    : 'Enter your password'}
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                minLength={isSignup ? 6 : undefined}
                                required
                            />
                        </div>

                        {error && (
                            <div className="alert alert-error">
                                {error}
                            </div>
                        )}

                        {message && (
                            <div className="alert alert-success">
                                {message}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="btn btn-primary btn-block"
                        >
                            {loading
                                ? 'Please wait...'
                                : isSignup
                                    ? 'Create Student Account'
                                    : 'Login'}
                        </button>

                    </form>

                ) : (

                    <form onSubmit={handleVerifyOtp} className="form-stack">

                        <div className="form-group">
                            <label className="form-label" htmlFor="auth-otp">
                                Enter 6-digit OTP
                            </label>

                            <input
                                id="auth-otp"
                                className="input"
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                pattern="[0-9]{6}"
                                placeholder="Enter OTP"
                                value={otp}
                                onChange={e => setOtp(
                                    e.target.value.replace(/\D/g, '').slice(0, 6)
                                )}
                                required
                            />
                        </div>

                        {error && (
                            <div className="alert alert-error">
                                {error}
                            </div>
                        )}

                        {message && (
                            <div className="alert alert-success">
                                {message}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading || otp.length !== 6}
                            className="btn btn-primary btn-block"
                        >
                            {loading ? 'Verifying...' : 'Verify OTP'}
                        </button>

                        <button
                            type="button"
                            onClick={handleResendOtp}
                            disabled={loading}
                            className="btn btn-block"
                        >
                            Resend OTP
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setIsOtpStep(false)
                                setOtp('')
                                setError('')
                                setMessage('')
                            }}
                            className="btn btn-block"
                        >
                            Back
                        </button>

                    </form>
                )}

                {!isOtpStep && (
                    <div
                        style={{
                            textAlign: 'center',
                            marginTop: '18px',
                            fontSize: '14px'
                        }}
                        className="muted-text"
                    >
                        {isSignup
                            ? 'Already have an account?'
                            : 'New student?'}{' '}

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
                            {isSignup
                                ? 'Back to Login'
                                : 'Create Student Account'}
                        </button>
                    </div>
                )}

            </div>
        </div>
    )
}

export default Login
