import React, { useState, useEffect } from 'react';
import { Outlet, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, ArrowLeftRight, CreditCard, User as UserIcon, LogOut, Menu, X, Sun, Moon, ShieldCheck } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const AppLayout = () => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const navItems = [
    { label: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} /> },
    { label: 'Transactions', path: '/transactions', icon: <ArrowLeftRight size={20} /> },
    { label: 'Transfer', path: '/transfer', icon: <CreditCard size={20} /> },
    { label: 'Profile', path: '/profile', icon: <UserIcon size={20} /> },
  ];

  return (
    <div style={{ position: 'relative', display: 'flex', height: '100vh', overflow: 'hidden', flexDirection: isMobile ? 'column' : 'row' }}>
      
      {/* Background Aura Mesh */}
      <div className="bg-mesh">
        <div className="mesh-orb orb-1"></div>
        <div className="mesh-orb orb-2"></div>
        <div className="mesh-orb orb-3"></div>
      </div>

      {/* Mobile Header Toolbar */}
      {isMobile && (
        <div style={{ height: '70px', background: 'var(--surface)', backdropFilter: 'blur(32px)', borderBottom: '1.5px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', zIndex: 40}}>
           <div style={{ fontSize: '22px', fontWeight: 'bold', color: 'var(--text-primary)' }}>
            <span style={{ color: 'var(--primary)' }}>Nova</span>Pay
          </div>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            <button onClick={toggleTheme} style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)' }}>
              {isDark ? <Sun size={24} /> : <Moon size={24} />}
            </button>
            <button onClick={() => setMenuOpen(!menuOpen)} style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)' }}>
              {menuOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      )}

      {/* Sidebar Overlay (Mobile) */}
      {isMobile && menuOpen && (
        <div 
          onClick={() => setMenuOpen(false)}
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 45, backdropFilter: 'blur(4px)' }} 
        />
      )}

      {/* Sidebar (Floating Capsule) */}
      <div style={{ 
        width: '280px', 
        background: isDark ? 'rgba(3, 7, 18, 0.95)' : 'rgba(17, 24, 39, 0.95)', 
        backdropFilter: 'blur(32px)',
        borderRight: isMobile ? 'none' : '1px solid var(--border)',
        borderRadius: isMobile ? '0' : '0 32px 32px 0',
        color: '#fff', 
        display: 'flex', 
        flexDirection: 'column',
        position: isMobile ? 'fixed' : 'relative',
        height: '100vh',
        zIndex: 50,
        left: isMobile && !menuOpen ? '-280px' : '0',
        transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        boxShadow: isDark ? 'none' : '20px 0 60px rgba(0,0,0,0.05)'
      }}>
        {!isMobile && (
          <div style={{ padding: '40px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: '26px', fontWeight: 'bold' }}>
              <span style={{ color: 'var(--primary)' }}>Nova</span>Pay
            </div>
            <button 
              onClick={toggleTheme} 
              style={{ 
                background: 'rgba(255,255,255,0.1)', 
                border: 'none', 
                color: '#fff', 
                width: '36px', 
                height: '36px', 
                borderRadius: '10px', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        )}
        
        {isMobile && (
          <div style={{ padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
             <span style={{ fontWeight: 'bold', fontSize: '20px' }}><span style={{ color: 'var(--primary-light)' }}>Nova</span>Pay</span>
             <button onClick={() => setMenuOpen(false)} style={{ background: 'transparent', border: 'none', color: '#fff' }}><X size={24} /></button>
          </div>
        )}

        <nav style={{ flex: 1, padding: '16px 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {navItems.map(item => {
            const isActive = location.pathname === item.path;
            return (
              <Link 
                key={item.path} 
                to={item.path}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '14px 20px',
                  margin: '0 16px',
                  borderRadius: '16px',
                  gap: '14px',
                  color: isActive ? '#fff' : 'rgba(255,255,255,0.6)',
                  background: isActive ? 'rgba(255,255,255,0.15)' : 'transparent',
                  transition: 'background 0.2s',
                  boxShadow: isActive ? '0 4px 12px rgba(0,0,0,0.1)' : 'none'
                }}
              >
                {item.icon}
                <span style={{ fontWeight: isActive ? 600 : 500 }}>{item.label}</span>
              </Link>
            )
          })}
        </nav>
        
        <div style={{ padding: '24px' }}>
          <div style={{ 
            background: 'rgba(59, 130, 246, 0.1)', 
            borderRadius: '20px', 
            padding: '20px', 
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            border: '1px solid rgba(59, 130, 246, 0.2)'
          }}>
            <div style={{ color: 'var(--primary)' }}><ShieldCheck size={24} /></div>
            <div>
              <div style={{ fontSize: '13px', fontWeight: '600' }}>Security Center</div>
              <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)' }}>All systems active</div>
            </div>
          </div>
          <button 
            onClick={logout}
            style={{
              width: '100%',
              background: 'transparent',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '16px',
              color: 'rgba(255,255,255,0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              padding: '14px 0',
              cursor: 'pointer',
              fontSize: '15px',
              fontWeight: '600',
              transition: 'all 0.2s'
            }}
          >
            <LogOut size={20} />
            Sign out
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: isMobile ? '24px' : '40px 48px', position: 'relative', zIndex: 10 }}>
        <Outlet />
      </div>
    </div>
  );
};

export default AppLayout;
