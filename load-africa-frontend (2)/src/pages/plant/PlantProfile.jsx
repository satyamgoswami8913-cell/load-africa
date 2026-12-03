import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { 
  User, Building, Save, Mail, Phone, MapPin, 
  ShieldCheck, AlertCircle, Settings, CheckCircle2, Lock, Camera
} from 'lucide-react';
import { Button, Input } from '../../components/ui';
import { authService } from '../../services/authService';

export default function PlantProfile() {
  const location = useLocation();
  const queryTab = new URLSearchParams(location.search).get('tab');
  const [activeTab, setActiveTab] = useState(queryTab || 'profile');
  
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState('');
  const [avatar, setAvatar] = useState(() => localStorage.getItem('plant_owner_avatar') || '');

  const currentUser = authService.getCurrentUser() || {};
  
  const [profileData, setProfileData] = useState({
    first_name: currentUser.first_name || 'Demo',
    last_name: currentUser.last_name || 'Plant',
    email: currentUser.email || 'demoplant@gmail.com',
    phone: currentUser.phone || '+27 82 555 9988',
    company_name: 'Demo Plant & Heavy Machinery Hire',
    registration_number: '2024/998877/07',
    tax_number: 'ZA987654321',
    address: '14 Heavy Industry Way, Midrand, Gauteng'
  });

  const [settingsData, setSettingsData] = useState({
    emailNotifications: true,
    smsAlerts: true,
    autoApproveHire: false,
    twoFactorAuth: false
  });

  useEffect(() => {
    if (queryTab) {
      setActiveTab(queryTab);
    }
  }, [queryTab]);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Immediate optimistic preview
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setAvatar(event.target.result);
        localStorage.setItem('plant_owner_avatar', event.target.result);
      }
    };
    reader.readAsDataURL(file);

    try {
      const { uploadService } = await import('../../services/uploadService');
      const res = await uploadService.uploadFile(file);
      if (res.success && res.data.urls.length > 0) {
        const rawUrl = res.data.urls[0];
        const url = (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) 
          ? rawUrl 
          : `http://localhost:5000${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
        setAvatar(url);
        localStorage.setItem('plant_owner_avatar', url);
      }
    } catch (err) {
      // Fallback stays on FileReader preview
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setTimeout(() => {
      setSaving(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    }, 600);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12 text-left animate-fadeIn">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="relative group">
            {avatar ? (
              <img 
                src={avatar} 
                alt="Profile Avatar" 
                className="h-16 w-16 rounded-2xl object-cover border border-slate-200 shadow-sm" 
              />
            ) : (
              <div className="h-16 w-16 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-black text-xl border border-amber-500/20 shadow-sm">
                {profileData.first_name[0]}{profileData.last_name[0]}
              </div>
            )}
            <label className="absolute -bottom-1.5 -right-1.5 p-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl shadow-lg cursor-pointer transition-transform group-hover:scale-110">
              <Camera className="h-3.5 w-3.5" />
              <input 
                type="file" 
                accept="image/*" 
                className="hidden" 
                onChange={handleAvatarChange}
              />
            </label>
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              {profileData.first_name} {profileData.last_name}
            </h1>
            <div className="flex items-center gap-3 mt-0.5">
              <p className="text-xs font-semibold text-slate-500">
                {profileData.company_name} · Yellow Metal Plant Owner
              </p>
              <label className="cursor-pointer text-xs font-bold text-amber-600 hover:text-amber-700 underline">
                Change Photo
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={handleAvatarChange}
                />
              </label>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-xl border border-emerald-100 text-xs font-bold">
          <ShieldCheck className="h-4 w-4" /> Verified Enterprise
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex border-b border-slate-200 gap-6">
        <button
          onClick={() => setActiveTab('profile')}
          className={`pb-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'profile'
              ? 'border-amber-500 text-slate-900 font-black'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <User className="h-4 w-4" /> My Profile
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`pb-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'settings'
              ? 'border-amber-500 text-slate-900 font-black'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Settings className="h-4 w-4" /> Account Settings
        </button>
      </div>

      {saveSuccess && (
        <div className="bg-emerald-50 text-emerald-700 p-4 rounded-xl flex items-center gap-3 text-xs font-bold border border-emerald-100">
          <CheckCircle2 className="h-4 w-4" /> Profile & Settings saved successfully!
        </div>
      )}

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-xl flex items-center gap-3 text-xs font-bold border border-red-100">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}

      {activeTab === 'profile' ? (
        <form onSubmit={handleSave} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <h3 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Building className="h-4 w-4 text-amber-500" /> Plant Business Profile
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="First Name"
              value={profileData.first_name}
              onChange={e => setProfileData({ ...profileData, first_name: e.target.value })}
              required
            />
            <Input
              label="Last Name"
              value={profileData.last_name}
              onChange={e => setProfileData({ ...profileData, last_name: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Email Address"
              type="email"
              icon={Mail}
              value={profileData.email}
              onChange={e => setProfileData({ ...profileData, email: e.target.value })}
              required
            />
            <Input
              label="Phone Number"
              icon={Phone}
              value={profileData.phone}
              onChange={e => setProfileData({ ...profileData, phone: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Company Name"
              icon={Building}
              value={profileData.company_name}
              onChange={e => setProfileData({ ...profileData, company_name: e.target.value })}
            />
            <Input
              label="Company Registration (CIPC)"
              value={profileData.registration_number}
              onChange={e => setProfileData({ ...profileData, registration_number: e.target.value })}
            />
          </div>

          <Input
            label="Business Depot Address"
            icon={MapPin}
            value={profileData.address}
            onChange={e => setProfileData({ ...profileData, address: e.target.value })}
          />

          <div className="pt-4 flex justify-end">
            <Button type="submit" disabled={saving} className="px-6">
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Saving...' : 'Save Profile Changes'}
            </Button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSave} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <h3 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Settings className="h-4 w-4 text-amber-500" /> Plant Preferences & Security
          </h3>

          <div className="space-y-4 divide-y divide-slate-100">
            <div className="pt-2 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900">Email Notifications</p>
                <p className="text-xs text-slate-500">Receive instant email alerts for new equipment hire requests.</p>
              </div>
              <button
                type="button"
                onClick={() => setSettingsData(prev => ({ ...prev, emailNotifications: !prev.emailNotifications }))}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settingsData.emailNotifications ? 'bg-amber-500' : 'bg-slate-300'}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settingsData.emailNotifications ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>

            <div className="pt-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900">SMS Alerts</p>
                <p className="text-xs text-slate-500">Receive dispatch SMS notifications on your mobile number.</p>
              </div>
              <button
                type="button"
                onClick={() => setSettingsData(prev => ({ ...prev, smsAlerts: !prev.smsAlerts }))}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settingsData.smsAlerts ? 'bg-amber-500' : 'bg-slate-300'}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settingsData.smsAlerts ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>

            <div className="pt-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900">Two-Factor Authentication (2FA)</p>
                <p className="text-xs text-slate-500">Add an extra layer of security to your Plant Owner portal.</p>
              </div>
              <button
                type="button"
                onClick={() => setSettingsData(prev => ({ ...prev, twoFactorAuth: !prev.twoFactorAuth }))}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settingsData.twoFactorAuth ? 'bg-emerald-500' : 'bg-slate-300'}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settingsData.twoFactorAuth ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <Button type="submit" disabled={saving} className="px-6">
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
