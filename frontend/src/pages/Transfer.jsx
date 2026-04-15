import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { ArrowLeft, CheckCircle } from 'lucide-react';

const Transfer = () => {
  const [step, setStep] = useState(1);
  const [accounts, setAccounts] = useState([]);
  const [sourceAccount, setSourceAccount] = useState('');
  
  // New Flow Logic
  const [transferType, setTransferType] = useState('internal'); // 'internal' or 'external'
  const [destinationAccountId, setDestinationAccountId] = useState('');
  const [recipientAccountNumber, setRecipientAccountNumber] = useState('');
  
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/accounts').then(res => {
      setAccounts(res.data);
      if(res.data.length > 0) {
        setSourceAccount(res.data[0]._id);
      }
    });
  }, []);

  // Ensure internal routing always has a valid default destination
  useEffect(() => {
      if (transferType === 'internal' && accounts.length > 1) {
          const alternative = accounts.find(a => a._id !== sourceAccount);
          if (alternative) setDestinationAccountId(alternative._id);
      }
  }, [transferType, sourceAccount, accounts]);

  const handleNext = async () => {
    if (step === 1 && transferType === 'external') {
      try {
        setLoading(true); setError('');
        const res = await api.get(`/accounts/validate/${recipientAccountNumber}`);
        setLoading(false);
        setStep(step + 1);
      } catch (err) {
        setLoading(false);
        const msg = err.response?.data?.message || 'Invalid Account Number';
        setError(msg);
      }
    } else {
      setStep(step + 1);
    }
  };
  const handleBack = () => { setStep(step - 1); setError(''); };

  const handleConfirm = async () => {
    setLoading(true);
    setError('');
    
    // Safety check routing type
    const payload = {
        accountId: sourceAccount,
        amount: Number(amount),
        reference,
        transferType
    };

    if (transferType === 'internal') {
        payload.destinationAccountId = destinationAccountId;
    } else {
        payload.recipientAccountNumber = recipientAccountNumber;
    }

    try {
      await api.post('/transactions/transfer', payload);
      setStep(4);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to transfer');
      setStep(3);
    }
    setLoading(false);
  };

  const selectedAccountDetails = accounts.find(a => a._id === sourceAccount);
  const destAccountDetails = accounts.find(a => a._id === destinationAccountId);

  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: '560px' }}>
        
        {step < 4 && (
          <div className="animate-in" style={{ display: 'flex', alignItems: 'center', marginBottom: '32px', gap: '16px' }}>
            {step > 1 && (
              <button className="btn-ghost" style={{ padding: '8px', border: 'none', background: 'var(--surface)' }} onClick={handleBack}>
                <ArrowLeft size={20} />
              </button>
            )}
            <h1 style={{ margin: 0 }}>Transfer Funds</h1>
          </div>
        )}

        {step === 1 && (
          <div className="card animate-in delay-1" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            
            {/* From Account block */}
            <div>
              <h3 style={{ marginBottom: '12px' }}>Source Account</h3>
              <select className="input-field" value={sourceAccount} onChange={(e) => setSourceAccount(e.target.value)} style={{ padding: '12px', height: 'auto', fontSize: '15px' }}>
                {accounts.map(acc => (
                  <option key={acc._id} value={acc._id}>
                    {acc.type} ({acc.accountNumber}) - £{acc.balance.toLocaleString('en-GB')}
                  </option>
                ))}
              </select>
            </div>
            
            {/* Flow Type Toggle */}
            <div style={{ display: 'flex', gap: '12px', background: 'var(--primary-light)', padding: '8px', borderRadius: '18px' }}>
               <button 
                onClick={() => setTransferType('internal')}
                style={{ flex: 1, padding: '14px', borderRadius: '14px', border: 'none', background: transferType === 'internal' ? 'var(--primary)' : 'transparent', color: transferType === 'internal' ? '#fff' : 'var(--primary)', fontWeight: '600', transition: '0.3s cubic-bezier(0.4, 0, 0.2, 1)', cursor: 'pointer' }}>
                   My Accounts
               </button>
               <button 
                onClick={() => setTransferType('external')}
                style={{ flex: 1, padding: '14px', borderRadius: '14px', border: 'none', background: transferType === 'external' ? 'var(--primary)' : 'transparent', color: transferType === 'external' ? '#fff' : 'var(--primary)', fontWeight: '600', transition: '0.3s cubic-bezier(0.4, 0, 0.2, 1)', cursor: 'pointer' }}>
                   External Peer
               </button>
            </div>

            {/* Target Dest Logic */}
            <div className="animate-in">
              <h3 style={{ marginBottom: '16px' }}>Target Destination</h3>
              
              {transferType === 'internal' ? (
                <select className="input-field" value={destinationAccountId} onChange={(e) => setDestinationAccountId(e.target.value)} style={{ padding: '12px', height: 'auto', fontSize: '15px' }}>
                    {accounts.filter(a => a._id !== sourceAccount).map(acc => (
                        <option key={acc._id} value={acc._id}>
                            {acc.type} ({acc.accountNumber}) - £{acc.balance.toLocaleString('en-GB')}
                        </option>
                    ))}
                </select>
              ) : (
                <div>
                   <input 
                    type="text" 
                    className="input-field" 
                    placeholder="Enter Routing Number (e.g. 12345678 or CUR...)" 
                    value={recipientAccountNumber} 
                    onChange={(e) => { setRecipientAccountNumber(e.target.value.toUpperCase()); setError(''); }} 
                    style={{ fontSize: '18px', padding: '16px', letterSpacing: '2px', borderColor: error ? 'var(--danger)' : 'var(--border)' }}
                   />
                   {error && <div style={{ color: 'var(--danger)', marginTop: '8px', fontSize: '13px', fontWeight: '500' }}>{error}</div>}
                </div>
              )}
            </div>

            <button className="btn-primary" style={{ padding: '16px', fontSize: '16px', marginTop: '16px' }} onClick={handleNext} disabled={loading || !sourceAccount || (transferType === 'internal' ? !destinationAccountId : !recipientAccountNumber.trim())}>
              {loading ? 'Validating Ledger...' : 'Proceed to Amount'}
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="card animate-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            <div style={{ textAlign: 'center' }}>
              <h3 style={{ marginBottom: '32px' }}>Enter Transfer Amount</h3>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <span style={{ fontSize: '48px', fontWeight: '500', color: 'var(--text-secondary)' }}>£</span>
                <input 
                  type="number" step="0.01" autoFocus placeholder="0.00"
                  style={{ 
                    height: '80px', fontSize: '64px', border: 'none', background: 'transparent', 
                    outline: 'none', width: `${Math.max(amount.length * 40, 100)}px`, minWidth: '100px', maxWidth: '100%',
                    fontWeight: '700', padding: 0, color: 'var(--text-primary)'
                  }}
                  value={amount} 
                  onChange={(e) => setAmount(e.target.value)} 
                />
              </div>
              <p style={{ marginTop: '24px', fontSize: '14px', color: 'var(--text-muted)' }}>
                Available to transfer: <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>£{selectedAccountDetails?.balance.toLocaleString('en-GB', {minimumFractionDigits: 2})}</span>
                {selectedAccountDetails?.type === 'Current Account' && ` (Inc. £500 Overdraft)`}
              </p>
            </div>
            
            <div>
              <h3 style={{ marginBottom: '12px' }}>Payment Reference</h3>
              <input type="text" className="input-field" placeholder="What's this for?" value={reference} onChange={(e) => setReference(e.target.value)} />
            </div>

            <button className="btn-primary" style={{ padding: '16px', fontSize: '16px' }} onClick={handleNext} disabled={!amount || Number(amount) <= 0}>
              Review Details
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="card animate-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            <h2 style={{ textAlign: 'center' }}>Transfer Summary</h2>

             {error && <div style={{ color: 'var(--danger)', background: 'var(--danger-bg)', padding: '16px', borderRadius: '8px', fontSize: '14px', border: '1px solid var(--danger)' }}>{error}</div>}

            <div style={{ background: 'var(--primary-light)', borderRadius: '20px', padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>Destination</span>
                <span style={{ fontWeight: '600' }}>
                    {transferType === 'internal' ? `${destAccountDetails?.type}` : `External #${recipientAccountNumber}`}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>Payment Reference</span>
                <span style={{ fontWeight: '600', fontStyle: reference ? 'normal' : 'italic' }}>{reference || 'None provided'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>Amount</span>
                <span className="amount-tabular" style={{ fontWeight: '700' }}>£{Number(amount).toLocaleString('en-GB', {minimumFractionDigits: 2})}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>Transaction Fee</span>
                <span className="amount-tabular" style={{ fontWeight: '600' }}>£0.00</span>
              </div>
              <div style={{ height: '1.5px', background: 'var(--border)', margin: '8px 0' }}></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '24px', fontWeight: '800' }}>
                <span>Total Due</span>
                <span className="amount-tabular" style={{ color: 'var(--primary)' }}>£{Number(amount).toLocaleString('en-GB', {minimumFractionDigits: 2})}</span>
              </div>
            </div>

            <button className="btn-primary" onClick={handleConfirm} disabled={loading} style={{ height: '56px', fontSize: '16px' }}>
              {loading ? 'Processing transaction...' : 'Confirm & Authenticate'}
            </button>
          </div>
        )}

        {step === 4 && (
          <div className="animate-in" style={{ textAlign: 'center', marginTop: '64px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '32px', position: 'relative' }}>
            {/* Confetti Particles */}
            <div style={{ position: 'absolute', top: '-100px', left: '50%', transform: 'translateX(-50%)', pointerEvents: 'none' }}>
               {[...Array(12)].map((_, i) => (
                 <div key={i} className="confetti" style={{ 
                   position: 'absolute', 
                   width: '10px', height: '10px', 
                   background: ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'][i % 5],
                   borderRadius: i % 2 === 0 ? '50%' : '2px',
                   left: `${(i - 6) * 40}px`,
                   animation: `confetti-fall ${1 + Math.random()}s ease-out forwards`,
                   boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
                 }} />
               ))}
            </div>

            <div style={{ color: 'var(--success)', animation: 'slideUpFade 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)' }}>
              <CheckCircle size={100} strokeWidth={2.5} />
            </div>
            <div>
              <h1 style={{ marginBottom: '16px', fontSize: '36px', fontWeight: '800', letterSpacing: '-0.02em' }}>Transfer Sealed</h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '18px', lineHeight: '1.6', maxWidth: '400px', margin: '0 auto' }}>
                We've successfully routed <strong style={{ color: 'var(--text-primary)' }}>£{Number(amount).toLocaleString('en-GB', {minimumFractionDigits: 2})}</strong> into the destination ledger.
              </p>
              <div className="signature" style={{ marginTop: '24px', fontSize: '22px', color: 'var(--primary)', opacity: 1 }}>
                NovaPay Transaction Authority
              </div>
            </div>
            <button className="btn-primary" style={{ padding: '16px 32px', fontSize: '16px', borderRadius: '18px', boxShadow: '0 12px 24px var(--primary-glow)' }} onClick={() => window.location.href = '/'}>
              Back to Command Center
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

export default Transfer;
