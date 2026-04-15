import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [forgotModal, setForgotModal] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await login(email, password, rememberMe);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to login');
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '24px', position: 'relative', overflow: 'hidden' }}>
      {/* Background Mesh */}
      <div className="bg-mesh">
        <div className="mesh-orb orb-1" />
        <div className="mesh-orb orb-2" />
        <div className="mesh-orb orb-3" />
      </div>

      <div className="card animate-in" style={{ width: '100%', maxWidth: '420px', position: 'relative', zIndex: 1, backgroundColor: 'var(--surface)' }}>
        <h1 style={{ textAlign: 'center', marginBottom: '8px', color: 'var(--primary)', letterSpacing: '-0.05em' }}>NovaPay</h1>
        <h2 style={{ textAlign: 'center', marginBottom: '32px', fontWeight: '800' }}>Welcome back</h2>
        
        {error && <div style={{ color: 'var(--danger)', marginBottom: '16px', fontSize: '14px', background: 'var(--danger-bg)', padding: '12px', borderRadius: '8px' }}>{error}</div>}
        
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>Email</label>
            <input 
              type="email" 
              className="input-field" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              required 
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>Password</label>
            <input 
              type="password" 
              className="input-field" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              required 
            />
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
              <input type="checkbox" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)} /> Remember me
            </label>
            <a href="#" onClick={(e) => { e.preventDefault(); setForgotModal(true); }}>Forgot password?</a>
          </div>
          
          <button type="submit" className="btn-primary" style={{ marginTop: '8px' }}>Sign In</button>
        </form>
        
        <p style={{ textAlign: 'center', marginTop: '32px', fontSize: '14px', color: 'var(--text-secondary)' }}>
          Don't have an account? <Link to="/register">Sign up</Link>
        </p>
      </div>

      {forgotModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <form className="card" onSubmit={(e) => { e.preventDefault(); showToast('Password reset link sent to your email!'); setForgotModal(false); }} style={{ width: '100%', maxWidth: '400px', margin: '16px' }}>
            <h3 style={{ marginBottom: '16px' }}>Reset Password</h3>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
              Enter your email address and we'll send you a link to reset your password.
            </p>
            <div style={{ marginBottom: '24px' }}>
              <label className="form-label">Email</label>
              <input type="email" className="form-input" required />
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button type="button" className="btn-ghost" style={{ flex: 1 }} onClick={() => setForgotModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary" style={{ flex: 1 }}>Send Link</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Login;
