import React, { useState, useEffect, useRef } from 'react';
import { Save, Globe, Mail, ShieldCheck, MapPin, Settings as SettingsIcon, RefreshCcw, CheckCircle2, User, Camera, DollarSign, Percent, Calculator, AlertCircle, ShieldAlert, Lock, Key, Eye, EyeOff } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { settingService } from '../../services/settingService';
import { authService } from '../../services/authService';
import { uploadService } from '../../services/uploadService';

export default function Settings() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryTab = new URLSearchParams(location.search).get('tab');
  const [activeTab, setActiveTab] = useState(queryTab === 'pricing' ? 'platform' : (queryTab || 'platform'));

  useEffect(() => {
    if (queryTab === 'pricing') {
      navigate('/admin-portal/pricing', { replace: true });
    }
  }, [queryTab, navigate]);

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('Settings Saved!');
  const [successDesc, setSuccessDesc] = useState('Global configurations have been updated.');
  
  const [settings, setSettings] = useState({
    SYSTEM_TIMEZONE: 'Africa/Johannesburg (SAST)',
    GOOGLE_MAPS_KEY: '',
    PAYMENT_GATEWAY_KEY: '',
    SMTP_SERVER: '',
    SMTP_PORT: '587',
    SMTP_USER: '',
    SMTP_PASS: '',
    PLATFORM_FEE_PCT: '10.00',
    FLEET_PAYOUT_PCT: '70.00',
    DRIVER_PAYOUT_PCT: '20.00',
    RATE_LIGHT_DUTY: '12.00',
    RATE_MEDIUM_DUTY: '18.00',
    RATE_HEAVY_DUTY: '30.00',
    RATE_REFRIGERATED: '25.00',
    RATE_WEIGHT_PER_TON: '1.50',
    RATE_FUEL_SURCHARGE_PCT: '10.00',
    RATE_TOLL_PER_100KM: '50.00',
    RATE_VAT_PCT: '15.00'
  });

  const [previewBookingAmount, setPreviewBookingAmount] = useState('10000');

  const [adminUser, setAdminUser] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    avatar: ''
  });
  const fileInputRef = useRef(null);

  const [credTab, setCredTab] = useState('password'); // 'password' | 'email'
  const [credForm, setCredForm] = useState({
    currentPassword: '',
    newEmail: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [credLoading, setCredLoading] = useState(false);
  const [credError, setCredError] = useState('');
  const [credSuccess, setCredSuccess] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const handleUpdateCredentials = async (e) => {
    if (e) e.preventDefault();
    setCredError('');
    setCredSuccess('');

    if (!credForm.currentPassword) {
      setCredError('Please enter your current password to verify your identity.');
      return;
    }

    if (credTab === 'password') {
      if (!credForm.newPassword) {
        setCredError('Please enter your new password.');
        return;
      }
      if (credForm.newPassword.length < 6) {
        setCredError('New password must be at least 6 characters long.');
        return;
      }
      if (credForm.newPassword !== credForm.confirmPassword) {
        setCredError('New password and confirmation password do not match.');
        return;
      }
    } else {
      // Email mode
      if (!credForm.newEmail || !credForm.newEmail.trim()) {
        setCredError('Please enter a new email address.');
        return;
      }
      const trimmed = credForm.newEmail.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmed)) {
        setCredError('Please enter a valid email address.');
        return;
      }
      if (trimmed === adminUser.email.toLowerCase()) {
        setCredError('New email must be different from your current email address.');
        return;
      }
    }

    try {
      setCredLoading(true);
      const payload = {
        currentPassword: credForm.currentPassword
      };

      if (credTab === 'password') {
        payload.newPassword = credForm.newPassword;
      } else {
        payload.newEmail = credForm.newEmail.trim().toLowerCase();
      }

      const res = await authService.changeCredentials(payload);
      if (res.success) {
        const msg = credTab === 'password' ? 'Password updated successfully!' : 'Email address updated successfully!';
        setCredSuccess(msg);
        setSuccessMessage('Credentials Updated!');
        setSuccessDesc(msg);
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3500);

        if (payload.newEmail) {
          setAdminUser(prev => ({ ...prev, email: payload.newEmail }));
        }

        setCredForm({
          currentPassword: '',
          newEmail: '',
          newPassword: '',
          confirmPassword: ''
        });
      }
    } catch (err) {
      let errorMsg = err.response?.data?.message || err.message || 'Failed to update credentials. Please verify your current password.';
      if (typeof errorMsg === 'string' && (errorMsg.includes('galat') || errorMsg.includes('Purana') || errorMsg.includes('password'))) {
        errorMsg = 'Current password is incorrect. Please check and try again.';
      } else if (typeof errorMsg === 'string' && (errorMsg.includes('pehle se') || errorMsg.includes('registered'))) {
        errorMsg = 'This email address is already in use by another account.';
      }
      setCredError(errorMsg);
    } finally {
      setCredLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
    const currentUser = authService.getCurrentUser();
    if (currentUser) {
      setAdminUser({
        first_name: currentUser.first_name || currentUser.firstName || '',
        last_name: currentUser.last_name || currentUser.lastName || '',
        email: currentUser.email || '',
        phone: currentUser.phone || '',
        avatar: currentUser.avatar || ''
      });
    }
  }, []);

  useEffect(() => {
    if (queryTab) setActiveTab(queryTab);
  }, [queryTab]);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await settingService.getSettings();
      if (res.success && res.data) {
        setSettings(prev => ({
          ...prev,
          ...res.data
        }));
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const platformPctVal = parseFloat(settings.PLATFORM_FEE_PCT) || 0;
  const fleetPctVal = parseFloat(settings.FLEET_PAYOUT_PCT) || 0;
  const driverPctVal = parseFloat(settings.DRIVER_PAYOUT_PCT) || 0;
  const totalAllocation = platformPctVal + fleetPctVal + driverPctVal;
  const isAllocationValid = Math.abs(totalAllocation - 100) < 0.01 && platformPctVal >= 0 && fleetPctVal >= 0 && driverPctVal >= 0;

  const handleSave = async () => {
    if (activeTab === 'payments' && !isAllocationValid) {
      alert('Cannot save invalid configuration: Allocation percentages must equal 100.00% and cannot be negative.');
      return;
    }

    try {
      setSaving(true);
      const res = await settingService.updateSettings(settings);
      if (res.success) {
        setSuccessMessage('Settings Saved!');
        setSuccessDesc('Global configurations have been updated.');
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
      } else {
        alert(res.message || 'Failed to update settings');
      }
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || 'Error updating settings');
    } finally {
      setSaving(false);
    }
  };

  const [avatarLoading, setAvatarLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  const handleChange = (key, value) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSaveProfile = async (e) => {
    if (e) e.preventDefault();
    setProfileError('');
    setProfileSuccess('');
    try {
      setProfileSaving(true);
      const res = await authService.updateProfile({
        first_name: adminUser.first_name,
        last_name: adminUser.last_name,
        phone: adminUser.phone,
        avatar: adminUser.avatar
      });
      if (res.success) {
        setProfileSuccess('Profile details saved successfully!');
        setSuccessMessage('Profile Saved!');
        setSuccessDesc('Your admin profile details have been saved.');
        setShowSuccess(true);
        setTimeout(() => {
          setShowSuccess(false);
          setProfileSuccess('');
        }, 3500);
      } else {
        setProfileError(res.message || 'Failed to save profile details.');
      }
    } catch (error) {
      console.error(error);
      setProfileError(error.response?.data?.message || error.message || 'Error saving profile details.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        setAvatarLoading(true);
        setProfileError('');
        const res = await uploadService.uploadFile(file);
        if (res.success && res.data) {
          const rawUrl = res.data.urls?.[0] || res.data.url;
          const fullUrl = rawUrl.startsWith('http') ? rawUrl : `${(import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace('/api/v1', '')}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
          setAdminUser(prev => ({ ...prev, avatar: fullUrl }));
          
          // Auto save avatar to profile
          await authService.updateProfile({
            first_name: adminUser.first_name,
            last_name: adminUser.last_name,
            phone: adminUser.phone,
            avatar: fullUrl
          });

          setProfileSuccess('Profile photo updated successfully!');
          setSuccessMessage('Avatar Updated!');
          setSuccessDesc('Your profile photo has been updated.');
          setShowSuccess(true);
          setTimeout(() => {
            setShowSuccess(false);
            setProfileSuccess('');
          }, 3500);
        }
      } catch (err) {
        console.error('Error uploading avatar:', err);
        setProfileError(err.response?.data?.message || err.message || 'Failed to upload profile photo');
      } finally {
        setAvatarLoading(false);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <RefreshCcw className="h-8 w-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Admin Configuration</h1>
          <p className="text-sm text-slate-500 font-medium">Manage platform settings and financial settlement rules</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={activeTab === 'profile' ? handleSaveProfile : handleSave}
            disabled={saving || (activeTab === 'payments' && !isAllocationValid)}
            className="flex items-center gap-2 px-6 py-2.5 bg-amber-500 text-slate-950 rounded-xl text-sm font-bold hover:bg-amber-400 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <RefreshCcw className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saving ? 'Saving...' : (activeTab === 'profile' ? 'Save Profile' : 'Save Settings')}
          </button>
        </div>
      </div>

      <div className="flex border-b border-slate-200 bg-white p-2 rounded-xl shadow-sm border gap-1">
        <button 
          onClick={() => { setActiveTab('platform'); navigate('/admin-portal/settings?tab=platform', { replace: true }); }}
          className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs font-bold rounded-lg transition-all ${
            activeTab === 'platform' 
              ? 'bg-slate-900 text-white shadow-sm' 
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <SettingsIcon className="h-4 w-4" />
          Platform Settings
        </button>
        <button 
          onClick={() => { setActiveTab('payments'); navigate('/admin-portal/settings?tab=payments', { replace: true }); }}
          className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs font-bold rounded-lg transition-all ${
            activeTab === 'payments' 
              ? 'bg-amber-500 text-slate-950 font-black shadow-sm' 
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <DollarSign className="h-4 w-4" />
          Settlement Allocation
        </button>
        <button 
          onClick={() => { setActiveTab('profile'); navigate('/admin-portal/settings?tab=profile', { replace: true }); }}
          className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs font-bold rounded-lg transition-all ${
            activeTab === 'profile' 
              ? 'bg-slate-900 text-white shadow-sm' 
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <User className="h-4 w-4" />
          My Profile
        </button>
      </div>

      {activeTab === 'platform' && (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Localization & Region */}
        <div className="md:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                <Globe className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Regional Settings</h2>
            </div>
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Operating Country</label>
                <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 text-slate-700 font-medium cursor-not-allowed" disabled>
                  <option>South Africa</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Default Currency</label>
                <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 text-slate-700 font-medium cursor-not-allowed" disabled>
                  <option>ZAR (South African Rand)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">System Timezone</label>
                <select 
                  value={settings.SYSTEM_TIMEZONE}
                  onChange={(e) => handleChange('SYSTEM_TIMEZONE', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:border-amber-500 focus:outline-none"
                >
                  <option value="Africa/Johannesburg (SAST)">Africa/Johannesburg (SAST)</option>
                  <option value="Africa/Harare (CAT)">Africa/Harare (CAT)</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-2 space-y-6">

          {/* Admin Credentials & Security (Email & Password Change) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
                  <Key className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900">Admin Security & Credentials</h2>
                  <p className="text-xs text-slate-500 font-medium">Update your administrator login email or change your password</p>
                </div>
              </div>
            </div>

            {/* Mode Selector Tabs */}
            <div className="flex bg-slate-100 p-1 rounded-xl mb-6 border border-slate-200/60">
              <button
                type="button"
                onClick={() => { setCredTab('password'); setCredError(''); setCredSuccess(''); }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  credTab === 'password'
                    ? 'bg-white text-slate-950 font-black shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Lock className="h-3.5 w-3.5 text-amber-500" />
                <span>Change Password</span>
              </button>
              <button
                type="button"
                onClick={() => { setCredTab('email'); setCredError(''); setCredSuccess(''); }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  credTab === 'email'
                    ? 'bg-white text-slate-950 font-black shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Mail className="h-3.5 w-3.5 text-amber-500" />
                <span>Change Email Address</span>
              </button>
            </div>

            {credError && (
              <div className="mb-5 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-bold flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{credError}</span>
              </div>
            )}

            {credSuccess && (
              <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl font-bold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{credSuccess}</span>
              </div>
            )}

            <form onSubmit={handleUpdateCredentials} className="space-y-4">
              {credTab === 'password' ? (
                <>
                  {/* Current Password Field */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-1.5">
                    <label className="block text-xs font-black uppercase tracking-wide text-slate-800">
                      Current Password <span className="text-red-500">*</span>
                    </label>
                    <p className="text-[11px] text-slate-500 font-medium">Enter your existing administrator password to authorize this change.</p>
                    <div className="relative">
                      <input 
                        type={showCurrentPass ? 'text' : 'password'}
                        value={credForm.currentPassword}
                        onChange={(e) => setCredForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                        placeholder="Enter your current password"
                        required
                        className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:border-amber-500 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPass(!showCurrentPass)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showCurrentPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* New Password & Confirm Password */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-black uppercase tracking-wide text-slate-700">
                        New Password <span className="text-red-500">*</span>
                      </label>
                      <p className="text-[11px] text-slate-400 font-medium">Minimum 6 characters long.</p>
                      <div className="relative">
                        <input 
                          type={showNewPass ? 'text' : 'password'}
                          value={credForm.newPassword}
                          onChange={(e) => setCredForm(prev => ({ ...prev, newPassword: e.target.value }))}
                          placeholder="Enter new password"
                          required
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500 transition-colors pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPass(!showNewPass)}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showNewPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-black uppercase tracking-wide text-slate-700">
                        Confirm New Password <span className="text-red-500">*</span>
                      </label>
                      <p className="text-[11px] text-slate-400 font-medium">Re-type your new password to verify.</p>
                      <div className="relative">
                        <input 
                          type={showConfirmPass ? 'text' : 'password'}
                          value={credForm.confirmPassword}
                          onChange={(e) => setCredForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                          placeholder="Re-type new password"
                          required
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500 transition-colors pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPass(!showConfirmPass)}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showConfirmPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={credLoading}
                      className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-colors shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {credLoading ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                      {credLoading ? 'UPDATING PASSWORD...' : 'UPDATE PASSWORD'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Change Email Form */}
                  <div className="bg-amber-50/60 p-4 rounded-xl border border-amber-200/70 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">Current Admin Email</span>
                      <span className="text-sm font-extrabold text-slate-900">{adminUser.email || 'Not Available'}</span>
                    </div>
                    <span className="px-2.5 py-1 bg-amber-200/60 text-amber-900 rounded-lg text-[10px] font-bold uppercase">Active</span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-black uppercase tracking-wide text-slate-700">
                      New Email Address <span className="text-red-500">*</span>
                    </label>
                    <p className="text-[11px] text-slate-500 font-medium">Enter the new email address you want to use for administrator login.</p>
                    <input 
                      type="email"
                      value={credForm.newEmail}
                      onChange={(e) => setCredForm(prev => ({ ...prev, newEmail: e.target.value }))}
                      placeholder="e.g. newadmin@gmail.com"
                      required
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500 transition-colors"
                    />
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-1.5">
                    <label className="block text-xs font-black uppercase tracking-wide text-slate-800">
                      Current Password (for Verification) <span className="text-red-500">*</span>
                    </label>
                    <p className="text-[11px] text-slate-500 font-medium">Enter your current password to confirm this email change.</p>
                    <div className="relative">
                      <input 
                        type={showCurrentPass ? 'text' : 'password'}
                        value={credForm.currentPassword}
                        onChange={(e) => setCredForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                        placeholder="Enter your current password"
                        required
                        className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:border-amber-500 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPass(!showCurrentPass)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showCurrentPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={credLoading}
                      className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-colors shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {credLoading ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                      {credLoading ? 'UPDATING EMAIL...' : 'UPDATE EMAIL ADDRESS'}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>

      </div>
      )}

      {activeTab === 'payments' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fadeIn">
          {/* Main Percentage Configuration */}
          <div className="md:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
                  <Percent className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900 tracking-tight">Payment & Settlement Configuration</h2>
                  <p className="text-xs text-slate-500 font-medium">Configure global payout allocation percentages for verified bookings.</p>
                </div>
              </div>

              {/* Allocation Percentage Inputs */}
              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                    <label className="block text-xs font-extrabold text-slate-800">Platform Commission</label>
                    <div className="relative mt-1">
                      <input 
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={settings.PLATFORM_FEE_PCT}
                        onChange={(e) => handleChange('PLATFORM_FEE_PCT', e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-black focus:outline-none focus:border-amber-500 pr-8"
                      />
                      <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">%</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-semibold block mt-1">LoadAfrica System Cut</span>
                  </div>

                  <div className="space-y-1 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                    <label className="block text-xs font-extrabold text-slate-800">Fleet Owner Share</label>
                    <div className="relative mt-1">
                      <input 
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={settings.FLEET_PAYOUT_PCT}
                        onChange={(e) => handleChange('FLEET_PAYOUT_PCT', e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-black focus:outline-none focus:border-amber-500 pr-8"
                      />
                      <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">%</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-semibold block mt-1">Transporter / Vehicle Owner</span>
                  </div>

                  <div className="space-y-1 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                    <label className="block text-xs font-extrabold text-slate-800">Driver Share</label>
                    <div className="relative mt-1">
                      <input 
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={settings.DRIVER_PAYOUT_PCT}
                        onChange={(e) => handleChange('DRIVER_PAYOUT_PCT', e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-black focus:outline-none focus:border-amber-500 pr-8"
                      />
                      <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">%</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-semibold block mt-1">Operator / Driver Cut</span>
                  </div>
                </div>

                {/* Total Allocation Validation Indicator Banner */}
                <div className={`p-4 rounded-xl border flex items-center justify-between transition-all ${
                  isAllocationValid 
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}>
                  <div className="flex items-center gap-3">
                    {isAllocationValid ? (
                      <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="h-6 w-6 text-red-600 shrink-0" />
                    )}
                    <div>
                      <p className="font-extrabold text-xs tracking-tight">
                        Total Allocation: <span className="font-mono text-sm font-black">{totalAllocation.toFixed(2)}%</span>
                      </p>
                      <p className="text-[11px] font-semibold mt-0.5 opacity-90">
                        {isAllocationValid 
                          ? '✓ Valid allocation. Platform, Fleet, and Driver percentages sum to exactly 100.00%.' 
                          : (totalAllocation < 100 
                              ? `Allocation must equal 100.00%. Current sum is short by ${(100 - totalAllocation).toFixed(2)}%.` 
                              : `Allocation cannot exceed 100.00%. Current sum exceeds by ${(totalAllocation - 100).toFixed(2)}%.`)}
                      </p>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                    isAllocationValid ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
                  }`}>
                    {isAllocationValid ? 'VALID' : 'INVALID'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Live Settlement Preview Calculator */}
          <div className="md:col-span-1 space-y-6">
            <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-xl space-y-5">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Calculator className="h-5 w-5 text-amber-400" />
                <h3 className="text-sm font-black tracking-tight text-white uppercase">Settlement Preview</h3>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-400">Test Booking Amount (ZAR)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs font-extrabold text-slate-500">ZAR</span>
                  <input 
                    type="number"
                    value={previewBookingAmount}
                    onChange={(e) => setPreviewBookingAmount(e.target.value)}
                    placeholder="10000"
                    className="w-full pl-12 pr-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-sm font-mono font-bold text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Calculated Breakdown */}
              <div className="space-y-3 pt-2 text-xs divide-y divide-slate-800/80">
                <div className="flex justify-between items-center pt-2">
                  <span className="text-slate-400 font-semibold">Platform Cut ({platformPctVal.toFixed(2)}%)</span>
                  <span className="font-mono font-bold text-amber-400">
                    ZAR {(((parseFloat(previewBookingAmount) || 0) * platformPctVal) / 100).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                  </span>
                </div>

                <div className="flex justify-between items-center pt-2">
                  <span className="text-slate-400 font-semibold">Fleet Owner ({fleetPctVal.toFixed(2)}%)</span>
                  <span className="font-mono font-bold text-emerald-400">
                    ZAR {(((parseFloat(previewBookingAmount) || 0) * fleetPctVal) / 100).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                  </span>
                </div>

                <div className="flex justify-between items-center pt-2">
                  <span className="text-slate-400 font-semibold">Driver Share ({driverPctVal.toFixed(2)}%)</span>
                  <span className="font-mono font-bold text-blue-400">
                    ZAR {(((parseFloat(previewBookingAmount) || 0) * driverPctVal) / 100).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                  </span>
                </div>

                <div className="flex justify-between items-center pt-3 font-black text-sm text-white">
                  <span>Total Escrow Split</span>
                  <span className="font-mono text-emerald-400">
                    ZAR {(parseFloat(previewBookingAmount) || 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/80">
                <p className="text-[10px] text-slate-500 font-semibold leading-relaxed">
                  * Preview Only — Does not modify actual database records or generate invoices.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="space-y-6 max-w-2xl">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900">Personal Information</h2>
                <p className="text-xs text-slate-500 font-medium">Update your admin profile picture and contact details</p>
              </div>
            </div>

            {profileError && (
              <div className="mb-4 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-bold flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            {profileSuccess && (
              <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl font-bold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{profileSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start p-4 bg-slate-50 rounded-2xl border border-slate-150">
                <div className="flex flex-col items-center gap-2 shrink-0">
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="relative group cursor-pointer"
                  >
                    <div className="h-24 w-24 rounded-full bg-white border-4 border-white shadow-md overflow-hidden relative">
                      {adminUser.avatar ? (
                        <img 
                          src={adminUser.avatar.startsWith('http') ? adminUser.avatar : `${(import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace('/api/v1', '')}${adminUser.avatar.startsWith('/') ? '' : '/'}${adminUser.avatar}`} 
                          alt="Profile" 
                          className="h-full w-full object-cover" 
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-3xl font-black text-slate-400 bg-slate-100">
                          {(adminUser.first_name || 'A')[0].toUpperCase()}
                        </div>
                      )}
                      
                      <div className="absolute inset-0 bg-slate-900/50 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Camera className="h-6 w-6 text-white mb-1" />
                        <span className="text-[9px] font-black text-white uppercase tracking-wider">Change</span>
                      </div>

                      {avatarLoading && (
                        <div className="absolute inset-0 bg-slate-900/70 flex items-center justify-center">
                          <RefreshCcw className="h-6 w-6 text-amber-400 animate-spin" />
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                      className="absolute -bottom-1 -right-1 p-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-full shadow-md transition-colors cursor-pointer border-2 border-white"
                      title="Upload Photo"
                    >
                      <Camera className="h-3.5 w-3.5 font-bold" />
                    </button>
                  </div>
                  
                  <input 
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/png, image/jpeg, image/jpg, image/webp"
                    onChange={handleAvatarChange}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={avatarLoading}
                    className="text-xs font-bold text-amber-600 hover:text-amber-700 underline cursor-pointer mt-1"
                  >
                    {avatarLoading ? 'Uploading...' : 'Upload Photo'}
                  </button>
                </div>

                <div className="flex-1 w-full space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-xs font-black uppercase tracking-wide text-slate-700">First Name *</label>
                      <input 
                        type="text"
                        value={adminUser.first_name}
                        onChange={(e) => setAdminUser(prev => ({...prev, first_name: e.target.value}))}
                        required
                        placeholder="Admin First Name"
                        className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:border-amber-500 transition-colors"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-black uppercase tracking-wide text-slate-700">Last Name *</label>
                      <input 
                        type="text"
                        value={adminUser.last_name}
                        onChange={(e) => setAdminUser(prev => ({...prev, last_name: e.target.value}))}
                        required
                        placeholder="Admin Last Name"
                        className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:border-amber-500 transition-colors"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-xs font-black uppercase tracking-wide text-slate-700">Email Address (Read-Only)</label>
                      <input 
                        type="email"
                        value={adminUser.email}
                        disabled
                        className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-500 cursor-not-allowed font-medium"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-black uppercase tracking-wide text-slate-700">Phone Number</label>
                      <input 
                        type="tel"
                        value={adminUser.phone}
                        onChange={(e) => setAdminUser(prev => ({...prev, phone: e.target.value}))}
                        placeholder="+27..."
                        className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:border-amber-500 transition-colors"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={profileSaving}
                  className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-955 rounded-xl text-xs font-black uppercase tracking-wider transition-colors shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {profileSaving ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {profileSaving ? 'SAVING PROFILE...' : 'SAVE PROFILE DETAILS'}
                </button>
              </div>
            </form>
          </div>

          {/* Security Card in Profile Tab */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
                <Key className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900">Change Email & Password</h2>
                <p className="text-xs text-slate-500 font-medium">Purane password se verify karke naya email ya password set karein</p>
              </div>
            </div>

            {credError && (
              <div className="mb-4 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-bold flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{credError}</span>
              </div>
            )}

            {credSuccess && (
              <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl font-bold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{credSuccess}</span>
              </div>
            )}

            <form onSubmit={handleUpdateCredentials} className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2">
                <label className="block text-xs font-black uppercase tracking-wide text-slate-800">
                  Purana (Current) Password *
                </label>
                <div className="relative">
                  <input 
                    type={showCurrentPass ? 'text' : 'password'}
                    value={credForm.currentPassword}
                    onChange={(e) => setCredForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                    placeholder="Enter current password"
                    required
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:border-amber-500 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showCurrentPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700">
                    Naya Email (Optional)
                  </label>
                  <input 
                    type="email"
                    value={credForm.newEmail}
                    onChange={(e) => setCredForm(prev => ({ ...prev, newEmail: e.target.value }))}
                    placeholder={adminUser.email || 'e.g. newadmin@gmail.com'}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700">
                    Naya Password (Optional)
                  </label>
                  <div className="relative">
                    <input 
                      type={showNewPass ? 'text' : 'password'}
                      value={credForm.newPassword}
                      onChange={(e) => setCredForm(prev => ({ ...prev, newPassword: e.target.value }))}
                      placeholder="Min 6 characters"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500 transition-colors pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass(!showNewPass)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showNewPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {credForm.newPassword && (
                <div className="space-y-1">
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700">
                    Confirm Naya Password *
                  </label>
                  <input 
                    type="password"
                    value={credForm.confirmPassword}
                    onChange={(e) => setCredForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                    placeholder="Confirm your new password"
                    required
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={credLoading}
                  className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-colors shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {credLoading ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                  {credLoading ? 'UPDATING...' : 'UPDATE EMAIL & PASSWORD'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showSuccess && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce">
          <div className="bg-emerald-500 text-white px-6 py-4 rounded-2xl shadow-xl flex items-center gap-3">
            <div className="bg-white/20 p-1.5 rounded-full">
              <CheckCircle2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="font-black text-sm">{successMessage}</p>
              <p className="text-xs font-semibold text-emerald-100">{successDesc}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
