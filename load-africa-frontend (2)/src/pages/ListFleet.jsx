import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Truck, Info, CheckCircle2, Upload, FileText, ArrowRight, ArrowLeft, ChevronDown, Building, UserCircle } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AddressSearch, { useAddressSearch } from '../components/ui/AddressSearch';
import { authService } from '../services/authService';

export default function ListFleet() {
  const navigate = useNavigate();
  // Steps: 1 (Account), 2 (Business Details), 3 (Docs), 4 (Complete)
  const [step, setStep] = useState(1); 
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Form State with Auto-Restore from sessionStorage if present
  const [companyName, setCompanyName] = useState(() => sessionStorage.getItem('fleet_draft_company') || '');
  const [contactName, setContactName] = useState(() => sessionStorage.getItem('fleet_draft_contact') || '');
  const [email, setEmail] = useState(() => sessionStorage.getItem('fleet_draft_email') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState(() => sessionStorage.getItem('fleet_draft_phone') || '');

  // Step 2: Fleet / Business Details
  const [vatNumber, setVatNumber] = useState(() => sessionStorage.getItem('fleet_draft_vat') || '');
  const [numVehicles, setNumVehicles] = useState(() => sessionStorage.getItem('fleet_draft_num_veh') || '');
  const [fleetTier, setFleetTier] = useState(() => sessionStorage.getItem('fleet_draft_tier') || 'Starter (≤25 vehicles)');
  const [operatingAreas, setOperatingAreas] = useState(() => sessionStorage.getItem('fleet_draft_areas') || '');
  const [servicesOffered, setServicesOffered] = useState(() => sessionStorage.getItem('fleet_draft_services') || '');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const addressHook = useAddressSearch(sessionStorage.getItem('fleet_draft_address') || '');
  
  // Step 3 uploads State
  const [companyRegDoc, setCompanyRegDoc] = useState(null);
  const [vatDoc, setVatDoc] = useState(null);
  
  // Save form draft to sessionStorage
  useEffect(() => {
    sessionStorage.setItem('fleet_draft_company', companyName);
    sessionStorage.setItem('fleet_draft_contact', contactName);
    sessionStorage.setItem('fleet_draft_email', email);
    sessionStorage.setItem('fleet_draft_phone', phone);
    sessionStorage.setItem('fleet_draft_vat', vatNumber);
    sessionStorage.setItem('fleet_draft_num_veh', numVehicles);
    sessionStorage.setItem('fleet_draft_tier', fleetTier);
    sessionStorage.setItem('fleet_draft_areas', operatingAreas);
    sessionStorage.setItem('fleet_draft_services', servicesOffered);
    if (addressHook.selected?.label || addressHook.value) {
      sessionStorage.setItem('fleet_draft_address', addressHook.selected?.label || addressHook.value);
    }
  }, [companyName, contactName, email, phone, vatNumber, numVehicles, fleetTier, operatingAreas, servicesOffered, addressHook.value, addressHook.selected]);

  const handleStep1Submit = (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (!companyName || !contactName || !email || !password || !phone) {
      setError('Please fill in all required account fields.');
      return;
    }
    setError('');
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStep2Submit = async (e) => {
    e.preventDefault();
    const addr = addressHook.selected?.label || addressHook.value;
    if (!addr) {
      setError('Please provide business address.');
      return;
    }
    if (!numVehicles) {
      setError('Please specify the number of vehicles in your fleet.');
      return;
    }
    setError('');
    
    try {
      setLoading(true);
      const regRes = await authService.register({
        email: email.trim().toLowerCase(),
        password,
        role: 'FLEET_OWNER',
        firstName: contactName.trim().split(' ')[0] || 'Fleet',
        lastName: contactName.trim().split(' ').slice(1).join(' ') || 'Owner',
        phone: phone.trim(),
        companyName: companyName.trim(),
        vatNumber: vatNumber ? vatNumber.trim() : null,
        numVehicles: parseInt(numVehicles, 10) || 1,
        fleetTier,
        operatingAreas: operatingAreas ? operatingAreas.trim() : null,
        servicesOffered: servicesOffered ? servicesOffered.trim() : null,
        address: addr.trim(),
        location_lat: addressHook.selected?.lat ? parseFloat(addressHook.selected.lat) : null,
        location_lng: addressHook.selected?.lng ? parseFloat(addressHook.selected.lng) : null
      });

      if (!regRes.success) {
        throw new Error(regRes.message || 'Registration failed.');
      }
      
      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };
  
  const handleStep3Submit = async (e) => {
    e.preventDefault();
    if (!companyRegDoc) {
      setError('Company Registration Document is required');
      return;
    }
    setError('');

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append('files', companyRegDoc);
      if (vatDoc) formData.append('files', vatDoc);

      const uploadRes = await authService.uploadFile(formData);
      const urls = uploadRes.data?.urls || [uploadRes.data?.url];

      const documents = {
        cipc: urls[0] || 'uploaded',
        vat: vatDoc ? (urls[1] || urls[0]) : null
      };

      try {
        await authService.submitCompliance(documents);
      } catch (cErr) {
        console.warn('Compliance submission info:', cErr);
      }

      // Clear draft on successful completion
      [
        'fleet_draft_company', 'fleet_draft_contact', 'fleet_draft_email', 
        'fleet_draft_phone', 'fleet_draft_vat', 'fleet_draft_num_veh', 
        'fleet_draft_tier', 'fleet_draft_areas', 'fleet_draft_services', 'fleet_draft_address'
      ].forEach(k => sessionStorage.removeItem(k));

      setStep(4);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to upload documents.');
    } finally {
      setLoading(false);
    }
  };

  const STEPS = [
    { n: 1, label: 'Account' },
    { n: 2, label: 'Fleet Details' },
    { n: 3, label: 'Documents' },
    { n: 4, label: 'Submit' }
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <Navbar />

      <main className="max-w-[700px] mx-auto px-4 pt-24 pb-20">
        
        {/* Title area */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black uppercase tracking-tight text-slate-900">
            Create Fleet Account
          </h1>
          <p className="mt-2 text-sm text-slate-500 font-bold">
            Register your fleet to receive transportation assignments.
          </p>
        </div>

        {/* Stepper progress indicator */}
        <div className="flex items-center justify-center gap-2 mb-8 overflow-x-auto py-2">
          {STEPS.map(({ n, label }, i) => (
            <React.Fragment key={n}>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className={`h-7 w-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                  step >= n ? 'bg-[#f99c00] text-slate-950 shadow-md' : 'bg-slate-200 text-slate-500'
                }`}>
                  {step > n ? <CheckCircle2 className="w-4 h-4" /> : n}
                </span>
                <span className={`text-xs font-bold whitespace-nowrap ${step >= n ? 'text-slate-900' : 'text-slate-400'}`}>
                  {label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`h-px w-8 sm:w-12 shrink-0 rounded ${step > n ? 'bg-[#f99c00]' : 'bg-slate-200'}`} />
              )}
            </React.Fragment>
          ))}
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl font-bold flex items-center gap-2">
            <Info className="h-5 w-5 shrink-0" />
            {error}
          </div>
        )}

        {/* STEP 1: Account Information */}
        {step === 1 && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 sm:p-8 space-y-6 text-left">
            <div>
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-1">
                <UserCircle className="h-5 w-5 text-[#f99c00]" /> Account Information
              </h3>
              <p className="text-sm text-slate-500 font-medium">
                Set up your login and primary contact details.
              </p>
            </div>

            <form onSubmit={handleStep1Submit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">Company / Fleet Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Acme Transport"
                    value={companyName}
                    onChange={e => setCompanyName(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">Contact Person Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Jane Doe"
                    value={contactName}
                    onChange={e => setContactName(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="you@company.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+27 ..."
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">Password *</label>
                  <input
                    type="password"
                    required
                    placeholder="Create a password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">Confirm Password *</label>
                  <input
                    type="password"
                    required
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-[#f99c00] hover:bg-[#e08b00] text-slate-955 font-black rounded-xl text-sm uppercase tracking-wider transition-colors mt-8 shadow-sm flex items-center justify-center gap-2"
              >
                CONTINUE <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* STEP 2: Fleet / Business Details */}
        {step === 2 && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 sm:p-8 space-y-6 text-left">
            <div>
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-1">
                <Building className="h-5 w-5 text-[#f99c00]" /> Fleet Details
              </h3>
              <p className="text-sm text-slate-500 font-medium">
                Provide details about your operations and capabilities.
              </p>
            </div>

            <form onSubmit={handleStep2Submit} className="space-y-5">
                <AddressSearch 
                  id="business_address"
                  label="Business Address"
                  placeholder="Search for your address..."
                  hook={addressHook}
                  required
                />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">Business Registration / VAT</label>
                  <input
                    type="text"
                    placeholder="VAT or Reg Number"
                    value={vatNumber}
                    onChange={e => setVatNumber(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">Number of Vehicles *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 5"
                    value={numVehicles}
                    onChange={e => setNumVehicles(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="relative text-left" ref={dropdownRef}>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">Fleet Tier *</label>
                  <button
                    type="button"
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="w-full flex items-center justify-between border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all"
                  >
                    <span>{fleetTier}</span>
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  </button>

                  {dropdownOpen && (
                    <div className="absolute left-0 right-0 z-50 mt-1 bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden">
                      {['Starter (≤25 vehicles)', 'Growth (26-100 vehicles)', 'Enterprise (>100 vehicles)'].map(tier => (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => {
                            setFleetTier(tier);
                            setDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2 text-sm font-bold transition-colors ${
                            fleetTier === tier 
                              ? 'bg-[#f99c00] text-slate-955' 
                              : 'text-slate-700 hover:bg-[#f99c00] hover:text-slate-955'
                          }`}
                        >
                          {tier}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">Operating Areas</label>
                  <input
                    type="text"
                    placeholder="e.g. Gauteng, KZN"
                    value={operatingAreas}
                    onChange={e => setOperatingAreas(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">Services Offered</label>
                <input
                  type="text"
                  placeholder="e.g. Flatbed, Refrigerated, Tipper"
                  value={servicesOffered}
                  onChange={e => setServicesOffered(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex-1 py-3.5 border-2 border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" /> BACK
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-3.5 bg-[#f99c00] hover:bg-[#e08b00] text-slate-955 font-black rounded-xl text-sm tracking-wider transition-colors uppercase flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? 'SAVING...' : 'CONTINUE'} <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        )}

        {/* STEP 3: File upload interface */}
        {step === 3 && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 sm:p-8 space-y-6 text-left">
            <div>
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-1">
                <Upload className="h-5 w-5 text-[#f99c00]" /> Documents & Compliance
              </h3>
              <p className="text-sm text-slate-500 font-medium">
                Upload your business verification documents.
              </p>
            </div>

            <form onSubmit={handleStep3Submit} className="space-y-6">
              
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-sm font-black text-slate-900">Business Registration Document *</p>
                  <p className="text-xs text-slate-500 mt-0.5">Required for all fleets</p>
                  {companyRegDoc && <p className="text-xs font-bold text-emerald-600 mt-2">✓ Status: Uploaded ({companyRegDoc.name})</p>}
                  {!companyRegDoc && <p className="text-xs font-bold text-amber-600 mt-2">Status: Not Uploaded</p>}
                </div>
                <div className="shrink-0">
                  <input id="companyRegInput" type="file" required accept=".pdf,.jpg,.png" className="hidden"
                    onChange={e => setCompanyRegDoc(e.target.files[0])} />
                  <button type="button" onClick={() => document.getElementById('companyRegInput').click()}
                    className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-bold bg-white shadow-sm hover:bg-slate-50 text-slate-700">
                    {companyRegDoc ? 'Change File' : 'Upload'}
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-sm font-black text-slate-900">VAT Document</p>
                  <p className="text-xs text-slate-500 mt-0.5">If applicable</p>
                  {vatDoc && <p className="text-xs font-bold text-emerald-600 mt-2">✓ Status: Uploaded ({vatDoc.name})</p>}
                  {!vatDoc && <p className="text-xs font-bold text-slate-400 mt-2">Status: Not Uploaded</p>}
                </div>
                <div className="shrink-0">
                  <input id="vatInput" type="file" accept=".pdf,.jpg,.png" className="hidden"
                    onChange={e => setVatDoc(e.target.files[0])} />
                  <button type="button" onClick={() => document.getElementById('vatInput').click()}
                    className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-bold bg-white shadow-sm hover:bg-slate-50 text-slate-700">
                    {vatDoc ? 'Change File' : 'Upload'}
                  </button>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-[#f99c00] hover:bg-[#e08b00] text-slate-955 font-black rounded-xl text-sm tracking-widest transition-colors uppercase disabled:opacity-50"
                >
                  {loading ? 'SUBMITTING...' : 'SUBMIT FOR APPROVAL'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* STEP 4: Complete Success Screen */}
        {step === 4 && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-8 text-center space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 border-4 border-amber-100">
              <CheckCircle2 className="h-8 w-8 text-amber-500" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Fleet Registration Submitted</h2>
              <p className="text-sm text-slate-500 font-bold leading-relaxed max-w-sm mx-auto">
                Your fleet account has been submitted for Admin review.
              </p>
              <div className="inline-block mt-4 px-4 py-1.5 bg-amber-100 text-amber-800 text-xs font-black uppercase tracking-wider rounded-md">
                Status: Pending Approval
              </div>
            </div>
            <div className="pt-4">
              <p className="text-xs text-slate-400 max-w-sm mx-auto mb-6">
                You can log in to your dashboard to view your profile, but you will not receive assignments or be able to add vehicles until approved.
              </p>
              <button
                onClick={() => navigate('/login')}
                className="px-8 py-3 bg-[#0f172a] hover:bg-slate-800 text-white font-black rounded-xl text-xs uppercase tracking-wider transition-colors shadow-sm"
              >
                Go to Login
              </button>
            </div>
          </div>
        )}

      </main>

      <Footer light />
    </div>
  );
}
