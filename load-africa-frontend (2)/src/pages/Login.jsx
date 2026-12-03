import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Truck, ArrowRight, UserCheck, HardHat, Briefcase, Zap, ChevronDown, Eye, EyeOff, Sparkles, BarChart3 } from 'lucide-react';
import { authService } from '../services/authService';
import { motion, AnimatePresence } from 'framer-motion';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showRegisterOptions, setShowRegisterOptions] = useState(false);
  const [showDemoLogins, setShowDemoLogins] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [targetDashboard, setTargetDashboard] = useState('/customer/dashboard');
  const navigate = useNavigate();
  const location = useLocation();

  const hasPendingBooking = Boolean(sessionStorage.getItem('pending_booking') || location.state?.fromBooking);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const cleanEmail = email.trim().toLowerCase();
      const res = await authService.login(cleanEmail, password);
      setLoading(false);
      
      const role = res.data.user.role;
      if (role === 'CUSTOMER' && hasPendingBooking) {
        navigate('/customer/create-booking');
        return;
      }

      switch(role) {
        case 'CUSTOMER': navigate('/customer/dashboard'); break;
        case 'DRIVER': navigate('/driver/dashboard'); break;
        case 'FLEET_OWNER': navigate('/fleet-portal/dashboard'); break;
        case 'BROKER': navigate('/broker/dashboard'); break;
        case 'PLANT_OWNER': navigate('/plant-portal/dashboard'); break;
        case 'ADMIN': 
        case 'SUPER_ADMIN': 
          navigate('/admin-portal/dashboard'); break;
        default: navigate('/');
      }
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || err.message || 'Login failed. Please check your credentials.');
    }
  };

  const registerOptions = [
    { label: 'Customer', path: '/customer/register', icon: UserCheck, color: 'text-blue-600', bg: 'bg-blue-50 hover:bg-blue-100', border: 'border-blue-100 hover:border-blue-200' },
    { label: 'Driver', path: '/driver/register', icon: Truck, color: 'text-emerald-600', bg: 'bg-emerald-50 hover:bg-emerald-100', border: 'border-emerald-100 hover:border-emerald-200' },
    { label: 'Fleet Owner', path: '/fleet/register', icon: Briefcase, color: 'text-amber-600', bg: 'bg-amber-50 hover:bg-amber-100', border: 'border-amber-100 hover:border-amber-200' },
    { label: 'Broker', path: '/broker/register', icon: BarChart3, color: 'text-cyan-600', bg: 'bg-cyan-50 hover:bg-cyan-100', border: 'border-cyan-100 hover:border-cyan-200' },
    { label: 'Plant Owner', path: '/plant/register', icon: Zap, color: 'text-rose-600', bg: 'bg-rose-50 hover:bg-rose-100', border: 'border-rose-100 hover:border-rose-200' },
  ];

  return (
    <div className="flex min-h-screen w-full overflow-hidden bg-slate-50 selection:bg-amber-500 selection:text-slate-950 font-sans">
      
      {/* Left Side - Image/Branding (Hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-between p-12 overflow-hidden border-r border-slate-200 bg-white">
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?q=80&w=2070&auto=format&fit=crop" 
            alt="Modern Logistics Software" 
            className="w-full h-full object-cover opacity-90 object-center"
          />
          {/* Light gradient overlay to make text readable but keep image bright */}
          <div className="absolute inset-0 bg-gradient-to-t from-white via-white/50 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white/80" />
        </div>

        <button
          onClick={() => navigate('/')}
          className="relative z-10 text-sm font-bold text-slate-700 hover:text-slate-900 transition-colors flex items-center gap-2 cursor-pointer w-fit bg-white/50 backdrop-blur-md px-4 py-2 rounded-full border border-slate-200 shadow-sm"
        >
          <ArrowRight className="h-4 w-4 rotate-180" /> Back to Home
        </button>

        <div className="relative z-10 max-w-lg mb-10 bg-white/70 backdrop-blur-xl p-8 rounded-3xl border border-white shadow-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 mb-6 shadow-md">
            <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-bold text-white uppercase tracking-widest">Enterprise Platform</span>
          </div>
          <h1 className="text-4xl lg:text-5xl font-black text-slate-900 leading-tight tracking-tighter mb-4">
            Africa's Logistics <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-500 to-amber-600">
              Nerve Center.
            </span>
          </h1>
          <p className="text-slate-600 font-medium text-base leading-relaxed">
            Manage your fleet, book loads instantly, and track every movement with absolute transparency and enterprise-grade security.
          </p>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-4 sm:p-6 lg:p-8 min-h-screen overflow-y-auto relative bg-slate-50">
        
        {/* Soft light glows behind form */}
        <div className="absolute top-[-10%] right-[-10%] w-[40vw] h-[40vw] bg-amber-400/10 blur-[100px] rounded-full pointer-events-none" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[30vw] h-[30vw] bg-blue-400/10 blur-[100px] rounded-full pointer-events-none" />
        
        <div className="w-full max-w-[430px] relative z-10 flex flex-col justify-center my-auto py-4">
          
          <button
            onClick={() => navigate('/')}
            className="lg:hidden absolute top-0 left-0 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-sm"
          >
            <ArrowRight className="h-4 w-4 rotate-180" /> Home
          </button>

          {/* Header */}
          <div className="mb-3 mt-0 lg:mt-0 text-center lg:text-left">
            <div className="flex items-center justify-center lg:justify-start gap-2 mb-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-400 flex items-center justify-center shadow-md shadow-amber-500/20">
                <Truck className="h-4 w-4 text-white stroke-[2.5]" />
              </div>
              <span className="font-extrabold text-base tracking-tight text-slate-900 uppercase">
                LOADAFRICA
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight mb-0.5">
              Welcome back
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Enter your credentials to access your dashboard.
            </p>
          </div>

          {/* Pending Draft Booking Notification */}
          {hasPendingBooking && (
            <div className="mb-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-950 text-xs font-semibold flex items-center gap-2.5 shadow-xs animate-fadeIn">
              <div className="h-7 w-7 rounded-lg bg-emerald-500 text-white flex items-center justify-center shrink-0 font-bold shadow-xs">
                📦
              </div>
              <div className="flex-1 text-left leading-tight">
                <p className="font-extrabold text-emerald-950">Draft Booking Details Saved!</p>
                <p className="text-[10px] text-emerald-700 mt-0.5 font-medium">Sign in or create a customer account below to get your instant quote.</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <AnimatePresence>
              {error && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="p-2.5 bg-red-50 border border-red-100 text-red-600 text-xs rounded-xl font-bold flex items-center gap-2 shadow-xs"
                >
                  <div className="w-2 h-2 rounded-full bg-red-500" />
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest">Email Address</label>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="block w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:ring-3 focus:ring-amber-500/10 text-xs font-semibold transition-all shadow-xs"
              />
            </div>

            <div className="space-y-1 relative">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest flex justify-between">
                <span>Password</span>
                <span className="text-amber-600 hover:text-amber-700 cursor-pointer normal-case tracking-normal transition-colors">Forgot?</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="block w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:ring-3 focus:ring-amber-500/10 text-xs font-semibold transition-all shadow-xs pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-500 transition-colors cursor-pointer p-1"
                >
                  {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-[#f99c00] hover:bg-[#e08b00] text-white font-black rounded-xl text-xs uppercase tracking-wider transition-all shadow-md shadow-amber-500/20 hover:shadow-amber-500/40 cursor-pointer mt-1 flex justify-center items-center gap-2"
            >
              {loading ? 'Authenticating...' : 'Sign In securely'}
              {!loading && <ArrowRight className="h-3.5 w-3.5" />}
            </button>
          </form>

          {/* New Customer Account Creation Section */}
          <div className="mt-3 p-3 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 rounded-2xl text-center space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-bold text-slate-700">Don't have an account yet?</span>
              <span className="text-[10px] font-extrabold text-amber-600 uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-amber-500" /> New User
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/customer/register', { state: { fromBooking: hasPendingBooking } })}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-black rounded-xl text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-slate-900/10 active:scale-[0.99]"
            >
              <UserCheck className="h-4 w-4 text-amber-400" />
              <span>Sign Up as Customer</span>
              <ArrowRight className="h-3.5 w-3.5 text-amber-400" />
            </button>
            <div className="flex justify-between items-center text-[10px] text-slate-500 px-1 pt-0.5">
              <span>Register as other roles:</span>
              <div className="flex gap-2 font-bold">
                <button onClick={() => navigate('/driver/register')} className="hover:text-amber-600 transition-colors cursor-pointer">Driver</button>
                <span>·</span>
                <button onClick={() => navigate('/fleet/register')} className="hover:text-amber-600 transition-colors cursor-pointer">Fleet</button>
                <span>·</span>
                <button onClick={() => navigate('/plant/register')} className="hover:text-amber-600 transition-colors cursor-pointer">Plant</button>
              </div>
            </div>
          </div>

        </div>
      </div>
      
      {/* Global Style for scrollbar in right panel */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #cbd5e1;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: #94a3b8;
        }
      `}} />
    </div>
  );
}
