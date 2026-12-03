import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import {
  LayoutDashboard, Truck, DollarSign, PlusCircle, Bell,
  Menu, X, LogOut, User, Users, FileText, Settings, ShieldAlert, MapPin
} from 'lucide-react';
import { fleetService } from '../services/fleetService';
import { authService } from '../services/authService';
import { NotificationCenter } from '../components/ui';

export default function FleetLayout({ children }) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(authService.getCurrentUser());
  
  useEffect(() => {
    const handleUpdate = () => {
      const u = authService.getCurrentUser();
      setUser(u);
      if (!u) {
        setShowLogoutConfirm(false);
        navigate('/login', { replace: true });
      }
    };
    if (!authService.getCurrentUser()) {
      setShowLogoutConfirm(false);
      navigate('/login', { replace: true });
    }
    window.addEventListener('user-updated', handleUpdate);
    return () => window.removeEventListener('user-updated', handleUpdate);
  }, [location.pathname, navigate]);

  const userDisplayName = (user && (user.first_name || user.last_name))
    ? `${user.first_name || ''} ${user.last_name || ''}`.trim()
    : (user?.email ? user.email.split('@')[0] : 'Fleet Owner');
  
  const getInitials = (name) => {
    if (!name || typeof name !== 'string') return 'FL';
    const parts = name.trim().split(' ').filter(Boolean);
    if (parts.length === 0) return 'FL';
    return parts.map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'FL';
  };

  const companyName = user?.email || 'Registered Transporter';
  const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace('/api/v1', '');
  const userAvatar = localStorage.getItem('fleet_owner_avatar') || (user?.avatar ? (user.avatar.startsWith('http') ? user.avatar : `${base}${user.avatar.startsWith('/') ? '' : '/'}${user.avatar}`) : 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80');

  const [fleetStatus, setFleetStatus] = useState('REGISTERED');

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fleetService.getDashboard();
        if (res.success && res.data) {
          setFleetStatus(res.data.status);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchStatus();
  }, [location.pathname]); // re-fetch on navigation

  const navItems = [
    { name: 'Dashboard', path: '/fleet-portal/dashboard', icon: LayoutDashboard },
    ...(fleetStatus === 'ACTIVE' ? [
      { name: 'My Fleet', path: '/fleet-portal/vehicles', icon: Truck },
      { name: 'My Drivers', path: '/fleet-portal/drivers', icon: Users },
      { name: 'Booking Requests', path: '/fleet-portal/requests', icon: FileText },
      { name: 'Active Trips', path: '/fleet-portal/active-trips', icon: MapPin },
      { name: 'Revenue', path: '/fleet-portal/revenue', icon: DollarSign },
    ] : [
      { name: 'Compliance', path: '/fleet-portal/compliance', icon: ShieldAlert },
    ]),
    { name: 'Profile', path: '/fleet-portal/profile', icon: User },
  ];

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };
  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  const SidebarContent = () => (
    <>
      <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-2">
        <Truck className="h-8 w-8 text-amber-500" />
        <span className="font-extrabold text-xl tracking-tight text-white">
          Load<span className="text-amber-500">Africa</span>
        </span>
        <span className="text-[10px] bg-amber-500/20 text-amber-400 font-semibold px-1.5 py-0.5 rounded border border-amber-500/30">FLEET</span>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto custom-scrollbar">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <Link
              key={item.name}
              to={item.path}
              onClick={() => setIsMobileOpen(false)}
              className={`flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 ${
                active
                  ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20 font-semibold'
                  : 'hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <Icon className={`h-5 w-5 mr-3 ${active ? 'text-slate-950' : 'text-slate-400'}`} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center gap-3 px-2 py-3 rounded-xl bg-slate-800/40 border border-slate-800">
          <div className="h-10 w-10 rounded-full bg-amber-500 flex items-center justify-center font-black text-slate-950 text-sm shrink-0 shadow-md shadow-amber-500/10">
            {getInitials(userDisplayName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">{userDisplayName}</p>
            <p className="text-xs text-slate-400 truncate">{companyName}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="mt-3 flex w-full items-center justify-center px-4 py-2.5 text-sm font-medium border border-slate-800 hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 rounded-xl text-slate-400 transition-all duration-200"
        >
          <LogOut className="h-4 w-4 mr-2" />
          Logout
        </button>
      </div>
    </>
  );

  return (
    <div className="h-screen overflow-hidden bg-slate-50 text-slate-800 flex font-sans">

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-slate-900 border-r border-slate-800 text-slate-300 shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden" onClick={() => setIsMobileOpen(false)} />
      )}

      {/* Mobile Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 flex flex-col w-64 bg-slate-900 text-slate-300 transform transition-transform duration-300 ease-in-out lg:hidden ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="absolute top-3 right-3">
          <button onClick={() => setIsMobileOpen(false)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>
        <SidebarContent />
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="relative h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 lg:px-8 z-50 shrink-0">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsMobileOpen(true)} className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100">
              <Menu className="h-6 w-6" />
            </button>
            <div className="hidden sm:block">
              <h1 className="text-lg font-black text-slate-900 tracking-tight">Fleet Owner Portal</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <NotificationCenter role="FLEET_OWNER" />
            <div className="relative">
              <button onClick={() => { setIsUserMenuOpen(!isUserMenuOpen); setIsNotifOpen(false); }} className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100">
                <img 
                  src={userAvatar} 
                  alt="Profile" 
                  className="h-8 w-8 rounded-full border border-slate-200 object-cover"
                />
                <span className="hidden md:block text-sm font-semibold text-slate-700">{userDisplayName.split(' ')[0]}</span>
              </button>
              {isUserMenuOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setIsUserMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-150 py-2 z-30">
                    <div className="px-4 py-3 border-b border-slate-100">
                      <p className="text-sm font-bold text-slate-800">{userDisplayName}</p>
                      <p className="text-xs text-slate-500">{user?.email || 'fleet@loadafrica.co.za'}</p>
                    </div>
                    <Link to="/fleet-portal/profile" onClick={() => setIsUserMenuOpen(false)} className="flex items-center px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                      <User className="h-4 w-4 mr-3 text-slate-400" /> My Profile
                    </Link>
                    <Link to="/fleet-portal/profile?tab=settings" onClick={() => setIsUserMenuOpen(false)} className="flex items-center px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                      <Settings className="h-4 w-4 mr-3 text-slate-400" /> Settings
                    </Link>
                    <div className="border-t border-slate-100 my-1" />
                    <button onClick={handleLogout} className="flex items-center w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">
                      <LogOut className="h-4 w-4 mr-3 text-red-500" /> Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-8">
          {children ?? <Outlet />}
        </main>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-sm w-full border border-slate-200 shadow-2xl p-6 space-y-4 animate-scaleIn text-left">
            <div>
              <h4 className="text-base font-black text-slate-900 tracking-tight uppercase flex items-center gap-2">
                <LogOut className="h-5 w-5 text-amber-500" /> Confirm Logout
              </h4>
              <p className="text-xs text-slate-500 font-medium mt-2 leading-relaxed">
                Are you sure you want to log out of your session? You will need to enter your credentials again to sign in.
              </p>
            </div>
            <div className="flex gap-3 justify-end pt-2">
              <button 
                onClick={() => setShowLogoutConfirm(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => { setShowLogoutConfirm(false); authService.logout(); }}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/10"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
