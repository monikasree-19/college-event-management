import { useState } from 'react'
import API from './services/api'

function CertificateVerifier({ onBack }) {
    const [code, setCode] = useState('')
    const [result, setResult] = useState(null)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const verify = async (e) => {
        e.preventDefault()
        setResult(null)
        setError('')

        const cleanCode = code.trim()
        if (!cleanCode) {
            setError('Please enter a certificate code.')
            return
        }

        setLoading(true)
        try {
            const response = await API.get(
                `/certificates/verify/${encodeURIComponent(cleanCode)}`
            )
            setResult(response.data)
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Certificate not found or invalid code.'
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="page-container" style={{ maxWidth: '680px' }}>
            {onBack && (
                <button
                    type="button"
                    onClick={onBack}
                    className="btn btn-outline btn-sm"
                    style={{ marginBottom: '16px' }}
                >
                    ← Back to Portal
                </button>
            )}

            <div className="card">
                <h1 style={{ fontSize: '24px', marginBottom: '6px' }}>🏅 Certificate Verification</h1>
                <p className="muted-text" style={{ marginBottom: '18px' }}>
                    Enter a unique certificate code (e.g. <code>CERT-1A2B3C4D</code>) to verify its authenticity.
                </p>

                <form onSubmit={verify} className="form-stack">
                    <input
                        className="input"
                        type="text"
                        placeholder="Enter Certificate Code (e.g. CERT-A1B2C3D4)"
                        value={code}
                        onChange={e => setCode(e.target.value)}
                        required
                    />
                    <button type="submit" disabled={loading} className="btn btn-primary">
                        {loading ? 'Verifying...' : 'Verify Certificate'}
                    </button>
                </form>

                {error && (
                    <div className="alert alert-error" style={{ marginTop: '16px', marginBottom: 0 }}>
                        ❌ {error}
                    </div>
                )}

                {result && (
                    <div
                        className="card"
                        style={{
                            marginTop: '18px',
                            borderColor: 'var(--success)',
                            background: 'var(--surface-soft)'
                        }}
                    >
                        <h2 style={{ color: 'var(--success)', marginBottom: '12px' }}>
                            ✅ Valid &amp; Verified Certificate
                        </h2>
                        <div className="meta-list" style={{ margin: 0 }}>
                            <p><strong>Certificate Code:</strong> <code>{result.certificateCode}</code></p>
                            <p><strong>Student Name:</strong> {result.studentName}</p>
                            <p><strong>Event Name:</strong> {result.eventName}</p>
                            <p><strong>Event Date:</strong> {result.eventDate}</p>
                            <p><strong>Venue:</strong> {result.venue}</p>
                            <p><strong>Coordinator:</strong> {result.coordinatorName || 'N/A'}</p>
                            <p><strong>Issued At:</strong> {result.issuedAt}</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

export default CertificateVerifier
