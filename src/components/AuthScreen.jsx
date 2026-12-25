// Professional Login / Registration / Forgot Password screen.
// Connects to Supabase Auth when configured, or uses secure salted PBKDF2-SHA256 local accounts.
import { useState } from 'react';
import { ArrowLeft, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import {
  isSupabaseConfigured,
  loginUser,
  registerUser,
  requestPasswordReset,
} from '../engine/authService';

export function AuthScreen({ onAuthenticated, onBack }) {
  const [tab, setTab] = useState('login'); // login | register | forgot
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (tab === 'login') {
        const session = await loginUser({ identifier, password, remember });
        onAuthenticated(session);
      } else if (tab === 'register') {
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }
        const session = await registerUser({ username, email, password });
        if (session?.needsEmailConfirm) {
          setInfo(session.message);
          setTab('login');
          setIdentifier(email);
          setPassword('');
          setConfirmPassword('');
          return;
        }
        onAuthenticated(session);
      } else {
        const msg = await requestPasswordReset(email);
        setInfo(msg);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page-container" style={{ maxWidth: 480, justifyContent: 'center', minHeight: 'calc(100vh - 64px)' }}>
      <section className="glass-panel" style={{ padding: '32px 28px' }}>
        <button
          type="button"
          className="btn btn-ghost"
          style={{ padding: '6px 12px', fontSize: '0.82rem', marginBottom: 18 }}
          onClick={onBack}
        >
          <ArrowLeft size={14} /> Back
        </button>

        <h1 className="font-display" style={{ margin: '0 0 6px', fontSize: '1.65rem', letterSpacing: '0.06em' }}>
          {tab === 'login' ? 'WARRIOR LOGIN' : tab === 'register' ? 'CREATE ACCOUNT' : 'RESET PASSWORD'}
        </h1>
        <p style={{ margin: '0 0 20px', color: 'var(--text-soft)', fontSize: '0.9rem' }}>
          {isSupabaseConfigured
            ? 'Cloud sync enabled — continue your endless climb on any device.'
            : 'Secured with PBKDF2-SHA256 salted hashing (add Supabase keys in .env for cloud sync).'}
        </p>

        {tab !== 'forgot' && (
          <div className="mode-pills" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', marginBottom: 18 }}>
            <button
              type="button"
              className={`mode-pill ${tab === 'login' ? 'active' : ''}`}
              onClick={() => { setTab('login'); setError(''); setInfo(''); }}
            >
              Login
            </button>
            <button
              type="button"
              className={`mode-pill ${tab === 'register' ? 'active' : ''}`}
              onClick={() => { setTab('register'); setError(''); setInfo(''); }}
            >
              Register
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {tab === 'register' && (
            <label className="auth-field">
              <span>Player Username</span>
              <div className="auth-input-wrap">
                <User size={16} />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ShadowWarrior"
                  autoComplete="username"
                />
              </div>
            </label>
          )}

          {tab === 'login' ? (
            <label className="auth-field">
              <span>Email or Username</span>
              <div className="auth-input-wrap">
                <Mail size={16} />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="username"
                />
              </div>
            </label>
          ) : (
            <label className="auth-field">
              <span>Email Address</span>
              <div className="auth-input-wrap">
                <Mail size={16} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>
            </label>
          )}

          {tab !== 'forgot' && (
            <label className="auth-field">
              <span>Password</span>
              <div className="auth-input-wrap">
                <Lock size={16} />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                />
              </div>
            </label>
          )}

          {tab === 'register' && (
            <label className="auth-field">
              <span>Confirm Password</span>
              <div className="auth-input-wrap">
                <ShieldCheck size={16} />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  autoComplete="new-password"
                />
              </div>
            </label>
          )}

          {tab === 'login' && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-soft)', cursor: 'pointer' }}>
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                Remember me
              </label>
              <button
                type="button"
                style={{ background: 'none', border: 'none', color: 'var(--cyan)', cursor: 'pointer', fontSize: '0.84rem' }}
                onClick={() => { setTab('forgot'); setError(''); setInfo(''); }}
              >
                Forgot password?
              </button>
            </div>
          )}

          {error && (
            <div style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(255,51,102,0.16)', border: '1px solid rgba(255,51,102,0.45)', color: '#ff809f', fontSize: '0.86rem' }}>
              {error}
            </div>
          )}

          {info && (
            <div style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(34,197,94,0.16)', border: '1px solid rgba(34,197,94,0.45)', color: '#4ade80', fontSize: '0.86rem' }}>
              {info}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-lg" disabled={busy} style={{ width: '100%', marginTop: 4 }}>
            {busy
              ? 'Please wait...'
              : tab === 'login'
              ? 'Login'
              : tab === 'register'
              ? 'Create Account'
              : 'Send Reset Link'}
          </button>

          {tab === 'forgot' && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => { setTab('login'); setError(''); setInfo(''); }}
            >
              Back to Login
            </button>
          )}
        </form>
      </section>
    </main>
  );
}

