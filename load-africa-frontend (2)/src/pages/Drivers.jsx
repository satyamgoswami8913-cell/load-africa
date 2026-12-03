import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Truck, ShieldCheck, Mail, MessageSquare, Phone, Wallet, Calendar, Shield, User, Wrench, Building, MapPin, ArrowRight, Upload, CheckCircle2, ChevronDown, AlertCircle, ArrowLeft, X, Check, Lock, FileText, Info
} from 'lucide-react';
import { Card, Input } from '../components/ui';
import AddressSearch, { useAddressSearch } from '../components/ui/AddressSearch';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { authService } from '../services/authService';

export default function Drivers() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [stepError, setStepError] = useState('');

  // Fleet owners list from API
  const [fleetOwners, setFleetOwners] = useState([]);
  const [loadingFleets, setLoadingFleets] = useState(false);

  // South Africa Google Places Address Search hook
  const addressSearch = useAddressSearch();

  useEffect(() => {
    if (window.location.hash === '#onboarding-wizard') {
      setIsWizardOpen(true);
    }
  }, []);

  // Fetch approved fleet owners when wizard opens
  useEffect(() => {
    if (isWizardOpen) {
      setLoadingFleets(true);
      authService.getApprovedFleetOwners()
        .then(res => {
          if (res?.success && Array.isArray(res.data)) {
            setFleetOwners(res.data);
          }
        })
        .catch(err => {
          console.warn('Could not fetch fleet owners list:', err);
        })
        .finally(() => {
          setLoadingFleets(false);
        });
    }
  }, [isWizardOpen]);

  // Step 1: Personal & Account Details
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Male');

  // Step 2: Fleet Association & KYC (Fleet Driver Only)
  const [fleetOwnerId, setFleetOwnerId] = useState('');
  const [selectedFleetName, setSelectedFleetName] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseExpiry, setLicenseExpiry] = useState('');

  // Step 3: Documents
  const [docs, setDocs] = useState({
    profilePhoto: '',
    selfie: '',
    govtId: '',
    licenseFront: '',
    licenseBack: '',
    policeClearance: '',
    medicalCertificate: '',
    proofOfAddress: ''
  });
  const [uploading, setUploading] = useState({});

  // Step 4: Terms & Submit
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // File Upload handler
  const handleFileUpload = async (e, docKey) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setStepError('File size must be less than 10MB');
      return;
    }

    const formData = new FormData();
    formData.append('files', file);

    setUploading(prev => ({ ...prev, [docKey]: true }));
    setStepError('');
    try {
      const res = await authService.uploadFile(formData);
      if (res?.success && res.data?.urls?.[0]) {
        setDocs(prev => ({ ...prev, [docKey]: res.data.urls[0] }));
      } else {
        setStepError('File upload failed. Please try again.');
      }
    } catch (err) {
      console.error(err);
      setStepError(err.response?.data?.message || 'Error uploading file.');
    } finally {
      setUploading(prev => ({ ...prev, [docKey]: false }));
    }
  };

  // Step Validation logic
  const validateStep1 = () => {
    if (!fullName.trim() || fullName.trim().length < 2) {
      setStepError('Please enter your full name (minimum 2 characters).');
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      setStepError('Please enter a valid email address.');
      return false;
    }
    if (!phone.trim() || phone.trim().length < 7) {
      setStepError('Please enter a valid phone number (minimum 7 digits).');
      return false;
    }
    if (!password || password.length < 6) {
      setStepError('Password must be at least 6 characters long.');
      return false;
    }
    if (!addressSearch.value.trim()) {
      setStepError('Please enter and select your residential address in South Africa.');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!fleetOwnerId.trim()) {
      setStepError('Please select your Fleet Owner company or enter a Fleet Owner Code.');
      return false;
    }
    if (!nationalId.trim() || nationalId.trim().length < 5) {
      setStepError('Please enter a valid South African ID or Passport number.');
      return false;
    }
    if (!licenseNumber.trim() || licenseNumber.trim().length < 3) {
      setStepError('Please enter your Driver License Number.');
      return false;
    }
    if (!licenseExpiry) {
      setStepError('Please provide your Driver License Expiry Date.');
      return false;
    }
    const expDate = new Date(licenseExpiry);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (expDate <= today) {
      setStepError('Your driver license expiry date must be in the future.');
      return false;
    }
    return true;
  };

  const validateStep3 = () => {
    if (!docs.govtId) {
      setStepError('Please upload your National ID / Passport document.');
      return false;
    }
    if (!docs.licenseFront) {
      setStepError('Please upload the Front side of your Driver License.');
      return false;
    }
    return true;
  };

  const handleNext = (e) => {
    e.preventDefault();
    setStepError('');

    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    if (step === 3 && !validateStep3()) return;

    setStep(s => s + 1);
  };

  const handleBack = () => {
    setStepError('');
    setStep(s => Math.max(1, s - 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!termsAccepted) {
      setSubmitError('You must accept the terms and conditions to register.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await authService.registerDriver({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        phone: phone.trim(),
        profile: {
          dob: dob || null,
          gender: gender || null,
          emergencyContactName: null,
          emergencyContactPhone: null,
          address: addressSearch.value.trim() || null,
          lat: addressSearch.selected?.lat || null,
          lng: addressSearch.selected?.lng || null,
          province: null,
          city: null
        },
        kyc: {
          nationalId: nationalId.trim() || null,
          licenseNumber: licenseNumber.trim() || null,
          licenseExpiry: licenseExpiry || null
        },
        vehicle: {
          driverType: 'FLEET',
          fleetOwnerId: fleetOwnerId.trim(),
          vehicleType: null,
          registrationNumber: null,
          vin: null,
          capacity: null,
          manufacturer: null,
          model: null,
          year: null
        },
        documents: docs
      });

      if (res.success) {
        setStep(5); // Success Step
      } else {
        setSubmitError(res.message || 'Failed to submit application. Please check details.');
      }
    } catch (err) {
      console.error(err);
      setSubmitError(err.response?.data?.message || err.message || 'Error submitting application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans overflow-x-hidden relative selection:bg-amber-500 selection:text-slate-950">
      <Navbar />

      {/* Hero Header Area */}
      <div className="relative z-10 w-full overflow-hidden bg-[#070b14] text-white border-b border-slate-800 py-14 lg:py-24 mt-16">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <img 
            src="https://images.unsplash.com/photo-1519003722824-194d4455a60c?w=2000&auto=format&fit=crop&q=85" 
            alt="Commercial Logistics Truck" 
            className="w-full h-full object-cover object-[center_40%] opacity-60 filter brightness-105 contrast-115 scale-105" 
          />
          <div className="absolute inset-0 bg-[#070b14]/60"></div>
          <div className="absolute inset-0 bg-gradient-to-r from-[#070b14]/95 via-[#070b14]/75 to-[#070b14]/50"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#070b14] via-transparent to-[#070b14]/80"></div>
          <div className="absolute top-1/3 left-10 w-[30rem] h-[30rem] bg-amber-500/15 rounded-full blur-3xl pointer-events-none"></div>
        </div>

        <main className="relative z-10 max-w-7xl mx-auto px-6 text-left space-y-6">
          <button 
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 backdrop-blur-md border border-slate-700/80 text-slate-300 hover:text-white transition-colors text-xs font-bold uppercase tracking-wider mb-2 shadow-md cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </button>
          
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/80 border border-amber-500/40 text-[#EF9A30] text-xs font-bold uppercase tracking-wider backdrop-blur-md shadow-lg">
              <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping"></span>
              <span>Fleet Drivers · Nationwide Load Board</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white leading-tight uppercase max-w-4xl tracking-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
              DRIVE WITH <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-500">LOADAFRICA FLEET</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-200 font-medium leading-relaxed max-w-3xl drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
              Join as a verified driver under registered Fleet Owners. Access nationwide cargo dispatching, automated route tracking, and secure digital delivery confirmation.
            </p>

            <div className="pt-4 flex flex-wrap gap-4">
              <button
                onClick={() => { setStep(1); setStepError(''); setIsWizardOpen(true); }}
                className="px-8 py-3.5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider transition-all shadow-xl shadow-amber-500/25 active:scale-[0.99] cursor-pointer"
              >
                REGISTER AS FLEET DRIVER
              </button>
              <button
                onClick={() => navigate('/login')}
                className="px-8 py-3.5 bg-slate-900/85 hover:bg-slate-800/90 text-white font-black rounded-xl text-xs tracking-wider uppercase border border-slate-700/80 backdrop-blur-md transition-all shadow-md hover:border-slate-500 cursor-pointer"
              >
                DRIVER LOGIN
              </button>
            </div>
          </div>
        </main>
      </div>

      {/* Value Pillars */}
      <main className="max-w-7xl mx-auto px-6 py-16 text-left">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <Card className="bg-white border border-slate-200/80 p-8 text-left space-y-4 shadow-xs rounded-2xl">
            <div className="h-10 w-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0"><Building className="h-5 w-5" /></div>
            <div className="space-y-1"><h4 className="font-extrabold text-sm text-slate-950">Fleet Owner Management</h4><p className="text-xs text-slate-500 leading-relaxed font-normal">Your fleet owner manages your assigned vehicle, fuel, and compliance so you can focus on driving.</p></div>
          </Card>
          <Card className="bg-white border border-slate-200/80 p-8 text-left space-y-4 shadow-xs rounded-2xl">
            <div className="h-10 w-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0"><Calendar className="h-5 w-5" /></div>
            <div className="space-y-1"><h4 className="font-extrabold text-sm text-slate-950">Direct Dispatching</h4><p className="text-xs text-slate-500 leading-relaxed font-normal">Receive clear pickup and dropoff routes with live GPS turn-by-turn navigation.</p></div>
          </Card>
          <Card className="bg-white border border-slate-200/80 p-8 text-left space-y-4 shadow-xs rounded-2xl">
            <div className="h-10 w-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0"><Shield className="h-5 w-5" /></div>
            <div className="space-y-1"><h4 className="font-extrabold text-sm text-slate-950">Verified Transporters</h4><p className="text-xs text-slate-500 leading-relaxed font-normal">Professional ID verification, secure electronic PODs, and performance tracking.</p></div>
          </Card>
        </div>
      </main>

      {/* Onboarding Wizard Modal */}
      {isWizardOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 sm:p-6 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl my-auto animate-in fade-in zoom-in-95 duration-200 pt-8 pb-6 px-6 sm:px-8 max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setIsWizardOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors z-10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <section id="onboarding-wizard" className="w-full text-center space-y-6">
              
              {/* Wizard Header */}
              <div className="text-left">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full mb-1">
                  <Building className="w-3.5 h-3.5" />
                  <span>Fleet Driver Application</span>
                </div>
                <h2 className="text-xl font-black text-slate-900 tracking-tight">Register as a Fleet Driver</h2>
              </div>

              {/* Wizard Progress Tracker */}
              <div className="flex items-center justify-between gap-1 sm:gap-2 text-[10px] sm:text-xs font-bold text-slate-400 overflow-x-auto pb-2 border-b border-slate-100">
                {[
                  { num: 1, label: 'Personal Details' },
                  { num: 2, label: 'Fleet & KYC' },
                  { num: 3, label: 'Documents' },
                  { num: 4, label: 'Review & Submit' }
                ].map((s, idx) => (
                  <React.Fragment key={s.num}>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`h-6 w-6 sm:h-7 sm:w-7 rounded-full flex items-center justify-center font-black text-xs transition-colors ${step >= s.num ? 'bg-amber-500 text-slate-950 shadow-sm' : 'bg-slate-100 text-slate-500'}`}>
                        {step > s.num ? <Check className="w-3.5 h-3.5" /> : s.num}
                      </span>
                      <span className={step >= s.num ? 'text-slate-900 font-bold hidden sm:inline' : 'text-slate-400 hidden sm:inline'}>
                        {s.label}
                      </span>
                    </div>
                    {idx < 3 && <div className={`flex-1 h-0.5 min-w-4 sm:min-w-8 transition-colors ${step > s.num ? 'bg-amber-500' : 'bg-slate-200'}`} />}
                  </React.Fragment>
                ))}
              </div>

              {/* Step Error Banner */}
              {stepError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2 text-left animate-shake">
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
                  <span className="font-semibold">{stepError}</span>
                </div>
              )}

              <div className="text-left w-full">
                
                {/* STEP 1: Personal & Account Details */}
                {step === 1 && (
                  <form onSubmit={handleNext} className="space-y-4">
                    <div>
                      <h3 className="font-black text-base text-slate-900">Step 1: Account & Personal Information</h3>
                      <p className="text-xs text-slate-500 font-medium">Enter your personal contact and login credentials.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input 
                        label="Full Name" 
                        value={fullName} 
                        onChange={e => { setFullName(e.target.value); setStepError(''); }} 
                        placeholder="John Doe" 
                        required 
                      />
                      <Input 
                        label="Email Address" 
                        type="email" 
                        value={email} 
                        onChange={e => { setEmail(e.target.value); setStepError(''); }} 
                        placeholder="john@example.com" 
                        required 
                      />
                      <Input 
                        label="Phone Number" 
                        type="tel"
                        value={phone} 
                        onChange={e => { setPhone(e.target.value); setStepError(''); }} 
                        placeholder="+27 82 123 4567" 
                        required 
                      />
                      <Input 
                        label="Password" 
                        type="password" 
                        value={password} 
                        onChange={e => { setPassword(e.target.value); setStepError(''); }} 
                        placeholder="Min 6 characters" 
                        required 
                      />
                    </div>

                    {/* South Africa Google Places Address Search */}
                    <div className="space-y-1">
                      <AddressSearch
                        id="driver_residential_address"
                        label="Residential Address (South Africa)"
                        placeholder="Search your street address, suburb, or town in South Africa..."
                        hook={addressSearch}
                        required
                        color="text-amber-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      <Input 
                        label="Date of Birth" 
                        type="date" 
                        value={dob} 
                        onChange={e => setDob(e.target.value)} 
                      />
                      <div className="space-y-1.5 text-left">
                        <label className="block text-xs font-bold text-slate-900">Gender</label>
                        <select 
                          value={gender} 
                          onChange={e => setGender(e.target.value)} 
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                    </div>

                    <button 
                      type="submit" 
                      className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs tracking-wider uppercase mt-4 transition-all shadow-md shadow-amber-500/10 cursor-pointer"
                    >
                      Next: Fleet Owner & KYC
                    </button>
                  </form>
                )}

                {/* STEP 2: Fleet Owner & KYC */}
                {step === 2 && (
                  <form onSubmit={handleNext} className="space-y-5">
                    <div>
                      <h3 className="font-black text-base text-slate-900">Step 2: Fleet Company Association & License (KYC)</h3>
                      <p className="text-xs text-slate-500 font-medium">Select your fleet owner company and provide verified driver licensing information.</p>
                    </div>

                    {/* Fleet Owner Selection Box */}
                    <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-bold text-amber-950 uppercase tracking-wider">
                          Select Fleet Owner Company <span className="text-red-500">*</span>
                        </label>
                        {loadingFleets && <span className="text-[10px] text-amber-700 font-semibold animate-pulse">Loading approved fleets...</span>}
                      </div>

                      {fleetOwners.length > 0 ? (
                        <select 
                          value={fleetOwnerId} 
                          onChange={e => {
                            const fId = e.target.value;
                            setFleetOwnerId(fId);
                            const match = fleetOwners.find(f => f.id === fId);
                            setSelectedFleetName(match?.name || '');
                            setStepError('');
                          }}
                          className="w-full rounded-xl border border-amber-300 bg-white px-3 py-3 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                          required
                        >
                          <option value="">-- Choose your registered Fleet Company --</option>
                          {fleetOwners.map(f => (
                            <option key={f.id} value={f.id}>{f.name}</option>
                          ))}
                        </select>
                      ) : (
                        <Input 
                          label="Fleet Owner Code / ID" 
                          value={fleetOwnerId} 
                          onChange={e => { setFleetOwnerId(e.target.value); setStepError(''); }} 
                          placeholder="Enter your Fleet Owner company code" 
                          required 
                        />
                      )}

                      <div className="p-3 bg-white/80 border border-amber-200/80 rounded-lg text-xs text-amber-900 font-medium flex items-start gap-2">
                        <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>You will be linked to this Fleet Owner. Once approved, the fleet owner will assign a vehicle to you from their dashboard.</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input 
                        label="South African ID or Passport Number" 
                        value={nationalId} 
                        onChange={e => { setNationalId(e.target.value); setStepError(''); }} 
                        placeholder="e.g. 9001015800082" 
                        required 
                      />
                      <Input 
                        label="Driver's License Number" 
                        value={licenseNumber} 
                        onChange={e => { setLicenseNumber(e.target.value); setStepError(''); }} 
                        placeholder="e.g. 1234567890" 
                        required 
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input 
                        label="License Expiry Date" 
                        type="date" 
                        value={licenseExpiry} 
                        onChange={e => { setLicenseExpiry(e.target.value); setStepError(''); }} 
                        required 
                      />
                    </div>

                    <div className="flex gap-4 pt-2">
                      <button 
                        type="button" 
                        onClick={handleBack} 
                        className="flex-1 py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs uppercase cursor-pointer"
                      >
                        Back
                      </button>
                      <button 
                        type="submit" 
                        className="flex-1 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs uppercase transition-all shadow-md shadow-amber-500/10 cursor-pointer"
                      >
                        Next: Upload Documents
                      </button>
                    </div>
                  </form>
                )}

                {/* STEP 3: Documents Upload */}
                {step === 3 && (
                  <form onSubmit={handleNext} className="space-y-4">
                    <div>
                      <h3 className="font-black text-base text-slate-900">Step 3: Upload Verification Documents</h3>
                      <p className="text-xs text-slate-500 font-medium">Please upload clear photos or PDF scans. Mandatory documents are marked with (*).</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {[
                        { key: 'govtId', label: 'National ID / Passport Document', req: true },
                        { key: 'licenseFront', label: "Driver's License (Front)", req: true },
                        { key: 'licenseBack', label: "Driver's License (Back)", req: false },
                        { key: 'profilePhoto', label: 'Profile Photo / Live Selfie', req: false },
                        { key: 'proofOfAddress', label: 'Proof of Address', req: false },
                        { key: 'policeClearance', label: 'Police Clearance Certificate', req: false }
                      ].map(doc => (
                        <div key={doc.key} className="p-3 border border-slate-200 rounded-xl bg-slate-50/50 flex flex-col justify-between">
                          <div className="mb-2 flex items-center justify-between">
                            <h5 className="font-bold text-xs text-slate-900">
                              {doc.label} {doc.req && <span className="text-red-500">*</span>}
                            </h5>
                            {docs[doc.key] && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                          </div>
                          
                          <input 
                            type="file" 
                            id={`file_${doc.key}`} 
                            className="hidden" 
                            accept="image/*,application/pdf" 
                            onChange={e => handleFileUpload(e, doc.key)} 
                          />
                          
                          <button 
                            type="button" 
                            onClick={() => document.getElementById(`file_${doc.key}`).click()} 
                            disabled={uploading[doc.key]}
                            className={`w-full py-2 text-xs font-bold rounded-lg transition-colors border cursor-pointer ${
                              docs[doc.key] 
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-700' 
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {uploading[doc.key] ? 'Uploading...' : docs[doc.key] ? 'Uploaded ✔ (Click to change)' : 'Choose File'}
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-4 pt-4">
                      <button 
                        type="button" 
                        onClick={handleBack} 
                        className="flex-1 py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs uppercase cursor-pointer"
                      >
                        Back
                      </button>
                      <button 
                        type="submit" 
                        className="flex-1 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs uppercase transition-all shadow-md shadow-amber-500/10 cursor-pointer"
                      >
                        Next: Review & Submit
                      </button>
                    </div>
                  </form>
                )}

                {/* STEP 4: Review & Submit */}
                {step === 4 && (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <h3 className="font-black text-base text-slate-900">Step 4: Review & Final Confirmation</h3>
                      <p className="text-xs text-slate-500 font-medium">Verify your application details before final submission to your fleet manager.</p>
                    </div>

                    <div className="space-y-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                      <div>
                        <h4 className="font-black text-slate-400 uppercase tracking-wider mb-1 text-[10px]">Personal Information</h4>
                        <p className="font-semibold text-slate-900">{fullName} · {email} · {phone}</p>
                        <p className="text-slate-600 mt-0.5">{addressSearch.value}</p>
                      </div>

                      <div className="border-t border-slate-200 pt-3">
                        <h4 className="font-black text-slate-400 uppercase tracking-wider mb-1 text-[10px]">Fleet Owner Company</h4>
                        <p className="font-semibold text-amber-700 flex items-center gap-1.5">
                          <Building className="w-3.5 h-3.5" />
                          <span>{selectedFleetName || fleetOwnerId}</span>
                        </p>
                        <p className="text-slate-500 text-[11px] mt-0.5">Vehicle will be assigned from the Fleet Owner's active fleet.</p>
                      </div>

                      <div className="border-t border-slate-200 pt-3">
                        <h4 className="font-black text-slate-400 uppercase tracking-wider mb-1 text-[10px]">Licensing & KYC</h4>
                        <p className="font-semibold text-slate-900">National ID: {nationalId}</p>
                        <p className="text-slate-600 mt-0.5">License Number: {licenseNumber} (Expiry: {licenseExpiry})</p>
                      </div>

                      <div className="border-t border-slate-200 pt-3">
                        <h4 className="font-black text-slate-400 uppercase tracking-wider mb-1 text-[10px]">Uploaded Documents</h4>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {Object.entries(docs).filter(([_, url]) => Boolean(url)).map(([k]) => (
                            <span key={k} className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold text-[10px] rounded-md">
                              ✔ {k}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Terms & Conditions Checkbox */}
                    <label className="flex items-start gap-2.5 p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-xs text-slate-800 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={termsAccepted} 
                        onChange={e => { setTermsAccepted(e.target.checked); setSubmitError(''); }} 
                        className="mt-0.5 h-4 w-4 rounded text-amber-500 focus:ring-amber-400 border-slate-300" 
                        required 
                      />
                      <span className="font-medium">
                        I declare that all information provided is true and accurate, and I agree to LoadAfrica's Driver Terms of Service and Compliance Policy.
                      </span>
                    </label>

                    {submitError && (
                      <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
                        <span className="font-semibold">{submitError}</span>
                      </div>
                    )}

                    <div className="flex gap-4 pt-2">
                      <button 
                        type="button" 
                        onClick={handleBack} 
                        disabled={submitting} 
                        className="flex-1 py-3.5 border border-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                      >
                        Back
                      </button>
                      <button 
                        type="submit" 
                        disabled={submitting} 
                        className="flex-[2] py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider transition-all shadow-md shadow-amber-500/10 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {submitting ? 'Submitting Application...' : 'Submit Application'}
                      </button>
                    </div>
                  </form>
                )}

                {/* STEP 5: Success Confirmation */}
                {step === 5 && (
                  <div className="space-y-6 text-center py-6 animate-scaleIn">
                    <div className="mx-auto h-16 w-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
                      <ShieldCheck className="h-9 w-9 text-emerald-600" />
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-black text-xl text-slate-900 uppercase tracking-tight">Application Submitted</h3>
                      <p className="text-xs text-slate-600 leading-relaxed font-medium max-w-md mx-auto">
                        Your driver profile and verification documents have been securely received. Your fleet manager ({selectedFleetName || fleetOwnerId}) and compliance team will review your application.
                      </p>
                    </div>

                    <button 
                      onClick={() => { setIsWizardOpen(false); navigate('/login'); }}
                      className="w-full sm:w-auto px-8 py-3.5 bg-slate-950 hover:bg-slate-800 text-white font-black rounded-xl text-xs tracking-wider uppercase transition-colors mx-auto block cursor-pointer"
                    >
                      Go to Driver Login
                    </button>
                  </div>
                )}

              </div>
            </section>
          </div>
        </div>
      )}

      <Footer light />
    </div>
  );
}
