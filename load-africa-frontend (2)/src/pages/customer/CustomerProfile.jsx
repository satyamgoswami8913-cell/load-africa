import React, { useState, useEffect, useRef } from 'react';
import { 
  User, Mail, Phone, Building, Save, Camera, Check, 
  Package, Truck, Clock, CheckCircle2, ShieldCheck
} from 'lucide-react';
import { customerService } from '../../services/customerService';
import { authService } from '../../services/authService';

export default function CustomerProfile() {
  const fileInputRef = useRef(null);
  
  const [user, setUser] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    avatar: ''
  });

  const [statsData, setStatsData] = useState({
    totalBookings: 0,
    activeBookingsCount: 0,
    pendingQuotesCount: 0,
  });

  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    fetchProfileData();
  }, []);

  const fetchProfileData = async () => {
    try {
      setLoading(true);
      const currentUser = authService.getCurrentUser();
      
      const res = await customerService.getProfile();
      if (res.success && res.data) {
        const u = res.data;
        setUser({
          name: `${u.first_name || ''} ${u.last_name || ''}`.trim() || currentUser?.first_name || '',
          email: u.email || currentUser?.email || '',
          phone: u.phone || '',
          company: u.company_name || '',
          avatar: u.avatar || currentUser?.avatar || ''
        });
      } else if (currentUser) {
        setUser({
          name: `${currentUser.first_name || ''} ${currentUser.last_name || ''}`.trim(),
          email: currentUser.email || '',
          phone: currentUser.phone || '',
          company: currentUser.company_name || '',
          avatar: currentUser.avatar || ''
        });
      }

      // Fetch live customer dashboard stats
      try {
        const dashRes = await customerService.getDashboardStats();
        if (dashRes.success && dashRes.data) {
          const stats = dashRes.data.stats || dashRes.data;
          setStatsData({
            totalBookings: stats.totalBookings ?? 0,
            activeBookingsCount: stats.activeBookingsCount ?? stats.activeDeliveries ?? stats.activeBookings ?? 0,
            pendingQuotesCount: stats.pendingQuotesCount ?? stats.pendingQuotations ?? stats.pendingQuotes ?? 0,
            completedBookingsCount: stats.completedBookingsCount ?? 0,
          });
        }
      } catch (err) {
        console.warn("Failed to load dashboard stats", err);
      }

    } catch (err) {
      console.error("Failed to fetch customer profile:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingAvatar(true);
      const res = await customerService.uploadAvatar(file);
      if (res.success && res.data?.url) {
        const newAvatarUrl = res.data.url;
        setUser(prev => ({ ...prev, avatar: newAvatarUrl }));

        // Persist to DB and sync session storage & dispatch event
        await authService.updateProfile({ avatar: newAvatarUrl });
      }
    } catch (err) {
      console.error("Failed to upload avatar", err);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const nameParts = user.name.trim().split(' ');
      const first_name = nameParts[0] || '';
      const last_name = nameParts.slice(1).join(' ') || '';

      const res = await authService.updateProfile({
        first_name,
        last_name,
        phone: user.phone,
        company_name: user.company,
        avatar: user.avatar
      });

      if (res.success) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (err) {
      console.error("Failed to update profile", err);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12 text-left">
      
      {/* Top Profile Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-5">
            {/* Avatar Upload */}
            <div className="relative group shrink-0">
              <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-amber-500 bg-amber-50 shadow-sm flex items-center justify-center">
                {user.avatar ? (
                  <img src={user.avatar} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-10 h-10 text-amber-600" />
                )}
                {uploadingAvatar && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-full">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
              </div>
              <button 
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 p-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-full shadow-md transition-transform transform active:scale-95 cursor-pointer"
                title="Upload Photo"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              <input 
                ref={fileInputRef} 
                type="file" 
                accept="image/*" 
                className="hidden" 
                onChange={handleAvatarChange} 
              />
            </div>

            {/* User Meta */}
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-black text-slate-900">{user.name || 'Load Customer'}</h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200">
                  Load Owner / Shipper
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-1 flex items-center gap-3">
                <span>{user.email}</span>
                {user.phone && <span>• {user.phone}</span>}
              </p>
              {user.company && (
                <p className="text-xs text-slate-600 font-bold mt-1 flex items-center gap-1">
                  <Building className="w-3.5 h-3.5 text-amber-600" />
                  <span>{user.company}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Live Trip & Booking Statistics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6">
          <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-100 text-left">
            <div className="flex items-center justify-between text-amber-600 mb-1">
              <span className="text-[10px] font-black uppercase tracking-wider">Total Bookings</span>
              <Package className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-slate-900">{statsData.totalBookings ?? 0}</p>
            <p className="text-[10px] font-bold text-slate-400 mt-0.5">Lifetime platform loads</p>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100 text-left">
            <div className="flex items-center justify-between text-emerald-600 mb-1">
              <span className="text-[10px] font-black uppercase tracking-wider">Active Deliveries</span>
              <Truck className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-slate-900">{statsData.activeBookingsCount ?? 0}</p>
            <p className="text-[10px] font-bold text-slate-400 mt-0.5">Currently on road</p>
          </div>

          <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 text-left">
            <div className="flex items-center justify-between text-blue-600 mb-1">
              <span className="text-[10px] font-black uppercase tracking-wider">Pending Quotes</span>
              <Clock className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-slate-900">{statsData.pendingQuotesCount ?? 0}</p>
            <p className="text-[10px] font-bold text-slate-400 mt-0.5">Awaiting acceptance</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left">
            <div className="flex items-center justify-between text-slate-600 mb-1">
              <span className="text-[10px] font-black uppercase tracking-wider">Completed Trips</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-black text-slate-900">
              {statsData.completedBookingsCount ?? 0}
            </p>
            <p className="text-[10px] font-bold text-slate-400 mt-0.5">Successfully delivered</p>
          </div>
        </div>
      </div>

      {/* Edit Profile Form */}
      <form onSubmit={handleSaveProfile} className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-lg">Personal & Company Information</h3>
            <p className="text-xs text-slate-400">Update your contact details and registered billing information.</p>
          </div>
          {saved && (
            <span className="px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-lg border border-emerald-200 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> Profile Updated
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Full Name</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input 
                type="text" 
                value={user.name}
                onChange={(e) => setUser({ ...user, name: e.target.value })}
                placeholder="e.g. John Smith"
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 focus:bg-white rounded-xl text-slate-800 focus:outline-none focus:border-amber-500 text-sm font-semibold transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Company Name</label>
            <div className="relative">
              <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input 
                type="text" 
                value={user.company}
                onChange={(e) => setUser({ ...user, company: e.target.value })}
                placeholder="e.g. Logistics Africa Pty Ltd"
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 focus:bg-white rounded-xl text-slate-800 focus:outline-none focus:border-amber-500 text-sm font-semibold transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input 
                type="email" 
                value={user.email}
                disabled
                className="w-full pl-10 pr-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 text-sm font-semibold cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Phone Number</label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input 
                type="text" 
                value={user.phone}
                onChange={(e) => setUser({ ...user, phone: e.target.value })}
                placeholder="e.g. +27 82 123 4567"
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 focus:bg-white rounded-xl text-slate-800 focus:outline-none focus:border-amber-500 text-sm font-semibold transition-all"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
          <button 
            type="submit"
            className="flex items-center gap-2 px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black rounded-xl transition-all shadow-md cursor-pointer"
          >
            <Save className="h-4 w-4" />
            Save Profile Changes
          </button>
        </div>
      </form>

    </div>
  );
}
