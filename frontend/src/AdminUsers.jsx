import { useEffect, useState } from 'react'
import API from './services/api'

function AdminUsers() {
    const [users, setUsers] = useState([])
    const [loading, setLoading] = useState(true)
    const [form, setForm] = useState({
        name: '',
        email: '',
        password: '',
        role: 'COORDINATOR'
    })
    const [message, setMessage] = useState('')
    const [error, setError] = useState('')

    const loadUsers = () => {
        API.get('/users')
            .then(res => setUsers(res.data))
            .catch(err => {
                console.error('Error loading users:', err)
                setError(err.response?.data?.message || 'Could not load users.')
            })
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        loadUsers()
    }, [])

    const createUser = async (e) => {
        e.preventDefault()
        setMessage('')
        setError('')

        try {
            await API.post('/users', {
                name: form.name.trim(),
                email: form.email.trim(),
                password: form.password,
                role: form.role
            })
            setMessage(`Created ${form.role} account for ${form.name.trim()}!`)
            setForm({
                name: '',
                email: '',
                password: '',
                role: 'COORDINATOR'
            })
            loadUsers()
        } catch (err) {
            setError(err.response?.data?.message || 'Could not create user.')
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
                    <p>Create Coordinator, Student, or Admin accounts and manage role access across EventHub.</p>
                </div>
            </section>

            {message && <div className="alert alert-success">✅ {message}</div>}
            {error && <div className="alert alert-error">❌ {error}</div>}

            <div className="two-col-grid">
                <section className="card">
                    <h2 style={{ marginBottom: '12px' }}>➕ Create User Account</h2>
                    <form onSubmit={createUser} className="form-stack">
                        <input
                            className="input"
                            type="text"
                            placeholder="Full Name"
                            value={form.name}
                            onChange={e => setForm({ ...form, name: e.target.value })}
                            required
                        />
                        <input
                            className="input"
                            type="email"
                            placeholder="Email"
                            value={form.email}
                            onChange={e => setForm({ ...form, email: e.target.value })}
                            required
                        />
                        <input
                            className="input"
                            type="password"
                            placeholder="Password (min 6 characters)"
                            value={form.password}
                            onChange={e => setForm({ ...form, password: e.target.value })}
                            minLength={6}
                            required
                        />
                        <div className="form-group">
                            <label className="form-label">Role</label>
                            <select
                                className="select"
                                value={form.role}
                                onChange={e => setForm({ ...form, role: e.target.value })}
                            >
                                <option value="COORDINATOR">COORDINATOR</option>
                                <option value="STUDENT">STUDENT</option>
                                <option value="ADMIN">ADMIN</option>
                            </select>
                        </div>
                        <button type="submit" className="btn btn-primary">Create User</button>
                    </form>
                </section>

                <section>
                    <div className="section-header" style={{ marginTop: 0 }}>
                        <h2>All Registered Users</h2>
                        <span className="badge badge-primary">{users.length} total</span>
                    </div>

                    {loading ? (
                        <div className="card">Loading users...</div>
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
                                    {users.map(u => (
                                        <tr key={u.userId}>
                                            <td>{u.userId}</td>
                                            <td><strong>{u.name}</strong></td>
                                            <td>{u.email}</td>
                                            <td>
                                                <span className={`badge ${roleBadgeClass(u.role)}`}>
                                                    {u.role}
                                                </span>
                                            </td>
                                            <td>{u.createdAt || '—'}</td>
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
