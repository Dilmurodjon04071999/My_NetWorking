import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import AuthForms from './components/AuthForms';
import Storefront from './components/Storefront';
import AdminDashboard from './components/AdminDashboard';
import { ShoppingBag, LogOut, User as UserIcon, LayoutDashboard, Store, X } from 'lucide-react';
import './App.css';

function MainAppContent() {
  const { user, loading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('shop'); // 'shop' or 'admin'
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Auto-close modal when user signs in
  useEffect(() => {
    if (user) {
      setIsAuthModalOpen(false);
    }
  }, [user]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', color: 'var(--text-secondary)' }}>
        <h3>Loading app session...</h3>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Navigation Header */}
      <header className="navbar glass-panel">
        <div className="logo" onClick={() => setActiveTab('shop')}>
          <ShoppingBag size={28} className="gradient-text" />
          <span>AURA<strong className="gradient-text">WEAR</strong></span>
        </div>

        <div className="nav-actions">
          {/* Admin Toggles */}
          {user && user.role === 'admin' && (
            <div style={{ display: 'flex', gap: '8px', marginRight: '16px' }}>
              <button 
                className={`btn btn-secondary ${activeTab === 'shop' ? 'btn-primary' : ''}`}
                style={{ padding: '8px 16px', fontSize: '13px' }}
                onClick={() => setActiveTab('shop')}
              >
                <Store size={16} />
                Storefront
              </button>
              <button 
                className={`btn btn-secondary ${activeTab === 'admin' ? 'btn-primary' : ''}`}
                style={{ padding: '8px 16px', fontSize: '13px' }}
                onClick={() => setActiveTab('admin')}
              >
                <LayoutDashboard size={16} />
                Admin Console
              </button>
            </div>
          )}

          {/* User profile info or Login button */}
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderRight: '1px solid rgba(255, 255, 255, 0.1)', paddingRight: '16px' }}>
              <UserIcon size={16} style={{ color: '#a5b4fc' }} />
              <span style={{ fontSize: '14px', fontWeight: '500' }}>{user.name}</span>
              <span className={`badge ${user.role === 'admin' ? 'badge-admin' : 'badge-user'}`}>
                {user.role}
              </span>
            </div>
          ) : (
            <button 
              className="btn btn-primary" 
              style={{ padding: '8px 16px', fontSize: '13px' }}
              onClick={() => setIsAuthModalOpen(true)}
            >
              Log In / Register
            </button>
          )}

          {/* Logout (if logged in) */}
          {user && (
            <button 
              className="btn btn-secondary btn-icon" 
              style={{ width: '36px', height: '36px', borderRadius: '10px' }}
              onClick={logout}
              title="Log Out"
            >
              <LogOut size={16} />
            </button>
          )}
        </div>
      </header>

      {/* Main View Panel */}
      <main style={{ minHeight: 'calc(100vh - 150px)', paddingBottom: '40px' }}>
        {user && user.role === 'admin' && activeTab === 'admin' ? (
          <AdminDashboard />
        ) : (
          <Storefront onOpenAuth={() => setIsAuthModalOpen(true)} />
        )}
      </main>

      {/* Auth Modal Overlay */}
      {isAuthModalOpen && (
        <div className="modal-overlay" onClick={() => setIsAuthModalOpen(false)}>
          <div className="modal-content glass-panel" style={{ maxWidth: '480px', position: 'relative', padding: '32px' }} onClick={(e) => e.stopPropagation()}>
            <button 
              className="btn btn-secondary btn-icon" 
              style={{ position: 'absolute', top: '16px', right: '16px', borderRadius: '50%', width: '32px', height: '32px', zIndex: 10 }}
              onClick={() => setIsAuthModalOpen(false)}
            >
              <X size={16} />
            </button>
            <AuthForms />
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainAppContent />
    </AuthProvider>
  );
}
