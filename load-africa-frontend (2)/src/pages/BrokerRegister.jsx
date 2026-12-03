import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Building2, UserCircle, MapPin, FileText, CheckCircle2, 
  ArrowRight, ArrowLeft, ChevronDown, Info, Upload, ShieldCheck, 
  BarChart3, Layers, Award
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AddressSearch, { useAddressSearch } from '../components/ui/AddressSearch';
import { authService } from '../services/authService';

const PROVINCES = [
  'National (All Provinces)',
  'Gauteng',
  'Western Cape',
  'KwaZulu-Natal',
  'Eastern Cape',
  'Free State',
  'Limpopo',
  'Mpumalanga',
  'North West',
  'Northern Cape',
  'Cross-Border (SADC Region)'
];

const FREIGHT_TYPES = [
  'General Dry Cargo',
  'FMCG & Retail Distribution',
  'Mining & Bulk Commodities',
  'Agricultural & Grain Freight',
  'Refrigerated & Temperature Controlled',
  'Hazardous Goods (Hazchem)',
  'Heavy Haulage & Abnormal Loads',
  'Container Logistics (Port to Inland)'
];

const MONTHLY_VOLUMES = [
  'Starter (1 - 20 Shipments/mo)',
  'Established (21 - 80 Shipments/mo)',
  'High Volume (80+ Shipments/mo)'
];

export default function BrokerRegister() {
  const navigate = useNavigate();
  // Steps: 1 (Account), 2 (Brokerage Details), 3 (Compliance), 4 (Submitted)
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

  // Form State with Auto-Restore from sessionStorage
  const [companyName, setCompanyName] = useState(() => sessionStorage.getItem('broker_draft_company') || '');
  const [contactName, setContactName] = useState(() => sessionStorage.getItem('broker_draft_contact') || '');
  const [email, setEmail] = useState(() => sessionStorage.getItem('broker_draft_email') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState(() => sessionStorage.getItem('broker_draft_phone') || '');

  // Step 2: Brokerage Operations
  const [regNumber, setRegNumber] = useState(() => sessionStorage.getItem('broker_draft_reg') || '');
  const [selectedProvince, setSelectedProvince] = useState(() => sessionStorage.getItem('broker_draft_province') || 'National (All Provinces)');
  const [monthlyVolume, setMonthlyVolume] = useState(() => sessionStorage.getItem('broker_draft_volume') || 'Starter (1 - 20 Shipments/mo)');
  const [selectedFreightTypes, setSelectedFreightTypes] = useState(() => {
    const saved = sessionStorage.getItem('broker_draft_freight_types');
    return saved ? JSON.parse(saved) : ['General Dry Cargo'];
  });
  const [yearsExperience, setYearsExperience] = useState(() => sessionStorage.getItem('broker_draft_exp') || '3+ years');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const addressHook = useAddressSearch(sessionStorage.getItem('broker_draft_address') || '');

  // Step 3 uploads State
  const [companyRegDoc, setCompanyRegDoc] = useState(null);
  const [gitInsuranceDoc, setGitInsuranceDoc] = useState(null);

  // Save form draft to sessionStorage
  useEffect(() => {
    sessionStorage.setItem('broker_draft_company', companyName);
    sessionStorage.setItem('broker_draft_contact', contactName);
    sessionStorage.setItem('broker_draft_email', email);
    sessionStorage.setItem('broker_draft_phone', phone);
    sessionStorage.setItem('broker_draft_reg', regNumber);
    sessionStorage.setItem('broker_draft_province', selectedProvince);
    sessionStorage.setItem('broker_draft_volume', monthlyVolume);
    sessionStorage.setItem('broker_draft_freight_types', JSON.stringify(selectedFreightTypes));
    sessionStorage.setItem('broker_draft_exp', yearsExperience);
    if (addressHook.selected?.label || addressHook.value) {
      sessionStorage.setItem('broker_draft_address', addressHook.selected?.label || addressHook.value);
    }
  }, [companyName, contactName, email, phone, regNumber, selectedProvince, monthlyVolume, selectedFreightTypes, yearsExperience, addressHook.value, addressHook.selected]);

  const toggleFreightType = (type) => {
    if (selectedFreightTypes.includes(type)) {
      if (selectedFreightTypes.length > 1) {
        setSelectedFreightTypes(selectedFreightTypes.filter(t => t !== type));
      }
    } else {
      setSelectedFreightTypes([...selectedFreightTypes, type]);
    }
  };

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
    if (!companyName.trim() || !contactName.trim() || !email.trim() || !password || !phone.trim()) {
      setError('Please fill in all required account fields.');
      return;
    }
    setError('');
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStep2Submit = (e) => {
    e.preventDefault();
    const addr = addressHook.selected?.label || addressHook.value;
    if (!addr) {
      setError('Please provide your brokerage business address.');
      return;
    }
    setError('');
    setStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStep3Submit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      setLoading(true);

      const addr = addressHook.selected?.label || addressHook.value;
      let cipcUrl = null;
      let gitUrl = null;

      // Upload CIPC document if selected
      if (companyRegDoc) {
        try {
          const cipcForm = new FormData();
          cipcForm.append('file', companyRegDoc);
          const cipcRes = await authService.uploadFile(cipcForm);
          cipcUrl = cipcRes.data?.url || cipcRes.url || (cipcRes.data?.urls ? cipcRes.data.urls[0] : null);
        } catch (cErr) {
          console.warn('CIPC upload warning:', cErr);
        }
      }

      // Upload GIT Insurance document if selected
      if (gitInsuranceDoc) {
        try {
          const gitForm = new FormData();
          gitForm.append('file', gitInsuranceDoc);
          const gitRes = await authService.uploadFile(gitForm);
          gitUrl = gitRes.data?.url || gitRes.url || (gitRes.data?.urls ? gitRes.data.urls[0] : null);
        } catch (gErr) {
          console.warn('GIT upload warning:', gErr);
        }
      }

      const companyDocs = (cipcUrl || gitUrl) ? {
        cipc: cipcUrl || null,
        git: gitUrl || null
      } : null;

      const regRes = await authService.register({
        email: email.trim().toLowerCase(),
        password,
        role: 'BROKER',
        firstName: contactName.trim().split(' ')[0] || 'Freight',
        lastName: contactName.trim().split(' ').slice(1).join(' ') || 'Broker',
        phone: phone.trim(),
        companyName: companyName.trim(),
        vatNumber: regNumber ? regNumber.trim() : null,
        operatingAreas: selectedProvince,
        servicesOffered: selectedFreightTypes.join(', '),
        notes: `Monthly Volume: ${monthlyVolume} | Experience: ${yearsExperience}`,
        address: addr ? addr.trim() : null,
        location_lat: addressHook.selected?.lat ? parseFloat(addressHook.selected.lat) : null,
        location_lng: addressHook.selected?.lng ? parseFloat(addressHook.selected.lng) : null,
        companyDocuments: companyDocs
      });

      if (!regRes.success) {
        throw new Error(regRes.message || 'Registration failed.');
      }

      // Clear draft on successful completion
      [
        'broker_draft_company', 'broker_draft_contact', 'broker_draft_email', 
        'broker_draft_phone', 'broker_draft_reg', 'broker_draft_province', 
        'broker_draft_volume', 'broker_draft_freight_types', 'broker_draft_exp', 
        'broker_draft_address'
      ].forEach(k => sessionStorage.removeItem(k));

      setStep(4);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const STEPS = [
    { n: 1, label: 'Account' },
    { n: 2, label: 'Brokerage Info' },
    { n: 3, label: 'Compliance' },
    { n: 4, label: 'Complete' }
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <Navbar />

      <main className="max-w-[700px] mx-auto px-4 pt-24 pb-20">
        
        {/* Title area */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-xs font-black uppercase tracking-wider mb-2">
            <BarChart3 className="w-3.5 h-3.5 text-amber-600" /> Freight Broker Portal
          </div>
          <h1 className="text-3xl font-black uppercase tracking-tight text-slate-900">
            Join as Freight Broker
          </h1>
          <p className="mt-2 text-sm text-slate-500 font-bold">
            Manage shipper cargo, generate official quotes, and assign vetted transporters.
          </p>
        </div>

        {/* Stepper progress indicator */}
        <div className="flex items-center justify-center gap-2 mb-8 overflow-x-auto py-2">
          {STEPS.map(({ n, label }, i) => (
            <React.Fragment key={n}>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className={`h-7 w-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                  step >= n ? 'bg-[#f99c00] text-slate-950 shadow-md font-black' : 'bg-slate-200 text-slate-500'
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
                <UserCircle className="h-5 w-5 text-[#f99c00]" /> Broker Account Details
              </h3>
              <p className="text-sm text-slate-500 font-medium">
                Set up your primary contact details and secure login credentials.
              </p>
            </div>

            <form onSubmit={handleStep1Submit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">
                    Brokerage / Agency Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Freight Logistics"
                    value={companyName}
                    onChange={e => setCompanyName(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">
                    Lead Broker / Contact Person *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. David Smith"
                    value={contactName}
                    onChange={e => setContactName(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">
                    Work Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="broker@agency.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">
                    Phone / Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+27 82 000 0000"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">
                    Password *
                  </label>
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
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">
                    Confirm Password *
                  </label>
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
                className="w-full py-3.5 bg-[#f99c00] hover:bg-[#e08b00] text-slate-955 font-black rounded-xl text-sm uppercase tracking-wider transition-colors mt-8 shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                CONTINUE TO BROKERAGE DETAILS <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* STEP 2: Brokerage Operations */}
        {step === 2 && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 sm:p-8 space-y-6 text-left">
            <div>
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-1">
                <Building2 className="h-5 w-5 text-[#f99c00]" /> Brokerage Operations & Regions
              </h3>
              <p className="text-sm text-slate-500 font-medium">
                Provide details regarding your operational areas, registration, and freight specializations.
              </p>
            </div>

            <form onSubmit={handleStep2Submit} className="space-y-5">
              <AddressSearch 
                id="broker_address"
                label="Office / Business Address"
                placeholder="Search for your office address..."
                hook={addressHook}
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">
                    CIPC Reg / Tax Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 2024/123456/07"
                    value={regNumber}
                    onChange={e => setRegNumber(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">
                    Primary Operational Province *
                  </label>
                  <select
                    value={selectedProvince}
                    onChange={e => setSelectedProvince(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all cursor-pointer"
                  >
                    {PROVINCES.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">
                    Estimated Monthly Volume *
                  </label>
                  <select
                    value={monthlyVolume}
                    onChange={e => setMonthlyVolume(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all cursor-pointer"
                  >
                    {MONTHLY_VOLUMES.map(v => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-1.5">
                    Years in Freight Brokerage
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 5+ years"
                    value={yearsExperience}
                    onChange={e => setYearsExperience(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-4 py-2.5 bg-slate-50 focus:bg-white text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f99c00]/30 focus:border-[#f99c00] transition-all"
                  />
                </div>
              </div>

              {/* Specialization Checkbox Pills */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wide text-slate-700 mb-2">
                  Freight Types Handled (Select all that apply)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {FREIGHT_TYPES.map(type => {
                    const isSelected = selectedFreightTypes.includes(type);
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => toggleFreightType(type)}
                        className={`text-left px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                          isSelected 
                            ? 'bg-amber-500/10 border-amber-500 text-amber-950 font-black' 
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <span>{type}</span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex-1 py-3.5 border-2 border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" /> BACK
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-3.5 bg-[#f99c00] hover:bg-[#e08b00] text-slate-955 font-black rounded-xl text-sm tracking-wider transition-colors uppercase flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'SAVING...' : 'CONTINUE'} <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        )}

        {/* STEP 3: Compliance & Documents */}
        {step === 3 && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 sm:p-8 space-y-6 text-left">
            <div>
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-1">
                <Upload className="h-5 w-5 text-[#f99c00]" /> Supporting Documents (Optional)
              </h3>
              <p className="text-sm text-slate-500 font-medium">
                Uploading verification documents speeds up your broker account activation. You can also upload these later from your dashboard.
              </p>
            </div>

            <form onSubmit={handleStep3Submit} className="space-y-6">
              
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-sm font-black text-slate-900">CIPC Company Registration</p>
                  <p className="text-xs text-slate-500 mt-0.5">Certificate of Incorporation</p>
                  {companyRegDoc && <p className="text-xs font-bold text-emerald-600 mt-2">✓ Uploaded ({companyRegDoc.name})</p>}
                  {!companyRegDoc && <p className="text-xs font-bold text-slate-400 mt-2">Not Uploaded</p>}
                </div>
                <div className="shrink-0">
                  <input id="brokerCipcInput" type="file" accept=".pdf,.jpg,.png" className="hidden"
                    onChange={e => setCompanyRegDoc(e.target.files[0])} />
                  <button type="button" onClick={() => document.getElementById('brokerCipcInput').click()}
                    className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-bold bg-white shadow-sm hover:bg-slate-50 text-slate-700 cursor-pointer">
                    {companyRegDoc ? 'Change File' : 'Upload'}
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-sm font-black text-slate-900">Goods in Transit (GIT) Insurance</p>
                  <p className="text-xs text-slate-500 mt-0.5">Or Freight Liability Policy (if available)</p>
                  {gitInsuranceDoc && <p className="text-xs font-bold text-emerald-600 mt-2">✓ Uploaded ({gitInsuranceDoc.name})</p>}
                  {!gitInsuranceDoc && <p className="text-xs font-bold text-slate-400 mt-2">Not Uploaded</p>}
                </div>
                <div className="shrink-0">
                  <input id="brokerGitInput" type="file" accept=".pdf,.jpg,.png" className="hidden"
                    onChange={e => setGitInsuranceDoc(e.target.files[0])} />
                  <button type="button" onClick={() => document.getElementById('brokerGitInput').click()}
                    className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-bold bg-white shadow-sm hover:bg-slate-50 text-slate-700 cursor-pointer">
                    {gitInsuranceDoc ? 'Change File' : 'Upload'}
                  </button>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex-1 py-3.5 border-2 border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" /> BACK
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-2 py-3.5 bg-[#f99c00] hover:bg-[#e08b00] text-slate-955 font-black rounded-xl text-sm tracking-wider transition-colors uppercase disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? 'SUBMITTING...' : 'COMPLETE REGISTRATION'} <ArrowRight className="w-4 h-4" />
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
              <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Broker Account Registered!</h2>
              <p className="text-sm text-slate-500 font-bold leading-relaxed max-w-sm mx-auto">
                Your freight broker profile has been registered on LoadAfrica.
              </p>
              <div className="inline-block mt-4 px-4 py-1.5 bg-amber-100 text-amber-800 text-xs font-black uppercase tracking-wider rounded-md">
                Status: Pending Admin Approval
              </div>
            </div>
            <div className="pt-4">
              <p className="text-xs text-slate-400 max-w-sm mx-auto mb-6">
                You can log in to your dashboard to review quotation requests and prepare transporter assignments once verified.
              </p>
              <button
                onClick={() => navigate('/login')}
                className="px-8 py-3 bg-[#0f172a] hover:bg-slate-800 text-white font-black rounded-xl text-xs uppercase tracking-wider transition-colors shadow-sm cursor-pointer"
              >
                Go to Sign In
              </button>
            </div>
          </div>
        )}

      </main>

      <Footer light />
    </div>
  );
}
