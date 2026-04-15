import React, { useEffect, useState, useMemo } from 'react';
import api from '../api/axios';
import { ArrowLeftRight, CreditCard, Droplet, History, Wifi, Flame, Building, Droplets, Lock, Unlock, ShoppingBag, Utensils, Plane, Zap, Home, Eye, EyeOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const Dashboard = () => {
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [modalType, setModalType] = useState(null);
  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('Vodafone Broadband');
  const [loadingAction, setLoadingAction] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [showSensitive, setShowSensitive] = useState(false);
  const { showToast } = useToast();
  const { isDark } = useTheme();
  const { user } = useAuth();

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  const fetchData = async () => {
    try {
      const [accRes, txRes] = await Promise.all([
        api.get('/accounts'),
        api.get('/transactions')
      ]);
      setAccounts(accRes.data);
      setTransactions(txRes.data.slice(0, 5));
    } catch (err) {
      console.error(err);
    } finally {
      setTimeout(() => setLoadingData(false), 600); // Artificial delay to deliberately show skeleton loaders for UX Polish
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAction = async (e) => {
    e.preventDefault();
    setLoadingAction(true);
    try {
      if (modalType === 'topup') {
        await api.post('/transactions/top-up', { amount: Number(amount) });
        showToast(`Successfully added £${amount} to your account!`);
      } else {
        await api.post('/transactions/pay-bill', { amount: Number(amount), merchant });
        showToast(`Paid £${amount} to ${merchant}`);
      }
      setModalType(null);
      setAmount('');
      fetchData(); // Refresh balances
    } catch (err) {
      showToast(err.response?.data?.message || 'Transaction failed', 'error');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleFreezeToggle = async (account) => {
    try {
      await api.put('/transactions/freeze', { accountId: account._id, freeze: !account.isFrozen });
      showToast(`Security setting updated: Account is now ${!account.isFrozen ? 'Frozen' : 'Active'}`, !account.isFrozen ? 'error' : 'success');
      fetchData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Error updating security settings', 'error');
    }
  };

  const chartData = useMemo(() => {
    if (!transactions.length || !accounts.length) return [];
    let currentBal = accounts.find(a => a.type === 'Current Account')?.balance || 0;
    
    const points = [];
    let runningBalance = currentBal;
    points.push({ name: 'Latest', balance: runningBalance });

    for (let tx of transactions) {
      if (tx.type === 'credit') runningBalance -= tx.amount;
      if (tx.type === 'debit') runningBalance += tx.amount;
      points.push({ name: new Date(tx.date).toLocaleDateString('en-GB', { day:'numeric', month:'short' }), balance: runningBalance });
    }
    return points.reverse();
  }, [transactions, accounts]);

  const categoryData = useMemo(() => {
    const cats = {};
    transactions.filter(t => t.type === 'debit').forEach(t => {
      cats[t.category] = (cats[t.category] || 0) + t.amount;
    });
    return Object.entries(cats).map(([name, value]) => ({ name, value }));
  }, [transactions]);

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  const getMerchantIcon = (category, merchantName) => {
    const iconStyle = { size: 20 };
    if (merchantName.toLowerCase().includes('vodafone')) return <Wifi {...iconStyle} />;
    if (merchantName.toLowerCase().includes('gas')) return <Flame {...iconStyle} />;
    if (merchantName.toLowerCase().includes('water')) return <Droplets {...iconStyle} />;
    if (merchantName.toLowerCase().includes('supermarket')) return <ShoppingBag {...iconStyle} />;
    
    switch (category.toLowerCase()) {
      case 'shopping': return <ShoppingBag {...iconStyle} />;
      case 'food': return <Utensils {...iconStyle} />;
      case 'utilities': return <Zap {...iconStyle} />;
      case 'travel': return <Plane {...iconStyle} />;
      case 'housing': return <Home {...iconStyle} />;
      default: return <ArrowLeftRight {...iconStyle} />;
    }
  };

  return (
    <div>
      <div className="animate-in" style={{ marginBottom: '32px' }}>
        <h1 style={{ marginBottom: '4px' }}>{getGreeting()}, {user?.name?.split(' ')[0]}</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '15px' }}>Here's what's happening with your accounts today.</p>
      </div>
      
      {/* Account Cards */}
      {/* Interactive Card Stack */}
      <div className="animate-in delay-1" style={{ 
        display: 'flex', 
        gap: '24px', 
        marginBottom: '48px', 
        overflowX: 'auto', 
        paddingBottom: '24px',
        scrollSnapType: 'x mandatory',
        msOverflowStyle: 'none',
        scrollbarWidth: 'none'
      }}>
        {loadingData ? (
          [1,2].map(i => <div key={i} className="card skeleton" style={{ minWidth: '340px', height: '210px', borderRadius: '24px' }} />)
        ) : accounts.map((acc, idx) => (
          <div 
            key={acc._id} 
            className="card card-hover" 
            style={{ 
              minWidth: '340px', 
              height: '210px', 
              borderRadius: '24px',
              position: 'relative', 
              opacity: acc.isFrozen ? 0.6 : 1,
              background: idx === 0 
                ? (isDark ? 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)' : 'linear-gradient(135deg, #1A56DB 0%, #1e40af 100%)')
                : (isDark ? 'linear-gradient(135deg, #334155 0%, #1e293b 100%)' : 'linear-gradient(135deg, #1e1e1e 0%, #000000 100%)'),
              color: '#fff',
              border: 'none',
              overflow: 'hidden',
              scrollSnapAlign: 'start',
              padding: '24px'
            }}
          >
            {/* Hologram Overlay */}
            <div style={{ position: 'absolute', top: '-50%', right: '-50%', width: '100%', height: '100%', background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)', transform: 'rotate(20deg)' }} />
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 2 }}>
              <div>
                <div style={{ fontSize: '12px', fontWeight: '600', opacity: 0.7, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{acc.type}</div>
                <div style={{ fontSize: '28px', fontWeight: '700', marginTop: '8px' }}>
                  £{acc.balance.toLocaleString('en-GB', { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                 <button onClick={() => setShowSensitive(!showSensitive)} className="btn-ghost" style={{ padding: '8px', color: '#fff', background: 'rgba(255,255,255,0.1)', border: 'none' }}>
                  {showSensitive ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
                <button onClick={() => handleFreezeToggle(acc)} className="btn-ghost" style={{ padding: '8px', color: acc.isFrozen ? '#fca5a5' : '#fff', background: 'rgba(255,255,255,0.1)', border: 'none' }}>
                  {acc.isFrozen ? <Lock size={18} /> : <Unlock size={18} />}
                </button>
              </div>
            </div>
            
            <div style={{ position: 'absolute', bottom: '24px', left: '24px', right: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', zIndex: 2 }}>
              <div>
                <div style={{ fontSize: '10px', fontWeight: '600', opacity: 0.6, textTransform: 'uppercase', marginBottom: '4px' }}>Routing Number</div>
                <div style={{ fontSize: '18px', fontWeight: '500', letterSpacing: '2px', fontFamily: 'monospace' }}>
                   {showSensitive ? acc.accountNumber : '•••• 8282'}
                </div>
              </div>
              <div style={{ fontSize: '20px', fontWeight: '800', fontStyle: 'italic', opacity: 0.8, display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <div style={{ marginBottom: '4px' }}>{idx === 0 ? 'VISA' : 'Mastercard'}</div>
                <div className="signature" style={{ fontSize: '14px', fontStyle: 'normal' }}>{user?.name}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: isDark ? '2fr 1fr' : '1fr', gap: '48px', marginBottom: '48px' }}>
        {/* Cash Flow Graph */}
        {!loadingData && chartData.length > 0 && (
          <div className="animate-in delay-2 card" style={{ padding: '32px' }}>
            <h2 style={{ marginBottom: '24px' }}>Liquidity Visualization</h2>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', backgroundColor: 'var(--surface)', border: '1px solid var(--border)', backdropFilter: 'blur(16px)' }}
                  formatter={(value) => [`£${value.toLocaleString()}`, 'Balance']} 
                />
                <Area type="monotone" dataKey="balance" stroke="var(--primary)" strokeWidth={4} fillOpacity={1} fill="url(#colorBalance)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Categories Analysis */}
        {isDark && !loadingData && categoryData.length > 0 && (
          <div className="animate-in delay-2 card" style={{ padding: '32px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h2 style={{ marginBottom: '24px', width: '100%', textAlign: 'center' }}>Expense Pulse</h2>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', backgroundColor: 'var(--surface)', border: '1px solid var(--border)', backdropFilter: 'blur(16px)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <h2 className="animate-in delay-3" style={{ marginBottom: '16px' }}>Quick Actions</h2>
      <div className="animate-in delay-3" style={{ display: 'flex', gap: '16px', marginBottom: '48px', overflowX: 'auto', paddingBottom: '16px' }}>
        <Link to="/transfer" className="card card-hover" style={{ flex: '1', minWidth: '120px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ArrowLeftRight size={24} />
          </div>
          <span style={{ fontSize: '14px', fontWeight: '500' }}>Transfer</span>
        </Link>
        <div className="card card-hover" onClick={() => setModalType('paybill')} style={{ flex: '1', minWidth: '120px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CreditCard size={24} />
          </div>
          <span style={{ fontSize: '14px', fontWeight: '500' }}>Pay Bill</span>
        </div>
        <div className="card card-hover" onClick={() => setModalType('topup')} style={{ flex: '1', minWidth: '120px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Droplet size={24} />
          </div>
          <span style={{ fontSize: '14px', fontWeight: '500' }}>Top Up</span>
        </div>
        <Link to="/transactions" className="card card-hover" style={{ flex: '1', minWidth: '120px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <History size={24} />
          </div>
          <span style={{ fontSize: '14px', fontWeight: '500' }}>History</span>
        </Link>
      </div>

      {/* Recent Transactions */}
      <div className="animate-in delay-3" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2 style={{ margin: 0 }}>Recent Transactions</h2>
        <Link to="/transactions">View all</Link>
      </div>
      <div className="card animate-in delay-3" style={{ padding: '0', overflow: 'hidden' }}>
        <table style={{ background: 'transparent' }}>
          <tbody>
            {loadingData ? (
              [1, 2, 3].map(i => (
                <tr key={i}>
                  <td colSpan="2" style={{ padding: '24px' }}><div className="skeleton" style={{ height: '48px', width: '100%' }} /></td>
                </tr>
              ))
            ) : transactions.length === 0 ? (
              <tr><td style={{ textAlign: 'center', padding: '32px' }}>No activity yet</td></tr>
            ) : transactions.map(tx => (
              <tr key={tx._id} style={{ transition: 'transform 0.1s ease', cursor: 'default' }}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <div style={{ 
                      width: '48px', 
                      height: '48px', 
                      borderRadius: '16px', 
                      background: 'var(--primary-light)', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center', 
                      color: 'var(--primary)'
                    }}>
                      {getMerchantIcon(tx.category, tx.merchant)}
                    </div>
                    <div>
                      <div style={{ fontWeight: '600', marginBottom: '2px', fontSize: '15px' }}>{tx.merchant}</div>
                      <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                        {new Date(tx.date).toLocaleDateString('en-GB')} • {tx.category}
                      </div>
                    </div>
                  </div>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div className={`amount-tabular ${tx.type === 'credit' ? 'amount-credit' : 'amount-debit'}`} style={{ fontSize: '16px' }}>
                    {tx.type === 'credit' ? '+' : '-'}£{tx.amount.toLocaleString('en-GB', { minimumFractionDigits: 2 })}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: '2px' }}>
                    Success
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalType && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(32px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, animation: 'slideUpFade 0.3s forwards' }}>
          <div className="card" style={{ width: '100%', maxWidth: '480px', margin: '16px', display: 'flex', flexDirection: 'column', gap: '32px' }}>
            <h2 style={{ textAlign: 'center', fontSize: '24px' }}>{modalType === 'topup' ? 'Top Up Account' : 'Pay a Bill'}</h2>
            
            <form onSubmit={handleAction} style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
              
              {modalType === 'paybill' && (
                <div>
                  <h3 style={{ marginBottom: '16px', textAlign: 'center' }}>Select Merchant</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    {[
                      { name: 'Vodafone', icon: <Wifi size={24} /> },
                      { name: 'British Gas', icon: <Flame size={24} /> },
                      { name: 'Council Tax', icon: <Building size={24} /> },
                      { name: 'Water Services', icon: <Droplets size={24} /> }
                    ].map(m => (
                      <div 
                        key={m.name} 
                        onClick={() => setMerchant(m.name)}
                        style={{
                          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
                          padding: '16px', borderRadius: '16px', cursor: 'pointer', transition: '0.2s',
                          background: merchant === m.name ? 'rgba(26, 86, 219, 0.1)' : 'transparent',
                          border: `2px solid ${merchant === m.name ? 'var(--primary)' : 'var(--border)'}`,
                          color: merchant === m.name ? 'var(--primary)' : 'var(--text-secondary)'
                        }}
                      >
                        {m.icon}
                        <span style={{ fontSize: '13px', fontWeight: '500' }}>{m.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ textAlign: 'center' }}>
                <h3 style={{ marginBottom: '16px' }}>{modalType === 'topup' ? 'Funding Amount' : 'Bill Amount'}</h3>
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                  <span style={{ fontSize: '48px', fontWeight: '500', color: 'var(--text-secondary)' }}>£</span>
                  <input 
                    type="number" 
                    step="0.01"
                    autoFocus
                    required
                    min="1"
                    style={{ 
                      height: '80px', fontSize: '64px', border: 'none', background: 'transparent', 
                      outline: 'none', width: `${Math.max(amount.length * 40, 100)}px`, minWidth: '100px', maxWidth: '100%',
                      fontWeight: '700', padding: 0, color: 'var(--text-primary)'
                    }}
                    value={amount} 
                    onChange={(e) => setAmount(e.target.value)} 
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '16px', marginTop: '16px' }}>
                <button type="button" className="btn-ghost" style={{ flex: 1, padding: '16px', fontSize: '16px' }} onClick={() => setModalType(null)}>Cancel</button>
                <button type="submit" className="btn-primary" style={{ flex: 1, padding: '16px', fontSize: '16px' }} disabled={loadingAction || !amount}>
                  {loadingAction ? 'Processing...' : 'Authorize'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
