import React, { useEffect, useState, useMemo } from 'react';
import api from '../api/axios';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useTheme } from '../context/ThemeContext';
import { Search, Filter, Download } from 'lucide-react';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const { isDark } = useTheme();

  useEffect(() => {
    const fetchTx = async () => {
      try {
        const { data } = await api.get('/transactions');
        setTransactions(data);
      } catch (err) { }
      finally { setLoading(false); }
    };
    fetchTx();
  }, []);

  const filteredTransactions = useMemo(() => {
    return transactions.filter(tx => {
      const matchSearch = tx.merchant.toLowerCase().includes(search.toLowerCase()) || 
                          tx.category.toLowerCase().includes(search.toLowerCase());
      const matchType = typeFilter === 'All' ? true : tx.type === typeFilter.toLowerCase();
      return matchSearch && matchType;
    });
  }, [transactions, search, typeFilter]);

  const categoryData = useMemo(() => {
    const expenses = filteredTransactions.filter(tx => tx.type === 'debit');
    const map = {};
    expenses.forEach(tx => {
      map[tx.category] = (map[tx.category] || 0) + tx.amount;
    });
    return Object.keys(map).map((key) => ({
      name: key,
      value: Number(map[key].toFixed(2))
    })).sort((a,b) => b.value - a.value);
  }, [filteredTransactions]);

  const exportCSV = () => {
    let csv = "Date,Merchant,Category,Reference,Amount,Status\n";
    filteredTransactions.forEach(tx => {
      csv += `${new Date(tx.date).toLocaleDateString('en-GB')},"${tx.merchant}","${tx.category}","${tx.reference || ''}",${tx.type === 'credit' ? '+' : '-'}${tx.amount},"${tx.status}"\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'statement.csv';
    a.click();
  };

  return (
    <div>
      <h1 className="animate-in" style={{ marginBottom: '32px' }}>Transactions</h1>
      
      {/* Analytics Dashboard Panel */}
      <div className="animate-in delay-1" style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', marginBottom: '32px' }}>
        
        {/* Left: Summary Chart */}
        <div className="card card-hover" style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', minHeight: '340px' }}>
          <h2 style={{ marginBottom: '24px' }}>Expense Breakdown</h2>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie 
                  data={categoryData} 
                  cx="50%" 
                  cy="50%" 
                  innerRadius={70} 
                  outerRadius={90} 
                  paddingAngle={8} 
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value) => `£${value.toLocaleString()}`} 
                  contentStyle={{ borderRadius: '16px', backgroundColor: 'var(--surface)', border: '1px solid var(--border)', backdropFilter: 'blur(16px)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              No expenses to analyze yet.
            </div>
          )}
        </div>

        {/* Right: Legend & Filters (acting as interactive sidebar) */}
        <div className="card card-hover" style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h2 style={{ margin: 0 }}>Filter Logic</h2>
            <Filter size={20} color="var(--text-muted)" />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '32px' }}>
            <div style={{ position: 'relative' }}>
              <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '8px', display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Search query</label>
              <div style={{ position: 'relative' }}>
                 <div style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}><Search size={18} /></div>
                 <input 
                    type="text" 
                    placeholder="Search by merchant..." 
                    className="input-field" 
                    style={{ paddingLeft: '44px' }}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
              </div>
            </div>
            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '8px', display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Flow Direction</label>
              <select 
                className="input-field" 
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option>All Transactions</option>
                <option value="Credit">Incoming (Credit)</option>
                <option value="Debit">Outgoing (Debit)</option>
              </select>
            </div>
          </div>
          
          <button className="btn-primary" style={{ marginTop: 'auto', height: '52px' }} onClick={exportCSV}>
            <Download size={18} />
            Generate Statement
          </button>
        </div>
      </div>

      <div className="card animate-in delay-2" style={{ padding: '0', overflow: 'hidden' }}>        
        {/* Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ background: 'var(--bg)' }}>
              <tr>
                <th style={{ padding: '16px', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '12px', textTransform: 'uppercase' }}>Date</th>
                <th style={{ padding: '16px', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '12px', textTransform: 'uppercase' }}>Merchant</th>
                <th style={{ padding: '16px', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '12px', textTransform: 'uppercase' }}>Category</th>
                <th style={{ padding: '16px', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '12px', textTransform: 'uppercase' }}>Reference</th>
                <th style={{ padding: '16px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '12px', textTransform: 'uppercase' }}>Amount</th>
                <th style={{ padding: '16px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '12px', textTransform: 'uppercase' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [1,2,3].map(i => (
                  <tr key={i}>
                    <td colSpan="6"><div className="skeleton" style={{ height: '48px', width: '100%' }}/></td>
                  </tr>
                ))
              ) : filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
                    No transactions found.
                  </td>
                </tr>
              ) : filteredTransactions.map(tx => (
                <tr key={tx._id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{new Date(tx.date).toLocaleDateString('en-GB')}</td>
                  <td style={{ padding: '16px', fontWeight: 500 }}>{tx.merchant}</td>
                  <td style={{ padding: '16px' }}><span className="badge" style={{ background: 'var(--bg)', color: 'var(--text-secondary)' }}>{tx.category}</span></td>
                  <td style={{ padding: '16px', color: 'var(--text-muted)' }}>{tx.reference || '-'}</td>
                  <td style={{ padding: '16px', textAlign: 'right' }}>
                    <div className={`amount-tabular ${tx.type === 'credit' ? 'amount-credit' : 'amount-debit'}`}>
                      {tx.type === 'credit' ? '+' : '-'}£{tx.amount.toLocaleString('en-GB', { minimumFractionDigits: 2 })}
                    </div>
                  </td>
                  <td style={{ padding: '16px', textAlign: 'center' }}>
                    <span className={`badge ${tx.status.toLowerCase()}`}>{tx.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Transactions;
