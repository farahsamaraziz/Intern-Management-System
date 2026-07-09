import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [mode, setMode] = useState('login'); // 'login' | 'setup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, registerAdmin } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user =
        mode === 'login'
          ? await login(email, password)
          : await registerAdmin(name, email, password);
      navigate(user.role === 'admin' ? '/admin' : '/intern');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Intern Tracker</h1>
        <p className="subtitle">
          {mode === 'login' ? 'Sign in to your dashboard' : 'Create the first admin account'}
        </p>

        <form onSubmit={handleSubmit}>
          {mode === 'setup' && (
            <label>
              Full name
              <input value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
          )}
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </label>

          {error && <div className="error-banner">{error}</div>}

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create admin account'}
          </button>
        </form>

        <button className="link-btn" onClick={() => setMode(mode === 'login' ? 'setup' : 'login')}>
          {mode === 'login'
            ? 'First time here? Set up the admin account'
            : 'Already have an account? Sign in'}
        </button>

        <p className="hint">
          Interns don't self-register — an admin creates each intern account from the Admin
          Dashboard.
        </p>
      </div>
    </div>
  );
}
