import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Truck, Eye, EyeOff } from 'lucide-react';
import { authService } from '../services/authService';

const PROVINCES = [
  'Gauteng',
  'Western Cape',
  'KwaZulu-Natal',
  'Eastern Cape',
  'Free State',
  'Limpopo',
  'Mpumalanga',
  'North West',
  'Northern Cape'
];

export default function Signup() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [license, setLicense] = useState('');
  const [password, setPassword] = useState('');
  const [province, setProvince] = useState('Gauteng');
  const [role, setRole] = useState('Customer');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !password || !phone.trim()) {
      setError('Please fill in all required fields marked with *');
      return;
    }

    // Phone number validation: Minimum 10 digits
    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      setError('Phone number must contain at least 10 digits (e.g. 082 123 4567 or +27 82 123 4567).');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if ((role === 'Fleet' || role === 'Broker' || role === 'Plant Owner') && !companyName.trim()) {
      setError('Company Name is required for Fleet, Broker and Plant Owner accounts.');
      return;
    }
    if (role === 'Driver' && !license.trim()) {
      setError('Driver License Number is required for Drivers.');
      return;
    }
    setError('');
    setLoading(true);
    
    // Map role format to match backend enum
    const roleMapping = {
      'Customer': 'CUSTOMER',
      'Driver': 'DRIVER',
      'Fleet': 'FLEET_OWNER',
      'Broker': 'BROKER',
      'Plant Owner': 'PLANT_OWNER'
    };

    const backendRole = roleMapping[role] || 'CUSTOMER';
    const nameParts = fullName.trim().split(' ');
    const firstName = nameParts[0] || 'User';
    const lastName = nameParts.slice(1).join(' ') || '';

    try {
      await authService.register({
        email: email.trim().toLowerCase(),
        password,
        role: backendRole,
        firstName,
        lastName,
        phone: phone.trim(),
        address: province,
        companyName: (role === 'Fleet' || role === 'Broker' || role === 'Plant Owner' || role === 'Customer') ? (companyName.trim() || undefined) : undefined,
        license: role === 'Driver' ? license.trim() : undefined
      });
      
      // Auto login on successful registration
      const cleanEmail = email.trim().toLowerCase();
      await authService.login(cleanEmail, password);
      setLoading(false);
      
      const hasPendingBooking = Boolean(sessionStorage.getItem('pending_booking') || location.state?.fromBooking);
      if (backendRole === 'CUSTOMER' && hasPendingBooking) {
        navigate('/customer/create-booking');
        return;
      }

      switch(backendRole) {
        case 'CUSTOMER': navigate('/customer/dashboard'); break;
        case 'DRIVER': navigate('/driver/dashboard'); break;
        case 'FLEET_OWNER': navigate('/fleet-portal/dashboard'); break;
        case 'BROKER': navigate('/broker/dashboard'); break;
        case 'PLANT_OWNER': navigate('/plant-portal/dashboard'); break;
        default: navigate('/customer/dashboard');
      }
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || 'Registration failed.');
    }
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] flex flex-col items-center justify-center font-sans p-6 selection:bg-amber-500 selection:text-slate-955">
      
      {/* Back to Home Link */}
      <button 
        onClick={() => navigate('/')} 
        className="absolute top-6 left-6 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
      >
        ← Back to Home
      </button>

      {/* Center Sign Up Card Container */}
      <div className="bg-white border border-slate-200/80 shadow-md p-6 sm:p-8 rounded-2xl w-full max-w-lg space-y-4 text-center">
        
        {/* Logo and Brand header */}
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center gap-2">
            <div className="bg-[#f99c00] text-slate-955 p-1.5 rounded">
              <Truck className="h-5 w-5 fill-current" />
            </div>
            <span className="font-extrabold text-xl tracking-tight text-slate-955 uppercase">
              LOADAFRICA
            </span>
          </div>
          <div className="mt-1 space-y-0.5">
            <h2 className="text-2xl font-black text-slate-955 tracking-tight">
              Create an account
            </h2>
            <p className="text-xs text-slate-450 font-bold">
              Join LoadAfrica transport network
            </p>
          </div>
        </div>

        {/* Signup form block */}
        <form onSubmit={handleSubmit} className="space-y-3 text-left">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-600 text-xs rounded-xl font-bold">
              {error}
            </div>
          )}

          {/* User Type select drop down */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">I am registering as</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              required
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-amber-500 text-xs font-bold bg-white transition-colors cursor-pointer"
            >
              <option value="Customer">Customer (Shipper / Cargo Poster)</option>
              <option value="Driver">Driver (Independent Transporter)</option>
              <option value="Fleet">Fleet Owner (Multiple Trucks)</option>
              <option value="Broker">Freight Broker (Agent)</option>
              <option value="Plant Owner">Plant / Heavy Machinery Owner</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Full Name */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">Full Name *</label>
              <input 
                type="text" 
                placeholder="e.g. Sipho Nkosi"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-500 text-xs font-bold bg-white transition-colors"
              />
            </div>

            {/* Phone */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">Phone (Min 10 Digits) *</label>
              <input 
                type="tel" 
                placeholder="e.g. 082 123 4567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-500 text-xs font-bold bg-white transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Province / State */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">Province / State *</label>
              <select
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                required
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-amber-500 text-xs font-bold bg-white transition-colors cursor-pointer"
              >
                {PROVINCES.map(prov => (
                  <option key={prov} value={prov}>{prov}</option>
                ))}
              </select>
            </div>

            {/* Email */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">Email Address *</label>
              <input 
                type="email" 
                placeholder="e.g. sipho@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-500 text-xs font-bold bg-white transition-colors"
              />
            </div>
          </div>

          {/* Password with Eye toggle */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">Password (Min 6 chars) *</label>
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-500 text-xs font-bold bg-white transition-colors pr-9"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-500 p-1"
              >
                {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {/* Driver License (Conditional) */}
          {role === 'Driver' && (
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">Driver License Number *</label>
              <input 
                type="text" 
                placeholder="e.g. DL-884920482"
                value={license}
                onChange={(e) => setLicense(e.target.value)}
                required
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-500 text-xs font-bold bg-white transition-colors"
              />
            </div>
          )}

          {/* Company Name (Conditional) */}
          {(role === 'Fleet' || role === 'Broker' || role === 'Plant Owner' || role === 'Customer') && (
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700">Company Name {role === 'Customer' ? <span className="text-slate-400 font-normal">(Optional)</span> : '*'}</label>
              <input 
                type="text" 
                placeholder={role === 'Customer' ? "e.g. African Logistics Ltd (Optional)" : "e.g. TransNet Logistics Ltd"}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required={role !== 'Customer'}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-500 text-xs font-bold bg-white transition-colors"
              />
            </div>
          )}

          {/* Submit button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#f99c00] hover:bg-[#e08b00] text-slate-955 font-black rounded-lg text-xs uppercase tracking-wider transition-colors mt-3 cursor-pointer shadow-sm disabled:opacity-50"
          >
            {loading ? 'Registering...' : 'CREATE ACCOUNT'}
          </button>
        </form>

        {/* Footer sign in direction */}
        <div className="text-xs text-slate-500 font-bold pt-2 border-t border-slate-100">
          Already have an account?{' '}
          <button
            onClick={() => navigate('/login')}
            className="text-[#f99c00] hover:text-[#e08b00] underline font-black transition-colors"
          >
            Sign in
          </button>
        </div>

      </div>

    </div>
  );
}
