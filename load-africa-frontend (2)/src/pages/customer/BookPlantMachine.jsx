import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingService } from '../../services/bookingService';
import { customerService } from '../../services/customerService';
import AddressSearch, { useAddressSearch } from '../../components/ui/AddressSearch';
import {
  MapPin, Tractor, Clock, Calendar, MessageSquare, Phone, User, 
  CheckCircle2, AlertCircle, ArrowLeft, ArrowRight, Send, Loader2, 
  FileText, Shield, CreditCard, Sparkles
} from 'lucide-react';

const MACHINE_CATEGORIES = {
  'Earthmoving': [
    { type: 'Excavator', rate: 850 },
    { type: 'TLB', rate: 550 },
    { type: 'Grader', rate: 950 },
    { type: 'Bulldozer', rate: 1100 }
  ],
  'Compaction': [
    { type: 'Roller', rate: 500 },
    { type: 'Compactor', rate: 450 }
  ],
  'Lifting': [
    { type: 'Crane', rate: 1800 },
    { type: 'Forklift', rate: 450 },
    { type: 'Telehandler', rate: 650 }
  ],
  'Concrete Equipment': [
    { type: 'Concrete Mixer', rate: 700 },
    { type: 'Pump', rate: 900 }
  ],
  'Drilling': [
    { type: 'Drill Rig', rate: 1200 },
    { type: 'Auger', rate: 750 }
  ]
};

export default function BookPlantMachine() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [acceptingQuote, setAcceptingQuote] = useState(false);
  const [submittedBooking, setSubmittedBooking] = useState(null);
  const [submitError, setSubmitError] = useState('');

  const siteAddressHook = useAddressSearch();

  const [form, setForm] = useState({
    machineCategory: '',
    machineType: '',
    durationUnit: 'Hours',
    durationValue: '',
    preferredDate: '',
    contactPerson: '',
    phone: '',
    specialRequirements: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => {
      const updated = { ...prev, [name]: value };
      if (name === 'machineCategory') {
        updated.machineType = '';
      }
      return updated;
    });
  };

  // Find rate
  const selectedCatList = MACHINE_CATEGORIES[form.machineCategory] || [];
  const selectedMachine = selectedCatList.find(m => m.type === form.machineType);
  const hourlyRate = selectedMachine ? selectedMachine.rate : 750;
  const hours = parseFloat(form.durationValue) || 0;
  const baseHireFare = hours * hourlyRate;
  const mobilizationFee = hours > 0 ? 1200 : 0;
  const subtotal = baseHireFare + mobilizationFee;
  const platformEscrowFee = subtotal * 0.10;
  const vatTax = (subtotal + platformEscrowFee) * 0.15;
  const grandTotal = subtotal + platformEscrowFee + vatTax;

  const isStep1Valid = Boolean(
    (siteAddressHook.value || siteAddressHook.selected?.label) && 
    form.machineCategory && 
    form.machineType && 
    hours > 0 && 
    form.preferredDate
  );

  const handleNext = () => {
    if (!isStep1Valid) return;
    setStep(2);
  };

  const handleBack = () => setStep(1);

  const handleSubmit = async () => {
    setSubmitting(true);
    setSubmitError('');
    try {
      const token = sessionStorage.getItem('token') || localStorage.getItem('token');
      if (!token) {
        setSubmitError('Please log in to submit a booking.');
        navigate('/login', { state: { from: '/customer/book-plant' } });
        return;
      }

      const addressLabel = siteAddressHook.selected?.label || siteAddressHook.value;
      const lat = siteAddressHook.selected?.lat || -26.2041;
      const lng = siteAddressHook.selected?.lng || 28.0473;

      const payload = {
        cargo_category: 'Plant Hire',
        cargo_name: `${form.machineCategory} - ${form.machineType}`,
        description: JSON.stringify({
          bookingType: 'Plant Hire',
          machineCategory: form.machineCategory,
          machineType: form.machineType,
          durationValue: hours,
          durationUnit: 'Hours',
          hourlyRate: hourlyRate,
          specialRequirements: form.specialRequirements
        }),
        weight: 0,
        volume: 0,
        quantity: 1,
        pickup_address: addressLabel,
        pickup_coords_lat: lat,
        pickup_coords_lng: lng,
        pickup_date: form.preferredDate ? new Date(form.preferredDate).toISOString() : new Date().toISOString(),
        pickup_contact: form.contactPerson || undefined,
        pickup_instructions: [
          form.phone ? `On-site Contact: ${form.contactPerson || 'Site Supervisor'} (${form.phone})` : '',
          form.specialRequirements ? `Requirements: ${form.specialRequirements}` : ''
        ].filter(Boolean).join('\n'),
        delivery_address: addressLabel,
        delivery_coords_lat: lat,
        delivery_coords_lng: lng,
        delivery_date: form.preferredDate ? new Date(form.preferredDate).toISOString() : new Date().toISOString(),
        requested_vehicle: form.machineType,
        is_urgent: false,
      };

      const res = await bookingService.createBooking(payload);
      if (res.success) {
        setSubmittedBooking(res.data);
        setStep(3);
      } else {
        setSubmitError(res.message || 'Failed to submit booking');
      }
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401) {
        setSubmitError('Your session has expired. Please log in again.');
        setTimeout(() => navigate('/login', { state: { from: '/customer/book-plant' } }), 1500);
      } else {
        setSubmitError(err.response?.data?.message || 'An error occurred while submitting the booking.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptQuoteAndPay = async () => {
    if (!submittedBooking?.id) return;
    setAcceptingQuote(true);
    try {
      await customerService.acceptQuote(submittedBooking.id);
      navigate(`/customer/payment/${submittedBooking.id}`);
    } catch (err) {
      navigate(`/customer/payment/${submittedBooking.id}`);
    } finally {
      setAcceptingQuote(false);
    }
  };

  return (
    <div className="w-full mx-auto px-4 md:px-8 lg:px-12 py-6 text-left">
      
      {/* STEP 1: EXACT SCREENSHOT DESIGN WITH LIVE FLOW */}
      {step === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_310px] gap-8 lg:gap-10 items-start">
          
          {/* LEFT COLUMN: Header + Stepper + Form */}
          <div className="space-y-5">
            
            {/* Page Header */}
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight uppercase">BOOK PLANT MACHINE</h1>
              <p className="text-sm text-slate-500 font-medium mt-1">Book heavy equipment for construction, mining and industrial projects.</p>
            </div>

            {/* Stepper */}
            <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {[
                { num: 1, title: 'Booking Details' },
                { num: 2, title: 'Review & Confirm' },
                { num: 3, title: 'Submitted' }
              ].map((s) => (
                <div key={s.num} className="flex items-center gap-3 shrink-0">
                  <div className={`flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-bold transition-colors ${
                    step === s.num ? 'bg-amber-500 border-amber-500 text-slate-950 shadow-md font-black' :
                    step > s.num ? 'bg-emerald-50 border-emerald-200 text-emerald-700' :
                    'bg-white border-slate-200 text-slate-400'
                  }`}>
                    {step > s.num ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <span className="h-4 w-4 flex items-center justify-center rounded-full bg-black/10 text-[10px]">{s.num}</span>}
                    {s.title}
                  </div>
                  {s.num < 3 && <div className="h-[2px] w-8 md:w-12 bg-slate-200 rounded-full" />}
                </div>
              ))}
            </div>

            {submitError && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-red-700 text-xs font-bold">
                <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Main Form Box */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6">
              
              {/* Section 1: Project Location */}
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-8 w-8 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center shrink-0">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-slate-800 uppercase tracking-wide">1. PROJECT SITE LOCATION</h2>
                    <p className="text-[11px] text-slate-500 font-medium">Where should the machine be delivered & deployed?</p>
                  </div>
                </div>
                <div>
                  <AddressSearch
                    label="SITE ADDRESS / PROJECT LOCATION"
                    icon={MapPin}
                    color="text-amber-500"
                    hook={siteAddressHook}
                    placeholder="Enter project site address, street, city or industrial area..."
                    id="plant-site-address"
                    required
                  />
                </div>
              </div>

              {/* Section 2: Machine Details */}
              <div className="border-t border-slate-100 pt-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-8 w-8 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
                    <Tractor className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-slate-800 uppercase tracking-wide">2. MACHINE DETAILS</h2>
                    <p className="text-[11px] text-slate-500 font-medium">What equipment do you need?</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase">MACHINE CATEGORY <span className="text-red-500">*</span></label>
                    <select 
                      name="machineCategory" 
                      value={form.machineCategory} 
                      onChange={handleChange} 
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200 transition-all cursor-pointer font-semibold"
                    >
                      <option value="">Select Category...</option>
                      {Object.keys(MACHINE_CATEGORIES).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase">MACHINE TYPE <span className="text-red-500">*</span></label>
                    <select 
                      name="machineType" 
                      value={form.machineType} 
                      onChange={handleChange} 
                      disabled={!form.machineCategory} 
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200 transition-all cursor-pointer font-semibold disabled:opacity-50"
                    >
                      <option value="">Select Type...</option>
                      {form.machineCategory && MACHINE_CATEGORIES[form.machineCategory].map(item => (
                        <option key={item.type} value={item.type}>
                          {item.type} (R {item.rate}/hr)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 3: Rental Details */}
              <div className="border-t border-slate-100 pt-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-8 w-8 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center shrink-0">
                    <Clock className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-slate-800 uppercase tracking-wide">3. RENTAL DURATION & SCHEDULE</h2>
                    <p className="text-[11px] text-slate-500 font-medium">How long and when do you need the machine?</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase">DURATION (HOURS) <span className="text-red-500">*</span></label>
                    <div className="flex rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                      <input 
                        type="number" 
                        min="1" 
                        max="720"
                        name="durationValue" 
                        value={form.durationValue} 
                        onChange={handleChange} 
                        placeholder="e.g. 8" 
                        className="w-full px-4 py-3 bg-transparent text-sm focus:outline-none font-semibold" 
                      />
                      <div className="px-5 py-3 bg-slate-100 border-l border-slate-200 text-xs font-black uppercase text-slate-700 flex items-center justify-center">
                        HOURS
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase">START DATE <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                      <input 
                        type="date" 
                        name="preferredDate" 
                        value={form.preferredDate} 
                        onChange={handleChange} 
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-amber-500 transition-all font-semibold" 
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 4: Contact Details */}
              <div className="border-t border-slate-100 pt-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-8 w-8 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
                    <User className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-slate-800 uppercase tracking-wide">4. ON-SITE CONTACT (OPTIONAL)</h2>
                    <p className="text-[11px] text-slate-500 font-medium">Who should the plant operator contact upon arrival?</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase">SITE CONTACT PERSON</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input 
                        type="text" 
                        name="contactPerson" 
                        value={form.contactPerson} 
                        onChange={handleChange} 
                        placeholder="e.g. Site Supervisor / Foreman" 
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-amber-500 transition-all font-medium" 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase">SITE PHONE NUMBER</label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input 
                        type="tel" 
                        name="phone" 
                        value={form.phone} 
                        onChange={handleChange} 
                        placeholder="e.g. +27 82 123 4567" 
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-amber-500 transition-all font-medium" 
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 5: Special Requirements */}
              <div className="border-t border-slate-100 pt-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-8 w-8 bg-rose-100 text-rose-600 rounded-xl flex items-center justify-center shrink-0">
                    <MessageSquare className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-slate-800 uppercase tracking-wide">5. ADDITIONAL REQUIREMENTS (OPTIONAL)</h2>
                    <p className="text-[11px] text-slate-500 font-medium">Access restrictions, fuel arrangements, attachments needed, etc.</p>
                  </div>
                </div>
                <div>
                  <textarea 
                    name="specialRequirements" 
                    value={form.specialRequirements} 
                    onChange={handleChange} 
                    rows="3" 
                    placeholder="Examples: Gate access code, certified operator required, extra trenching bucket needed..." 
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-amber-500 transition-all resize-none font-medium"
                  />
                </div>
              </div>

            </div>
          </div>

          {/* RIGHT COLUMN: HOW IT WORKS & SUMMARY */}
          <div className="sticky top-6 flex flex-col w-full space-y-4">
            
            {/* How it works */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3 shadow-xs">
              <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-wider">HOW IT WORKS</h4>
              {[
                { n: '1', t: 'Submit Details' },
                { n: '2', t: 'Get Quote & ETA' },
                { n: '3', t: 'Pay & Dispatch' },
              ].map(({ n, t }) => (
                <div key={n} className="flex items-center gap-3 text-xs text-slate-700">
                  <div className="h-6 w-6 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-black text-[10px] shrink-0">{n}</div>
                  <span className="font-bold">{t}</span>
                </div>
              ))}
            </div>

            {/* Mini Summary */}
            <div className="bg-white rounded-2xl p-4 text-slate-700 shadow-sm border border-slate-200 flex flex-col space-y-3">
              <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <FileText className="h-3 w-3 text-amber-500" /> BOOKING SUMMARY
              </h3>

              <div className="space-y-2.5">
                <div className="flex justify-between items-start pb-2 border-b border-slate-100 text-xs">
                  <span className="text-slate-400 font-semibold">Machine</span>
                  <span className="font-bold text-slate-800 text-right max-w-[140px] truncate">{form.machineType || '-'}</span>
                </div>
                <div className="flex justify-between items-start pb-2 border-b border-slate-100 text-xs">
                  <span className="text-slate-400 font-semibold">Duration</span>
                  <span className="font-bold text-slate-800">{form.durationValue ? `${form.durationValue} Hours` : '-'}</span>
                </div>
                <div className="flex justify-between items-start pb-2 border-b border-slate-100 text-xs">
                  <span className="text-slate-400 font-semibold">Location</span>
                  <span className="font-bold text-slate-800 text-right max-w-[140px] truncate">{siteAddressHook.selected?.label || siteAddressHook.value || '-'}</span>
                </div>
                {hours > 0 && form.machineType && (
                  <div className="flex justify-between items-start text-xs pt-1">
                    <span className="text-slate-400 font-semibold">Estimated Total</span>
                    <span className="font-black text-amber-600">ZAR {grandTotal.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                )}
              </div>

              <div className="pt-2">
                <button 
                  onClick={handleNext}
                  disabled={!isStep1Valid}
                  className="w-full py-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:hover:bg-amber-500 text-slate-950 text-xs font-black rounded-xl transition-all shadow-md shadow-amber-500/20 uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  CONTINUE TO REVIEW <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* STEP 2: REVIEW & CONFIRM */}
      {step === 2 && (
        <div className="max-w-3xl mx-auto py-4 space-y-5">
          {/* Page Header */}
          <div className="flex items-center gap-3.5">
            <button
              onClick={handleBack}
              className="p-2 hover:bg-slate-100 rounded-xl transition-colors border border-slate-200 shrink-0 bg-white cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 text-slate-600" />
            </button>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight uppercase">Review & Confirm</h1>
              <p className="text-sm text-slate-500 font-medium mt-0.5">Please review your plant hire request and quotation before submitting.</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm space-y-6 text-left">
            <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3.5">
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
              <p className="text-xs font-semibold text-amber-900">
                Official quotation prepared with 100% Platform Escrow protection. Funds are only released after machine deployment.
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">PROJECT SITE LOCATION</p>
                  <p className="text-sm font-bold text-slate-800">{siteAddressHook.selected?.label || siteAddressHook.value}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">MACHINE SELECTED</p>
                  <p className="text-sm font-bold text-slate-800">{form.machineType} <span className="text-xs text-amber-600 font-semibold">({form.machineCategory})</span></p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">RENTAL DURATION</p>
                  <p className="text-sm font-bold text-slate-800">{hours} Hours @ ZAR {hourlyRate}/hr</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">START DATE</p>
                  <p className="text-sm font-bold text-slate-800">{new Date(form.preferredDate).toLocaleDateString('en-ZA')}</p>
                </div>
              </div>

              {(form.contactPerson || form.phone) && (
                <div className="pb-4 border-b border-slate-100">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">ON-SITE CONTACT</p>
                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm font-semibold text-slate-800">
                    {form.contactPerson && <p><span className="text-slate-400 font-medium">Contact:</span> {form.contactPerson}</p>}
                    {form.phone && <p><span className="text-slate-400 font-medium">Phone:</span> {form.phone}</p>}
                  </div>
                </div>
              )}

              {/* Cost Breakdown */}
              <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-2.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Base Machine Hire ({hours} hrs @ R {hourlyRate}/hr):</span>
                  <span className="font-bold text-white">ZAR {baseHireFare.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Mobilization & Delivery:</span>
                  <span className="font-bold text-white">ZAR {mobilizationFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Platform Escrow Fee (10%):</span>
                  <span className="font-bold text-white">ZAR {platformEscrowFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-300">
                  <span>VAT (15%):</span>
                  <span className="font-bold text-white">ZAR {vatTax.toFixed(2)}</span>
                </div>
                <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-sm font-black">
                  <span className="uppercase text-amber-400">Total Payable:</span>
                  <span className="text-xl text-[#f4a236]">ZAR {grandTotal.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
              <button 
                onClick={handleBack}
                disabled={submitting}
                className="flex-1 py-3 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" /> Back to Edit
              </button>
              <button 
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 py-3 text-xs font-black text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl transition-all shadow-lg shadow-amber-500/25 uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Processing...</>
                ) : (
                  <><Send className="h-4 w-4" /> Submit Booking</>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* STEP 3: SUBMITTED, QUOTE READY & DIRECT PAYSTACK CTA */}
      {step === 3 && (
        <div className="max-w-xl mx-auto py-6 space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-xl text-center space-y-6 animate-fadeIn">
            
            <div className="h-16 w-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
              <CheckCircle2 className="h-9 w-9" />
            </div>

            <div>
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-black uppercase">
                Plant Request Submitted!
              </span>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight mt-2 uppercase">
                Quotation Ready
              </h2>
              <p className="text-xs text-slate-500 font-semibold mt-1">
                Booking Reference: <strong className="text-slate-900 font-mono">#{submittedBooking?.id?.slice(0, 8)}</strong>
              </p>
            </div>

            {/* Quotation card */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-left space-y-3">
              <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                <span className="text-xs font-bold text-slate-500">Machine:</span>
                <span className="text-xs font-black text-slate-900">{form.machineType} ({hours} Hours)</span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                <span className="text-xs font-bold text-slate-500">Location:</span>
                <span className="text-xs font-bold text-slate-800 truncate max-w-[220px]">{siteAddressHook.selected?.label || siteAddressHook.value}</span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                <span className="text-xs font-bold text-slate-500">Total Quote:</span>
                <span className="text-base font-black text-slate-950">
                  ZAR {Number(submittedBooking?.quotes?.[0]?.grand_total || grandTotal).toLocaleString('en-ZA', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between items-center text-[11px] text-emerald-700 font-bold">
                <span className="flex items-center gap-1"><Shield className="h-3.5 w-3.5" /> Escrow Protected</span>
                <span>Includes Certified Operator</span>
              </div>
            </div>

            {/* Actions: Pay with Paystack / My Quotations / Book Another */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleAcceptQuoteAndPay}
                disabled={acceptingQuote}
                className="w-full py-4 bg-[#f4a236] hover:bg-amber-500 text-slate-950 text-xs font-black rounded-xl uppercase tracking-wider transition-all shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {acceptingQuote ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-slate-950" />
                    <span>Proceeding to Paystack Checkout...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="h-4 w-4" />
                    <span>Accept Quote & Pay with Paystack</span>
                  </>
                )}
              </button>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/customer/my-quotations')}
                  className="py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors uppercase tracking-wider cursor-pointer"
                >
                  View My Quotations
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setSubmittedBooking(null);
                    siteAddressHook.clear();
                    setForm({
                      machineCategory: '',
                      machineType: '',
                      durationUnit: 'Hours',
                      durationValue: '',
                      preferredDate: '',
                      contactPerson: '',
                      phone: '',
                      specialRequirements: ''
                    });
                  }}
                  className="py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors uppercase tracking-wider cursor-pointer"
                >
                  Book Another Machine
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
