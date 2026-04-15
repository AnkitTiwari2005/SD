import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';
import { useNavigate } from 'react-router-dom';

const ToggleRow = ({ label, description, checked, onChange }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 0', borderBottom: '1px solid var(--border)' }}>
    <div>
      <div style={{ fontWeight: '600', marginBottom: '4px', fontSize: '15px' }}>{label}</div>
      <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{description}</div>
    </div>
    <label style={{ position: 'relative', display: 'inline-block', width: '48px', height: '26px' }}>
      <input type="checkbox" style={{ opacity: 0, width: 0, height: 0 }} checked={checked} onChange={onChange} />
      <span style={{ 
        position: 'absolute', 
        cursor: 'pointer', 
        top: 0, left: 0, right: 0, bottom: 0, 
        backgroundColor: checked ? 'var(--primary)' : 'var(--border)', 
        borderRadius: '26px', 
        transition: '0.3s cubic-bezier(0.4, 0, 0.2, 1)' 
      }}>
        <span style={{ 
          position: 'absolute', 
          height: '20px', 
          width: '20px', 
          left: checked ? '24px' : '3px', 
          bottom: '3px', 
          backgroundColor: 'white', 
          borderRadius: '50%', 
          transition: '0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
        }}></span>
      </span>
    </label>
  </div>
);

const Profile = () => {
  const { user, login, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [prefs, setPrefs] = useState({
    twoFactor: false, emailAlerts: true, smsAlerts: false, pushNotifications: true, marketingEmails: false
  });

  const [modal, setModal] = useState(null); // 'edit', 'password', 'delete'
  const [name, setName] = useState(user?.name || '');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [accounts, setAccounts] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prefsRes, accRes] = await Promise.all([
          api.get('/auth/preferences'),
          api.get('/accounts')
        ]);
        setPrefs(prefsRes.data);
        setAccounts(accRes.data);
      } catch (err) { }
    };
    fetchData();
  }, []);

  const togglePref = async (key) => {
    const updated = { ...prefs, [key]: !prefs[key] };
    setPrefs(updated);
    try {
      await api.put('/auth/preferences', updated);
      showToast('Preferences saved successfully');
    } catch { showToast('Failed to save preferences', 'error'); }
  };

  const updateProfile = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/profile', { name });
      login(data.token); // refresh context
      showToast('Profile updated');
      setModal(null);
    } catch (e) { showToast(e.response?.data?.message || 'Update failed', 'error'); }
  };

  const updatePassword = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/password', { oldPassword, newPassword });
      showToast('Password changed successfully');
      setModal(null);
    } catch (e) { showToast(e.response?.data?.message || 'Change failed', 'error'); }
  };

  const deleteAccount = async () => {
    try {
      await api.delete('/auth/account');
      showToast('Account permanently deleted', 'success');
      logout();
      navigate('/login');
    } catch (e) { showToast('Deletion failed', 'error'); }
  };

  return (
    <div style={{ maxWidth: '640px' }}>
      <h1 style={{ marginBottom: '32px' }}>Profile & Settings</h1>
      
      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '24px', marginBottom: '32px' }}>
        <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px', fontWeight: 'bold' }}>
          {user?.name?.charAt(0) || 'A'}
        </div>
        <div style={{ flex: 1 }}>
          <h2 style={{ marginBottom: '4px' }}>{user?.name}</h2>
          <div style={{ color: 'var(--text-secondary)', marginBottom: '4px' }}>{user?.email}</div>
          <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Customer ID: #{user?._id?.slice(-8)}</div>
        </div>
        <button className="btn-ghost" onClick={() => { setName(user?.name); setModal('edit'); }}>Edit Profile</button>
      </div>

      {/* Account Identifiers Section */}
      <div className="card animate-in delay-1" style={{ marginBottom: '32px' }}>
        <h3 style={{ marginBottom: '16px' }}>Your Official Routing Numbers</h3>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '20px' }}>
          Provide these 8-digit numbers to others to receive P2P transfers via NovaPay.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {accounts.map(acc => (
            <div key={acc._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px', background: 'var(--primary-light)', borderRadius: '18px', border: '1px solid var(--border)' }}>
              <div>
                <div style={{ fontWeight: '700', fontSize: '12px', textTransform: 'uppercase', color: 'var(--primary)', letterSpacing: '0.05em' }}>{acc.type}</div>
                <div style={{ fontSize: '22px', fontWeight: '800', letterSpacing: '2px', marginTop: '4px', color: 'var(--text-primary)', fontFamily: 'monospace' }}>{acc.accountNumber}</div>
                <div style={{ fontSize: '11px', color: 'var(--success)', fontWeight: '700', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                   <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--success)' }} />
                   OFFICIAL LEDGER ID
                </div>
              </div>
              <button 
                className="btn-primary" 
                style={{ fontSize: '12px', padding: '8px 16px', borderRadius: '10px' }}
                onClick={() => {
                  navigator.clipboard.writeText(acc.accountNumber);
                  showToast('Routing number copied to clipboard', 'success');
                }}
              >
                Copy
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{ marginBottom: '32px' }}>
        <h3 style={{ marginBottom: '16px' }}>Security Configuration</h3>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', borderBottom: '1px solid var(--border)' }}>
          <div>
            <div style={{ fontWeight: '500' }}>Change Password</div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Secure your account</div>
          </div>
          <button className="btn-ghost" style={{ padding: '6px 12px' }} onClick={() => setModal('password')}>Update</button>
        </div>
        <ToggleRow label="Two-Factor Authentication" description="Require a security code when logging in" checked={prefs.twoFactor} onChange={() => togglePref('twoFactor')} />
      </div>

      <div className="card" style={{ marginBottom: '32px' }}>
        <h3 style={{ marginBottom: '16px' }}>Notification Preferences</h3>
        <ToggleRow label="Email Alerts" description="Receive account summaries via email" checked={prefs.emailAlerts} onChange={() => togglePref('emailAlerts')} />
        <ToggleRow label="SMS Alerts" description="Get text messages for security events" checked={prefs.smsAlerts} onChange={() => togglePref('smsAlerts')} />
        <ToggleRow label="Push Notifications" description="App notifications for every transaction" checked={prefs.pushNotifications} onChange={() => togglePref('pushNotifications')} />
        <ToggleRow label="Marketing Emails" description="Receive offers and newsletter" checked={prefs.marketingEmails} onChange={() => togglePref('marketingEmails')} />
      </div>

      <div className="card" style={{ border: '1px solid var(--danger)', background: 'var(--surface)' }}>
        <h3 style={{ color: 'var(--danger)', marginBottom: '16px' }}>Danger Zone</h3>
        <p style={{ fontSize: '14px', marginBottom: '24px', color: 'var(--text-secondary)' }}>
          Once you delete your account, there is no going back. Please be certain.
        </p>
        <button className="btn-ghost" style={{ color: 'var(--danger)' }} onClick={() => setModal('delete')}>Close Account</button>
      </div>

      {/* Modals */}
      {modal === 'edit' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <form className="card" onSubmit={updateProfile} style={{ width: '100%', maxWidth: '400px', margin: '16px' }}>
            <h3 style={{ marginBottom: '24px' }}>Edit Profile</h3>
            <div style={{ marginBottom: '24px' }}>
              <label className="form-label">Full Name</label>
              <input type="text" className="form-input" value={name} onChange={e => setName(e.target.value)} required />
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button type="button" className="btn-ghost" style={{ flex: 1 }} onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary" style={{ flex: 1 }}>Save Changes</button>
            </div>
          </form>
        </div>
      )}

      {modal === 'password' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <form className="card" onSubmit={updatePassword} style={{ width: '100%', maxWidth: '400px', margin: '16px' }}>
            <h3 style={{ marginBottom: '24px' }}>Change Password</h3>
            <div style={{ marginBottom: '16px' }}>
              <label className="form-label">Current Password</label>
              <input type="password" className="form-input" value={oldPassword} onChange={e => setOldPassword(e.target.value)} required />
            </div>
            <div style={{ marginBottom: '24px' }}>
              <label className="form-label">New Password</label>
              <input type="password" className="form-input" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength="6" />
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button type="button" className="btn-ghost" style={{ flex: 1 }} onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary" style={{ flex: 1 }}>Update</button>
            </div>
          </form>
        </div>
      )}

      {modal === 'delete' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="card" style={{ width: '100%', maxWidth: '400px', margin: '16px' }}>
            <h3 style={{ color: 'var(--danger)', marginBottom: '16px' }}>Erase Account</h3>
            <p style={{ fontSize: '14px', marginBottom: '24px', color: 'var(--text-secondary)' }}>
              Are you absolutely sure? This will delete all your accounts, transactions, and personal history permanently.
            </p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button type="button" className="btn-ghost" style={{ flex: 1 }} onClick={() => setModal(null)}>Cancel</button>
              <button type="button" className="btn-primary" style={{ flex: 1, backgroundColor: 'var(--danger)' }} onClick={deleteAccount}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default Profile;
