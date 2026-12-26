
import { useEffect, useState } from 'react'
import API from './services/api'

function AdminUsers() {
    const [users, setUsers] = useState([])
    const [loading, setLoading] = useState(true)
    const [creating, setCreating] = useState(false)

    const [form, setForm] = useState({
        name: '',
        email: '',
        password: ''
    })

    const [message, setMessage] = useState('')
    const [error, setError] = useState('')

    const loadUsers = async () => {
        try {
            const response = await API.get('/users')
            setUsers(response.data)
            setError('')
        } catch (err) {
            console.error('Error loading users:', err)
            setError(err.response?.data?.message || 'Could not load users.')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadUsers()
    }, [])

    const createUser = async (e) => {
        e.preventDefault()
        setMessage('')
        setError('')
        setCreating(true)

        try {
            await API.post('/users', {
                name: form.name.trim(),
                email: form.email.trim().toLowerCase(),
                password: form.password,
                role: 'COORDINATOR'
            })

            setMessage(
                `Coordinator account created for ${form.name.trim()}. An email verification OTP has been sent.`
            )

            setForm({
                name: '',
                email: '',
                password: ''
            })

            await loadUsers()

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Could not create Coordinator account.'
            )
        } finally {
            setCreating(false)
        }
    }

    const roleBadgeClass = (role) => {
        if (role === 'ADMIN') return 'badge-danger'
        if (role === 'COORDINATOR') return 'badge-primary'
        return 'badge-approved'
    }

    return (
        <main className="page-container">

            <section className="hero-banner">
                <div>
                    <h1>👥 User &amp; Role Management</h1>
                    <p>
                        Create Coordinator accounts and manage user access
                        across EventHub.
                    </p>
                </div>
            </section>

            {message && (
                <div className="alert alert-success">
                    ✅ {message}
                </div>
            )}

            {error && (
                <div className="alert alert-error">
                    ❌ {error}
                </div>
            )}

            <div className="two-col-grid">

                <section className="card">
                    <h2 style={{ marginBottom: '12px' }}>
                        ➕ Create Coordinator Account
                    </h2>

                    <form onSubmit={createUser} className="form-stack">

                        <input
                            className="input"
                            type="text"
                            placeholder="Full Name"
                            value={form.name}
                            onChange={e =>
                                setForm({ ...form, name: e.target.value })
                            }
                            required
                        />

                        <input
                            className="input"
                            type="email"
                            placeholder="Coordinator Email"
                            value={form.email}
                            onChange={e =>
                                setForm({ ...form, email: e.target.value })
                            }
                            required
                        />

                        <input
                            className="input"
                            type="password"
                            placeholder="Temporary Password (min 6 characters)"
                            value={form.password}
                            onChange={e =>
                                setForm({ ...form, password: e.target.value })
                            }
                            minLength={6}
                            required
                        />

                        <div className="form-group">
                            <label className="form-label">
                                Assigned Role
                            </label>

                            <input
                                className="input"
                                type="text"
                                value="COORDINATOR"
                                disabled
                            />
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={creating}
                        >
                            {creating ? 'Creating Account...' : 'Create Coordinator'}
                        </button>

                        <p className="muted-text">
                            The Coordinator must verify their email using
                            the OTP before logging in.
                        </p>

                    </form>
                </section>

                <section>
                    <div className="section-header" style={{ marginTop: 0 }}>
                        <h2>All Registered Users</h2>

                        <span className="badge badge-primary">
                            {users.length} total
                        </span>
                    </div>

                    {loading ? (
                        <div className="card">
                            Loading users...
                        </div>
                    ) : users.length === 0 ? (
                        <div className="card">
                            No registered users found.
                        </div>
                    ) : (
                        <div className="table-wrapper">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>User ID</th>
                                        <th>Name</th>
                                        <th>Email</th>
                                        <th>Role</th>
                                        <th>Created At</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {users.map(user => (
                                        <tr key={user.userId}>
                                            <td>{user.userId}</td>
                                            <td>
                                                <strong>{user.name}</strong>
                                            </td>
                                            <td>{user.email}</td>
                                            <td>
                                                <span className={`badge ${roleBadgeClass(user.role)}`}>
                                                    {user.role}
                                                </span>
                                            </td>
                                            <td>{user.createdAt || '—'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

            </div>
        </main>
    )
}

export default AdminUsers
