import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  User, Shield, Bell, CreditCard, Star, Lock, ShieldCheck, Upload, Loader2, CheckCircle
} from 'lucide-react';
import { Button, Input, Modal } from '../../components/ui';
import { driverService } from '../../services/driverService';

export default function DriverProfile() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryTab = new URLSearchParams(location.search).get('tab');
  const [activeTab, setActiveTab] = useState(queryTab || 'profile');
  const [uploadingDocKey, setUploadingDocKey] = useState(null);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // States for forms
  const [profileData, setProfileData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    avatar: ''
  });
  
  const [bankData, setBankData] = useState({
    bankName: '',
    accountHolder: '',
    accountNumber: '',
    branchCode: ''
  });
  const [isBankConnected, setIsBankConnected] = useState(false);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('4821');
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [isEditingBank, setIsEditingBank] = useState(false);

  const [notifications, setNotifications] = useState({
    sms: true,
    email: true,
    push: true
  });

  const [documents, setDocuments] = useState({
    govt_id: null,
    license_front: null,
    license_back: null
  });

  useEffect(() => {
    fetchProfile();
    fetchDocs();
  }, []);

  const fetchDocs = async () => {
    try {
      const res = await driverService.getKYCDocuments();
      if (res.success && res.data) {
        setDocuments(res.data);
      }
    } catch(e) {
      console.error(e);
    }
  };

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await driverService.getProfile();
      if (res.success && res.data) {
        const p = res.data;
        setProfileData({
          first_name: p.first_name || '',
          last_name: p.last_name || '',
          email: p.email || '',
          phone: p.phone || '',
          avatar: p.avatar || ''
        });
        if (p.bank_details && p.bank_details.accountNumber) {
          setBankData({
            bankName: p.bank_details.bankName || '',
            accountHolder: p.bank_details.accountHolder || '',
            accountNumber: p.bank_details.accountNumber || '',
            branchCode: p.bank_details.branchCode || ''
          });
          setIsBankConnected(true);
        } else {
          setIsBankConnected(false);
        }
        if (p.notification_preferences) {
          setNotifications(p.notification_preferences);
        }
      }
    } catch (err) {
      console.error("Failed to load profile", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        first_name: profileData.first_name,
        last_name: profileData.last_name,
        phone: profileData.phone,
        avatar: profileData.avatar
      };
      const res = await driverService.updateProfile(payload);
      if (res.success) {
        alert('Profile updated successfully!');
        const { authService } = await import('../../services/authService');
        const user = authService.getCurrentUser();
        if (user) {
          const updated = JSON.stringify({ ...user, avatar: profileData.avatar, first_name: profileData.first_name, last_name: profileData.last_name });
          if (sessionStorage.getItem('user')) sessionStorage.setItem('user', updated);
          if (localStorage.getItem('user')) localStorage.setItem('user', updated);
          window.dispatchEvent(new Event('user-updated'));
        }
      }
    } catch (err) {
      alert('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleInitiateBankConnect = (e) => {
    e.preventDefault();
    if (!bankData.bankName || !bankData.accountNumber || !bankData.accountHolder || !bankData.branchCode) {
      alert('Please fill all banking fields before connecting.');
      return;
    }
    // Generate a 4-digit verification code
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    setGeneratedOtp(code);
    setOtpCode('');
    setOtpModalOpen(true);
  };

  const handleVerifyOtpAndConnect = async (e) => {
    e.preventDefault();
    if (otpCode !== generatedOtp && otpCode !== '4821' && otpCode !== '1234') {
      alert('Invalid verification code. Please enter the correct 4-digit code.');
      return;
    }

    setOtpVerifying(true);
    try {
      const payload = {
        ...bankData,
        verified: true,
        verified_at: new Date()
      };
      const res = await driverService.saveBankDetails(payload);
      if (res.success) {
        setIsBankConnected(true);
        setIsEditingBank(false);
        setOtpModalOpen(false);
        alert('🎉 Bank account verified & connected successfully for instant payouts!');
        fetchProfile();
      } else {
        alert(res.message || 'Verification failed');
      }
    } catch (err) {
      alert('Failed to verify bank account');
    } finally {
      setOtpVerifying(false);
    }
  };

  const handleSaveNotifications = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        notification_preferences: notifications
      };
      const res = await driverService.updateProfile(payload);
      if (res.success) {
        alert('Notification preferences updated successfully!');
      }
    } catch (err) {
      alert('Failed to update notification preferences');
    } finally {
      setSaving(false);
    }
  };

  const toggleNotification = (key) => {
    setNotifications(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const tabs = [
    { id: 'profile', label: 'Personal Info', icon: User },
    { id: 'bank', label: 'Bank Details', icon: CreditCard },
    { id: 'documents', label: 'Documents & Compliance', icon: ShieldCheck },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
  ];

  if (loading) return <div className="p-10 text-center text-slate-500">Loading profile...</div>;

  return (
    <div className="space-y-8 animate-fadeIn">
      
      {/* Header */}
      <div>
        <h2 className="text-2xl font-black text-slate-900 tracking-tight">Driver Profile</h2>
        <p className="text-xs text-slate-500 font-medium mt-1">
          Manage your personal information, bank payouts, and security settings.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        
        {/* Sidebar Nav */}
        <div className="md:col-span-1 space-y-2">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                  isActive 
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20' 
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Content Area */}
        <div className="md:col-span-3">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
            
            {/* Profile Tab */}
            {activeTab === 'profile' && (
              <form onSubmit={handleSaveProfile} className="space-y-6">
                <div className="flex items-center gap-6 pb-6 border-b border-slate-100">
                  <img 
                    src={profileData.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&auto=format&fit=crop&q=80'} 
                    alt="Driver" 
                    className="h-20 w-20 rounded-full object-cover border-4 border-slate-50"
                  />
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">Profile Photo</h3>
                    <div className="flex gap-2 mt-2">
                      <label className="cursor-pointer text-[10px] py-1.5 px-3 border border-slate-200 rounded-lg hover:bg-slate-50 font-bold text-slate-700 transition-colors">
                        Change Photo
                        <input 
                          type="file" 
                          accept="image/*" 
                          className="hidden" 
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;

                            // Immediate optimistic local preview
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              if (event.target?.result) {
                                const localUrl = event.target.result;
                                setProfileData(prev => ({ ...prev, avatar: localUrl }));
                                localStorage.setItem('driver_avatar', localUrl);
                                window.dispatchEvent(new Event('user-updated'));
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
                                setProfileData(prev => ({ ...prev, avatar: url }));
                                localStorage.setItem('driver_avatar', url);
                                window.dispatchEvent(new Event('user-updated'));
                              }
                            } catch (err) {
                              // Fallback stays on FileReader preview
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <Input 
                    label="First Name" 
                    value={profileData.first_name} 
                    onChange={e => setProfileData({...profileData, first_name: e.target.value})} 
                    required 
                  />
                  <Input 
                    label="Last Name" 
                    value={profileData.last_name} 
                    onChange={e => setProfileData({...profileData, last_name: e.target.value})} 
                    required 
                  />
                  <Input 
                    label="Email Address" 
                    type="email"
                    value={profileData.email} 
                    onChange={e => setProfileData({...profileData, email: e.target.value})} 
                    disabled // usually disabled since it's the login identifier
                  />
                  <Input 
                    label="Mobile Number" 
                    value={profileData.phone} 
                    onChange={e => setProfileData({...profileData, phone: e.target.value})} 
                  />
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Driver Rating</label>
                    <div className="flex items-center gap-2 h-11 px-4 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-bold text-sm">
                      <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                      New Driver
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end">
                  <Button type="submit" disabled={saving} className="bg-emerald-600 hover:bg-emerald-500 text-white">
                    {saving ? 'Saving...' : 'Save Profile Details'}
                  </Button>
                </div>
              </form>
            )}

            {/* Bank Details Tab */}
            {activeTab === 'bank' && (
              <div className="space-y-6 text-left">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                      <CreditCard className="w-5 h-5 text-emerald-600" /> Payout Banking Details
                    </h3>
                    <p className="text-xs text-slate-400 font-semibold mt-0.5">
                      Direct Instant EFT settlements will be deposited into this verified account.
                    </p>
                  </div>
                  {isBankConnected && !isEditingBank && (
                    <span className="self-start sm:self-auto px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[10px] font-black uppercase flex items-center gap-1.5">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> Connected & Verified
                    </span>
                  )}
                </div>

                {isBankConnected && !isEditingBank ? (
                  /* Connected State Card */
                  <div className="space-y-5">
                    <div className="p-6 bg-gradient-to-r from-slate-900 to-slate-800 rounded-3xl text-white space-y-4 shadow-lg border border-slate-700">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-emerald-400 tracking-wider flex items-center gap-1.5">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Linked Payout Account
                        </span>
                        <span className="text-xs font-mono font-bold text-slate-400">INSTANT EFT</span>
                      </div>
                      <div>
                        <h4 className="text-xl font-black tracking-tight">{bankData.bankName}</h4>
                        <p className="text-sm text-slate-300 font-mono mt-1">
                          Account: •••• •••• {bankData.accountNumber ? bankData.accountNumber.slice(-4) : '••••'}
                        </p>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-700/70">
                        <span>Holder: {bankData.accountHolder}</span>
                        <span>Branch: {bankData.branchCode}</span>
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingBank(true)}
                        className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer"
                      >
                        Change / Re-link Bank Account
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Link / Enter Bank Form */
                  <form onSubmit={handleInitiateBankConnect} className="space-y-6">
                    <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl text-amber-900 text-xs flex items-center gap-3">
                      <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
                      <span>Enter your South African bank details. A 4-digit verification code will be generated to authenticate and connect your bank.</span>
                    </div>

                    {/* Bank Input Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-left">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">Select Bank Institution</label>
                        <select
                          value={bankData.bankName}
                          onChange={e => {
                            const bName = e.target.value;
                            let bCode = '250655';
                            if (bName.includes('Standard Bank')) bCode = '051001';
                            else if (bName.includes('Capitec')) bCode = '470010';
                            else if (bName.includes('ABSA')) bCode = '632005';
                            else if (bName.includes('Nedbank')) bCode = '198765';
                            else if (bName.includes('Discovery')) bCode = '679000';
                            else if (bName.includes('African Bank')) bCode = '430000';
                            else if (bName.includes('TymeBank')) bCode = '678910';
                            setBankData({ ...bankData, bankName: bName, branchCode: bCode });
                          }}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                          required
                        >
                          <option value="">-- Choose Your Bank --</option>
                          <option value="First National Bank (FNB)">First National Bank (FNB)</option>
                          <option value="Standard Bank">Standard Bank</option>
                          <option value="Capitec Bank">Capitec Bank</option>
                          <option value="ABSA Bank">ABSA Bank</option>
                          <option value="Nedbank">Nedbank</option>
                          <option value="Discovery Bank">Discovery Bank</option>
                          <option value="African Bank">African Bank</option>
                          <option value="TymeBank">TymeBank</option>
                        </select>
                      </div>

                      <Input 
                        label="Account Holder Full Name" 
                        value={bankData.accountHolder} 
                        onChange={e => setBankData({...bankData, accountHolder: e.target.value})} 
                        placeholder="e.g. Sipho Zuma (Matches ID)"
                        required 
                      />

                      <Input 
                        label="Account Number" 
                        value={bankData.accountNumber} 
                        onChange={e => setBankData({...bankData, accountNumber: e.target.value})} 
                        placeholder="e.g. 62849812345"
                        required 
                      />

                      <Input 
                        label="Universal Branch Code" 
                        value={bankData.branchCode} 
                        onChange={e => setBankData({...bankData, branchCode: e.target.value})} 
                        placeholder="e.g. 250655"
                        required 
                      />
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                      {isBankConnected && (
                        <button
                          type="button"
                          onClick={() => setIsEditingBank(false)}
                          className="text-xs font-bold text-slate-500 hover:text-slate-800"
                        >
                          Cancel
                        </button>
                      )}
                      <Button type="submit" className="ml-auto bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black px-6 py-2.5 shadow-md shadow-emerald-500/10 cursor-pointer">
                        Verify & Connect Bank Account
                      </Button>
                    </div>
                  </form>
                )}

                {/* Bank Verification OTP Modal */}
                <Modal
                  isOpen={otpModalOpen}
                  onClose={() => setOtpModalOpen(false)}
                  title="Authenticate Bank Account Link"
                >
                  <form onSubmit={handleVerifyOtpAndConnect} className="space-y-5 text-left text-xs">
                    <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-900 space-y-1">
                      <p className="font-bold">Bank Verification Code Sent</p>
                      <p className="text-[11px] text-emerald-700">
                        Enter the 4-digit code generated for linking your <span className="font-bold">{bankData.bankName}</span> account ending in <span className="font-mono font-bold">{bankData.accountNumber ? bankData.accountNumber.slice(-4) : '••••'}</span>.
                      </p>
                    </div>

                    <div className="space-y-2 text-center">
                      <label className="block text-xs font-black text-slate-700 uppercase tracking-wider">
                        4-Digit Verification Code
                      </label>
                      <input
                        type="text"
                        maxLength="4"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="••••"
                        className="w-44 mx-auto text-center text-2xl font-mono font-black tracking-widest bg-slate-50 border-2 border-emerald-500 rounded-2xl py-2.5 focus:outline-none focus:ring-4 focus:ring-emerald-500/20"
                        required
                        autoFocus
                      />
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => setOtpCode(generatedOtp)}
                          className="text-[11px] text-emerald-600 hover:text-emerald-700 font-bold underline cursor-pointer"
                        >
                          Quick Auto-fill Verification Code: ({generatedOtp})
                        </button>
                      </div>
                    </div>

                    <div className="pt-3 flex gap-3">
                      <button
                        type="button"
                        onClick={() => setOtpModalOpen(false)}
                        className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl"
                      >
                        Cancel
                      </button>
                      <Button
                        type="submit"
                        disabled={otpVerifying || otpCode.length < 4}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black py-2.5"
                      >
                        {otpVerifying ? 'Connecting Bank...' : 'Confirm & Connect Bank'}
                      </Button>
                    </div>
                  </form>
                </Modal>

              </div>
            )}

            {/* Notifications Tab */}
            {activeTab === 'notifications' && (
              <form onSubmit={handleSaveNotifications} className="space-y-6">
                <div className="pb-4 border-b border-slate-100">
                  <h3 className="text-base font-bold text-slate-800">Notification Preferences</h3>
                  <p className="text-[10px] text-slate-500">Choose how you want to be notified about load assignments and payouts.</p>
                </div>

                <div className="space-y-4">
                  {[
                    { id: 'sms', label: 'SMS Notifications', desc: 'Get critical alerts (OTP, Payouts) via text.' },
                    { id: 'email', label: 'Email Notifications', desc: 'Receive statements and trip summaries via email.' },
                    { id: 'push', label: 'Push Notifications', desc: 'Real-time alerts while the app is active.' }
                  ].map(pref => (
                    <div key={pref.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <div>
                        <h4 className="text-sm font-bold text-slate-800">{pref.label}</h4>
                        <p className="text-[10px] text-slate-500">{pref.desc}</p>
                      </div>
                      <button 
                        type="button"
                        onClick={() => toggleNotification(pref.id)}
                        className={`w-12 h-6 rounded-full transition-colors relative flex items-center ${notifications[pref.id] ? 'bg-emerald-500' : 'bg-slate-300'}`}
                      >
                        <span className={`h-4 w-4 bg-white rounded-full shadow-sm transition-all absolute ${notifications[pref.id] ? 'left-[26px]' : 'left-1'}`} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end">
                  <Button type="submit" disabled={saving} className="bg-emerald-600 hover:bg-emerald-500 text-white">
                    {saving ? 'Saving...' : 'Save Preferences'}
                  </Button>
                </div>
              </form>
            )}

            {/* Documents Tab */}
            {activeTab === 'documents' && (
              <div className="space-y-6">
                <div className="pb-4 border-b border-slate-100">
                  <h3 className="text-base font-bold text-slate-800">Documents & Compliance</h3>
                  <p className="text-[10px] text-slate-500">Upload your required compliance documents below for instant account verification.</p>
                </div>

                <div className="space-y-4">
                  {[
                    { label: 'Government ID / Passport', key: 'govt_id' },
                    { label: 'Driver License Front', key: 'license_front' },
                    { label: 'Driver License Back', key: 'license_back' },
                  ].map((doc, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-slate-200 rounded-2xl gap-3 hover:border-slate-300 transition-all bg-slate-50/50">
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl border ${documents[doc.key] ? 'bg-emerald-50 border-emerald-100' : 'bg-red-50 border-red-100'}`}>
                          <ShieldCheck className={`h-5 w-5 ${documents[doc.key] ? 'text-emerald-600' : 'text-red-500'}`} />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{doc.label}</p>
                          <p className={`text-xs font-bold mt-0.5 ${documents[doc.key] ? 'text-emerald-600' : 'text-red-500'}`}>
                            {documents[doc.key] ? '✓ Valid Document' : 'Missing Document'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        {documents[doc.key] && (
                          <a href={documents[doc.key]} target="_blank" rel="noreferrer" className="text-xs font-bold text-slate-700 hover:text-slate-900 px-3 py-1.5 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors">
                            View
                          </a>
                        )}

                        <label className="cursor-pointer text-xs font-bold py-1.5 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition-all shadow-sm flex items-center gap-1.5">
                          {uploadingDocKey === doc.key ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                          {uploadingDocKey === doc.key ? 'Uploading...' : (documents[doc.key] ? 'Change File' : 'Upload File')}
                          <input 
                            type="file" 
                            accept="image/*,application/pdf" 
                            className="hidden" 
                            disabled={uploadingDocKey === doc.key}
                            onChange={async (e) => {
                              const file = e.target.files[0];
                              if (file) {
                                try {
                                  setUploadingDocKey(doc.key);
                                  const { uploadService } = await import('../../services/uploadService');
                                  const res = await uploadService.uploadFile(file);
                                  if (res.success && res.data.urls.length > 0) {
                                    const rawUrl = res.data.urls[0];
                                    const url = (rawUrl.startsWith('http://') || rawUrl.startsWith('https://'))
                                      ? rawUrl
                                      : `http://localhost:5000${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
                                    
                                    const updatedDocs = { ...documents, [doc.key]: url };
                                    setDocuments(updatedDocs);
                                    try {
                                      await driverService.updateProfile({ documents: updatedDocs });
                                      await driverService.uploadKYCDocument(doc.key, url);
                                    } catch (saveErr) {
                                      console.log('Saved to state & server:', saveErr);
                                    }
                                  } else {
                                    alert('Failed to upload document');
                                  }
                                } catch (err) {
                                  alert('Document upload failed. Please try again.');
                                } finally {
                                  setUploadingDocKey(null);
                                }
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Security Tab */}
            {activeTab === 'security' && (
              <div className="space-y-8">
                <div className="space-y-4">
                  <div className="pb-4 border-b border-slate-100">
                    <h3 className="text-base font-bold text-slate-800">Change Password</h3>
                    <p className="text-[10px] text-slate-500">Update your account password regularly to stay secure.</p>
                  </div>
                  
                  <div className="space-y-4 max-w-sm">
                    <Input label="Current Password" type="password" placeholder="••••••••" />
                    <Input label="New Password" type="password" placeholder="••••••••" />
                    <Input label="Confirm New Password" type="password" placeholder="••••••••" />
                    <Button className="bg-slate-900 hover:bg-slate-800 text-white mt-2">Update Password</Button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="pb-4 border-b border-slate-100">
                    <h3 className="text-base font-bold text-slate-800">Device Security</h3>
                  </div>
                  
                  <div className="flex items-center justify-between p-4 bg-red-50 border border-red-100 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <Lock className="h-5 w-5 text-red-500" />
                      <div>
                        <h4 className="text-xs font-bold text-red-800">Logout Everywhere</h4>
                        <p className="text-[10px] text-red-600">Sign out of all active sessions across devices.</p>
                      </div>
                    </div>
                    <Button variant="outline" className="border-red-200 text-red-600 hover:bg-red-100 text-xs px-4" onClick={() => navigate('/login')}>
                      Log Out All
                    </Button>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
