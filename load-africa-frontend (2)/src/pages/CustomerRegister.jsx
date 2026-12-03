import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { Card } from '../components/ui';
import { User, Eye, EyeOff } from 'lucide-react';
import { authService } from '../services/authService';

export default function CustomerRegister() {
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Form states
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate Required Fields
    if (!fullName.trim() || !email.trim() || !password || !phone.trim()) {
      setError('Please fill in all required fields');
      return;
    }

    // Validate Phone Number: Minimum 10 digits
    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      setError('Phone number must contain at least 10 digits (e.g. 082 123 4567 or +27 82 123 4567).');
      return;
    }

    // Validate Password Length
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setError('');
    setLoading(true);

    const cleanEmail = email.trim().toLowerCase();
    const nameParts = fullName.trim().split(' ');
    const firstName = nameParts[0] || 'Customer';
    const lastName = nameParts.slice(1).join(' ') || '';

    try {
      // 1. Register customer
      await authService.register({
        email: cleanEmail,
        password,
        role: 'CUSTOMER',
        firstName,
        lastName,
        phone: phone.trim(),
      });
      
      // 2. Guaranteed login to ensure token and user session exist
      await authService.login(cleanEmail, password);

      setLoading(false);
      const hasPendingBooking = Boolean(sessionStorage.getItem('pending_booking') || location.state?.fromBooking);
      if (hasPendingBooking) {
        navigate('/customer/create-booking');
      } else {
        navigate('/customer/dashboard');
      }
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || err.message || 'Registration failed. Please check your details.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 flex flex-col items-center px-4 sm:px-6 pt-24 pb-12">
        <div className="w-full max-w-[500px] mx-auto animate-fadeIn">
          
          {/* Header Section */}
          <div className="text-center space-y-1.5 mb-5">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
              Create Customer Account
            </h1>
            <p className="text-xs font-semibold text-slate-500 max-w-sm mx-auto">
              Sign up as a customer to book and manage transport loads.
            </p>
          </div>

          {/* Form Card */}
          <Card className="bg-white border border-slate-200 rounded-2xl shadow-xl p-6 sm:p-7 text-left transition-all duration-300">
            {error && (
              <div className="mb-4 p-3 bg-red-50 text-red-600 text-xs font-bold rounded-xl border border-red-200 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Card Header */}
              <div className="space-y-1 pb-3 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="bg-amber-100 p-1.5 rounded-lg text-amber-600">
                    <User className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900">
                      Customer Information
                    </h3>
                    <p className="text-[10px] text-slate-400 font-semibold">
                      Enter your details to create an account
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 bg-amber-50 text-amber-700 rounded-full border border-amber-200">
                  Customer
                </span>
              </div>

              {/* Full Name & Phone Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Enter your name"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/10 transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Phone Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    placeholder="Enter your phone number"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/10 transition-all"
                  />
                </div>
              </div>

              {/* Email Address & Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/10 transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      className="w-full px-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/10 transition-all pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-600 transition-colors p-1 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <button 
                type="submit"
                disabled={loading}
                className="w-full py-3 mt-3 bg-[#f99c00] hover:bg-[#e08b00] text-slate-955 font-black rounded-xl text-xs tracking-wider uppercase transition-all shadow-md shadow-amber-500/20 hover:shadow-amber-500/30 cursor-pointer disabled:opacity-50 active:scale-[0.99]"
              >
                {loading ? 'CREATING ACCOUNT...' : 'CREATE CUSTOMER ACCOUNT'}
              </button>

              {/* Link to Login */}
              <div className="pt-2 text-center border-t border-slate-100">
                <p className="text-xs font-bold text-slate-500">
                  Already registered?{' '}
                  <button 
                    type="button" 
                    onClick={() => navigate('/login')} 
                    className="text-[#f99c00] hover:text-[#e08b00] font-black cursor-pointer underline"
                  >
                    Sign in
                  </button>
                </p>
              </div>

            </form>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}
