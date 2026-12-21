import { useEffect, useId, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import API from './services/api'

function QrAttendanceScanner({ events = [], onMarked }) {
    const uniqueId = useId().replace(/:/g, '')
    const cameraElementId = `qr-camera-${uniqueId}`
    const fileElementId = `qr-file-${uniqueId}`

    const [selectedEventId, setSelectedEventId] = useState('')
    const [manualToken, setManualToken] = useState('')
    const [scanning, setScanning] = useState(false)
    const [statusMessage, setStatusMessage] = useState('')
    const [errorMessage, setErrorMessage] = useState('')
    const scannerRef = useRef(null)

    const stopCamera = async () => {
        if (scannerRef.current) {
            try {
                if (scannerRef.current.isScanning) {
                    await scannerRef.current.stop()
                }
                scannerRef.current.clear()
            } catch (err) {
                console.error('Error stopping camera:', err)
            }
            scannerRef.current = null
        }
        setScanning(false)
    }

    useEffect(() => {
        return () => {
            if (scannerRef.current && scannerRef.current.isScanning) {
                scannerRef.current.stop().catch(() => {})
            }
        }
    }, [])

    const submitQrToken = async (token) => {
        setStatusMessage('')
        setErrorMessage('')

        const cleanToken = (token || '').trim()
        if (!cleanToken) {
            setErrorMessage('Please enter or scan a QR token.')
            return
        }

        try {
            const payload = {
                qrToken: cleanToken,
                eventId: selectedEventId ? Number(selectedEventId) : null
            }
            const response = await API.post('/attendance/scan', payload)
            const attendance = response.data
            const studentName = attendance.registration?.user?.name || 'Student'
            const eventName = attendance.registration?.event?.eventName || 'Event'

            setStatusMessage(
                `Attendance marked PRESENT for ${studentName} (${eventName})!`
            )
            setManualToken('')
            if (onMarked) {
                onMarked(attendance)
            }
        } catch (err) {
            setErrorMessage(
                err.response?.data?.message || 'Could not mark attendance.'
            )
        }
    }

    const startCamera = async () => {
        setStatusMessage('')
        setErrorMessage('')

        try {
            const scanner = new Html5Qrcode(cameraElementId)
            scannerRef.current = scanner
            setScanning(true)

            await scanner.start(
                { facingMode: 'environment' },
                { fps: 10, qrbox: { width: 220, height: 220 } },
                async (decodedText) => {
                    await stopCamera()
                    await submitQrToken(decodedText)
                },
                () => {
                    // Ignore frame-by-frame scan misses
                }
            )
        } catch (err) {
            console.error('Camera start failed:', err)
            setScanning(false)
            scannerRef.current = null
            setErrorMessage(
                'Could not start camera. You can still upload a QR image or enter the QR token below.'
            )
        }
    }

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0]
        if (!file) return

        setStatusMessage('')
        setErrorMessage('')

        try {
            const fileScanner = new Html5Qrcode(fileElementId)
            const decodedText = await fileScanner.scanFile(file, false)
            fileScanner.clear()
            await submitQrToken(decodedText)
        } catch (err) {
            console.error('QR image scan failed:', err)
            setErrorMessage(
                'Could not read a QR code from that image. Please try another QR image or enter the token manually.'
            )
        } finally {
            e.target.value = ''
        }
    }

    return (
        <section className="card" style={{ marginBottom: '24px' }}>
            <h2 style={{ marginBottom: '6px' }}>📷 QR Attendance Scanner</h2>
            <p className="muted-text" style={{ marginBottom: '14px' }}>
                Scan a student&apos;s QR pass using your camera, upload their QR PNG image, or paste their QR token.
            </p>

            <div className="form-group" style={{ marginBottom: '14px', maxWidth: '420px' }}>
                <label className="form-label" htmlFor={`event-filter-${uniqueId}`}>
                    Verify for Event (Optional)
                </label>
                <select
                    id={`event-filter-${uniqueId}`}
                    className="select"
                    value={selectedEventId}
                    onChange={e => setSelectedEventId(e.target.value)}
                >
                    <option value="">Any Approved Event</option>
                    {events.map(ev => (
                        <option key={ev.eventId} value={ev.eventId}>
                            {ev.eventName} ({ev.eventDate})
                        </option>
                    ))}
                </select>
            </div>

            <div className="card-actions" style={{ marginTop: 0, marginBottom: '14px' }}>
                {!scanning ? (
                    <button
                        type="button"
                        onClick={startCamera}
                        className="btn btn-primary"
                    >
                        Start Camera Scanner
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={stopCamera}
                        className="btn btn-danger"
                    >
                        Stop Camera
                    </button>
                )}

                <label className="btn btn-navy" style={{ cursor: 'pointer' }}>
                    Upload QR Image
                    <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        style={{ display: 'none' }}
                    />
                </label>
            </div>

            <div
                id={cameraElementId}
                style={{
                    maxWidth: '320px',
                    marginBottom: scanning ? '14px' : '0'
                }}
            />
            <div id={fileElementId} style={{ display: 'none' }} />

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '10px' }}>
                <input
                    className="input"
                    type="text"
                    placeholder="Or paste QR Token (e.g. EVT-...)"
                    value={manualToken}
                    onChange={e => setManualToken(e.target.value)}
                    style={{ flex: '1', minWidth: '220px' }}
                />
                <button
                    type="button"
                    onClick={() => submitQrToken(manualToken)}
                    className="btn btn-success"
                >
                    Mark Present
                </button>
            </div>

            {statusMessage && (
                <div className="alert alert-success" style={{ marginTop: '14px', marginBottom: 0 }}>
                    ✅ {statusMessage}
                </div>
            )}

            {errorMessage && (
                <div className="alert alert-error" style={{ marginTop: '14px', marginBottom: 0 }}>
                    ❌ {errorMessage}
                </div>
            )}
        </section>
    )
}

export default QrAttendanceScanner
