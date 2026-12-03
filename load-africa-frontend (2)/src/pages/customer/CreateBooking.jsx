import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  MapPin, Truck, Box, ArrowLeft, Send, CheckCircle2, Loader2,
  AlertCircle, Navigation, Clock, Weight, Calendar, MessageSquare,
  Zap, Users, ChevronDown, ArrowRight, Info
} from 'lucide-react';
import { bookingService } from '../../services/bookingService';
import { customerService } from '../../services/customerService';
import { authService } from '../../services/authService';
import api from '../../services/api';
import LoadAfricaMap from '../../components/ui/LoadAfricaMap';
import { getVehicleCategoriesMap } from '../../constants/vehicleTypes';
import { searchAddress, resolveGooglePlaceDetails } from '../../components/ui/AddressSearch';

// OSRM route calculation (free, no API key)
const calculateRoute = async (fromLat, fromLng, toLat, toLng) => {
  try {
    const res = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`
    );
    const data = await res.json();
    if (data.routes && data.routes[0]) {
      const route = data.routes[0];
      const polyline = route.geometry.coordinates.map(coord => [coord[1], coord[0]]);
      return {
        distanceKm: (route.distance / 1000).toFixed(1),
        durationMins: Math.round(route.duration / 60),
        polyline
      };
    }
  } catch { }
  return null;
};

// Vehicle categories and types
const VEHICLE_CATEGORIES = getVehicleCategoriesMap();

const CARGO_CATEGORIES = [
  'General Cargo',
  'Building Materials',
  'Agricultural Produce',
  'Industrial Equipment',
  'Refrigerated / Perishable',
  'Hazardous Materials',
  'Other',
];

const getMaxWeight = (vehicleType) => {
  if (!vehicleType) return null;
  const match = vehicleType.match(/^(\d+)-Ton/i);
  if (match) {
    return parseFloat(match[1]);
  }
  if (vehicleType === 'Motorbike') return 0.1;
  if (vehicleType === 'Small Car') return 0.5;
  if (vehicleType === 'LDV / Bakkie' || vehicleType === 'Coldroom Bakkie') return 1.5;
  return null;
};

// ─────────────────────────────────────────────
// Address autocomplete hook
// ─────────────────────────────────────────────
function useAddressSearch(initialValue = '') {
  const [value, setValue] = useState(initialValue);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const debounceRef = useRef(null);

  const onChange = useCallback((text) => {
    setValue(text);
    if (!text || text.trim().length < 2) {
      setSelected(null);
      setSuggestions([]);
      clearTimeout(debounceRef.current);
      return;
    }
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      const results = await searchAddress(text);
      setSuggestions(results || []);
      setLoading(false);
    }, 300);
  }, []);

  const onSelect = useCallback(async (suggestion) => {
    let resolved = suggestion;
    if (!suggestion.lat || !suggestion.lng || (suggestion.isGoogle && suggestion.placeId)) {
      resolved = await resolveGooglePlaceDetails(suggestion);
    }
    setValue(resolved.label);
    setSelected(resolved);
    setSuggestions([]);
  }, []);

  const closeSuggestions = () => {
    setSuggestions([]);
  };

  const clear = () => {
    setValue('');
    setSelected(null);
    setSuggestions([]);
  };

  return { value, onChange, onSelect, suggestions, loading, selected, clear, closeSuggestions };
}

// ─────────────────────────────────────────────
// Reusable Address Input Component
// ─────────────────────────────────────────────
function AddressInput({ label, icon: Icon, color, hook, placeholder, id }) {
  const ref = useRef(null);

  // Close suggestions on outside click
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        hook.closeSuggestions();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [hook]);

  return (
    <div className={`space-y-1.5 relative ${id === 'pickup' ? 'z-40' : 'z-30'}`} ref={ref}>
      <label htmlFor={id} className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-600 tracking-wider">
        <Icon className={`h-3.5 w-3.5 ${color} shrink-0`} /> {label} <span className="text-red-400">*</span>
      </label>
      <div className="relative">
        <input
          id={id}
          value={hook.value}
          onChange={e => hook.onChange(e.target.value)}
          onFocus={() => {
            if (hook.value && hook.value.trim().length >= 2 && hook.suggestions.length > 0) {
              // keep suggestions open
            } else if (hook.value && hook.value.trim().length >= 2 && !hook.selected) {
              hook.onChange(hook.value);
            }
          }}
          placeholder={placeholder}
          autoComplete="off"
          className={`w-full px-3.5 h-10.5 text-xs sm:text-[13px] font-semibold border rounded-xl focus:outline-none focus:ring-2 transition-all bg-slate-50/70 hover:bg-white ${
            hook.selected?.lat ? 'border-emerald-400 focus:border-emerald-500 focus:ring-emerald-500/10'
              : 'border-slate-200 focus:border-amber-500 focus:ring-amber-500/10'
          }`}
        />
        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
          {hook.loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
          ) : hook.selected?.lat ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          ) : (
            <Navigation className="h-4 w-4 text-slate-300" />
          )}
        </div>

        {/* Suggestions dropdown */}
        {hook.suggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl z-[999] overflow-hidden max-h-56 overflow-y-auto">
            {hook.suggestions.map((s, i) => (
              <button
                key={i}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  hook.onSelect(s);
                }}
                onClick={() => hook.onSelect(s)}
                className="w-full text-left px-4 py-2.5 text-xs hover:bg-amber-50 border-b border-slate-50 last:border-0 transition-colors cursor-pointer bg-white"
              >
                <div className="flex items-start gap-2">
                  <MapPin className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-slate-800 font-semibold leading-snug truncate">{s.label}</span>
                    {s.isGoogle ? (
                      <span className="text-[9px] font-bold text-amber-600 uppercase tracking-wider mt-0.5">Google Maps Place (ZA)</span>
                    ) : (
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Verified Location</span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RouteMap({ pickup, delivery, routeData }) {
  const hasCoords = pickup?.lat && pickup?.lng && delivery?.lat && delivery?.lng;

  if (!hasCoords) {
    return (
      <div className="h-36 bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 text-xs font-medium gap-2">
        <MapPin className="h-4 w-4" />
        Map preview appears when addresses are selected
      </div>
    );
  }

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 shadow-sm">
      <LoadAfricaMap 
        pickupCoords={{ lat: pickup.lat, lng: pickup.lng }}
        deliveryCoords={{ lat: delivery.lat, lng: delivery.lng }}
        routePolyline={routeData?.polyline}
        height="170px"
        status="QUOTE_REQUESTED"
      />
      <div className="bg-white px-3 py-2 border-t border-slate-100 flex items-center gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
          <span className="font-semibold truncate text-[11px]">{pickup.label?.split(',')[0]}</span>
        </div>
        <ArrowRight className="h-3 w-3 text-slate-400 shrink-0" />
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="h-2 w-2 rounded-full bg-red-500 shrink-0" />
          <span className="font-semibold truncate text-[11px]">{delivery.label?.split(',')[0]}</span>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────
export default function CreateBooking({ embedded = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = authService.getCurrentUser();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedBookingId, setSubmittedBookingId] = useState(null);
  const [submittedBookingData, setSubmittedBookingData] = useState(null);
  const [submittedBookingQuote, setSubmittedBookingQuote] = useState(null);
  const [acceptingQuote, setAcceptingQuote] = useState(false);

  // Route calculation
  const [routeData, setRouteData] = useState(null); // { distanceKm, durationMins }
  const [routeLoading, setRouteLoading] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showMoreOptions, setShowMoreOptions] = useState(false);

  // Address hooks
  const pickupHook = useAddressSearch(location.state?.pickup || '');
  const deliveryHook = useAddressSearch(location.state?.dropoff || '');

  // Restore pending booking or prefill rebookData
  useEffect(() => {
    const rebook = location.state?.rebookData;
    if (rebook) {
      if (rebook.pickup_address) {
        pickupHook.onChange(rebook.pickup_address);
        if (rebook.pickup_lat && rebook.pickup_lng) {
          pickupHook.onSelect({
            label: rebook.pickup_address,
            lat: parseFloat(rebook.pickup_lat),
            lng: parseFloat(rebook.pickup_lng)
          });
        }
      }
      if (rebook.delivery_address) {
        deliveryHook.onChange(rebook.delivery_address);
        if (rebook.delivery_lat && rebook.delivery_lng) {
          deliveryHook.onSelect({
            label: rebook.delivery_address,
            lat: parseFloat(rebook.delivery_lat),
            lng: parseFloat(rebook.delivery_lng)
          });
        }
      }

      setForm(prev => ({
        ...prev,
        vehicleType: rebook.requested_vehicle || rebook.vehicle_type || prev.vehicleType,
        cargoCategory: rebook.cargo_category || prev.cargoCategory || 'General Cargo',
        cargoName: rebook.cargo_name || prev.cargoName,
        weight: rebook.weight || prev.weight || '',
        pickupDate: new Date().toISOString().split('T')[0],
        specialInstructions: rebook.special_instructions || rebook.description || '',
        urgency: Boolean(rebook.urgency),
        loadingAssistance: Boolean(rebook.loading_assistance),
        unloadingAssistance: Boolean(rebook.unloading_assistance),
      }));
      return;
    }

    const pendingRaw = sessionStorage.getItem('pending_booking');
    if (pendingRaw) {
      try {
        const pending = JSON.parse(pendingRaw);
        if (pending.form) setForm(prev => ({ ...prev, ...pending.form }));
        if (pending.pickup) pickupHook.onSelect(pending.pickup);
        if (pending.delivery) deliveryHook.onSelect(pending.delivery);
        sessionStorage.removeItem('pending_booking');
      } catch (err) {
        console.error('Error restoring pending booking:', err);
      }
    }

    if (location.state?.selectedVehicle) {
      setForm(prev => ({ ...prev, vehicleType: location.state.selectedVehicle }));
    }
  }, [location.state]);

  // Dynamic Vehicle Categories fetched from Database API
  const [vehicleCategories, setVehicleCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  useEffect(() => {
    api.get('/bookings/vehicle-categories')
      .then(res => {
        const data = res.data;
        if (data.success && Array.isArray(data.data)) {
          setVehicleCategories(data.data);
          const requested = location.state?.selectedVehicle || location.state?.vehicleType;
          if (requested && data.data.some(c => c.name.toLowerCase() === requested.toLowerCase())) {
            const found = data.data.find(c => c.name.toLowerCase() === requested.toLowerCase());
            setForm(prev => ({ ...prev, vehicleType: found.name }));
          } else if (data.data.length > 0 && !form.vehicleType) {
            setForm(prev => ({ ...prev, vehicleType: data.data[0].name }));
          }
        }
        setCategoriesLoading(false);
      })
      .catch(err => {
        console.error('Error fetching vehicle categories:', err);
        setCategoriesLoading(false);
      });
  }, [location.state]);

  // Form data
  const [form, setForm] = useState({
    vehicleType: '',
    cargoCategory: '',
    cargoName: '',
    matchRadius: '50',
    pickupDate: '',
    pickupTime: '',
    specialInstructions: '',
    urgency: false,
    loadingAssistance: false,
    unloadingAssistance: false,
  });

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  // Auto-calculate route when both addresses are selected
  useEffect(() => {
    const p = pickupHook.selected;
    const d = deliveryHook.selected;
    if (p?.lat && d?.lat) {
      setRouteLoading(true);
      calculateRoute(p.lat, p.lng, d.lat, d.lng)
        .then(result => { setRouteData(result); setRouteLoading(false); })
        .catch(() => setRouteLoading(false));
    } else {
      setRouteData(null);
    }
  }, [pickupHook.selected, deliveryHook.selected]);

  // Validation for Step 1
  const hasValidPickup =
    pickupHook.selected?.lat !== undefined &&
    pickupHook.selected?.lat !== null;

  const hasValidDelivery =
    deliveryHook.selected?.lat !== undefined &&
    deliveryHook.selected?.lat !== null;

  const step1Valid =
    pickupHook.selected?.lat &&
    deliveryHook.selected?.lat &&
    form.vehicleType &&
    form.cargoCategory &&
    form.cargoName.trim() &&
    form.pickupDate;

  const formatDuration = (mins) => {
    if (!mins) return '—';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setSubmitError('');
    try {
      // Verify user is authenticated
      const token = sessionStorage.getItem('token') || localStorage.getItem('token');
      if (!token) {
        sessionStorage.setItem('pending_booking', JSON.stringify({
          pickup: pickupHook.selected,
          delivery: deliveryHook.selected,
          form
        }));
        navigate('/login', { state: { fromBooking: true } });
        return;
      }

      const pickup = pickupHook.selected;
      const delivery = deliveryHook.selected;

      if (!pickup?.lat || !delivery?.lat) {
        setSubmitError('Please select valid pickup and delivery addresses.');
        setSubmitting(false);
        return;
      }

      const payload = {
        pickup_address: pickup.label,
        pickup_coords_lat: pickup.lat,
        pickup_coords_lng: pickup.lng,
        delivery_address: delivery.label,
        delivery_coords_lat: delivery.lat,
        delivery_coords_lng: delivery.lng,
        pickup_date: form.pickupDate,
        delivery_date: form.pickupDate,
        cargo_name: form.cargoName,
        cargo_category: form.cargoCategory,
        description: form.cargoName,
        weight: parseFloat(form.weight),
        volume: form.volume ? parseFloat(form.volume) : null,
        requested_vehicle: form.vehicleType,
        pickup_instructions: [
          form.specialInstructions,
          form.pickupTime ? `Preferred pickup time: ${form.pickupTime}` : '',
        ].filter(Boolean).join('\n') || null,
        estimated_distance: routeData?.distanceKm ? parseFloat(routeData.distanceKm) : null,
        estimated_duration_mins: routeData?.durationMins ? parseInt(routeData.durationMins) : null,
      };

      const res = await bookingService.createBooking(payload);
      if (res.success) {
        setSubmittedBookingId(res.data.id);
        setSubmittedBookingData(res.data);
        setSubmittedBookingQuote(res.data.quote || res.data.quotes?.[0] || null);
        setStep(3);
      } else {
        setSubmitError(res.message || 'Failed to submit booking.');
      }
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptQuoteDirectly = async () => {
    if (!submittedBookingId) return;
    setAcceptingQuote(true);
    try {
      const res = await customerService.acceptQuote(submittedBookingId);
      if (res.success) {
        navigate(`/customer/payment/${submittedBookingId}`);
      } else {
        alert(res.message || 'Failed to accept quote.');
      }
    } catch (err) {
      alert('Failed to accept quote. Please try again.');
    } finally {
      setAcceptingQuote(false);
    }
  };

  // Step indicator
  const STEPS = [
    { num: 1, label: 'Details' },
    { num: 2, label: 'Review' },
    { num: 3, label: 'Submitted' },
  ];

  const renderStepIndicator = () => (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {STEPS.map((s, idx) => (
        <React.Fragment key={s.num}>
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <div className={`h-5 w-5 sm:h-5.5 sm:w-5.5 rounded-full flex items-center justify-center text-[10px] font-bold border transition-all ${
              step > s.num ? 'bg-emerald-500 border-emerald-500 text-white'
                : step === s.num ? 'bg-amber-500 border-amber-500 text-slate-950 font-black shadow-xs'
                  : 'bg-slate-100 border-slate-200 text-slate-400'
            }`}>
              {step > s.num ? <CheckCircle2 className="h-3 w-3" /> : s.num}
            </div>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${
              step === s.num ? 'text-amber-600' : step > s.num ? 'text-emerald-600' : 'text-slate-400'
            } ${embedded ? 'hidden sm:inline' : 'inline'}`}>
              {s.label}
            </span>
          </div>
          {idx < STEPS.length - 1 && (
            <div className={`w-2.5 sm:w-4 h-0.5 rounded-full shrink-0 ${step > s.num ? 'bg-emerald-400' : 'bg-slate-200'}`} />
          )}
        </React.Fragment>
      ))}
    </div>
  );

  // ── STEP 1: Booking Form ──────────────────────
  // ── STEP 1: Booking Form ──────────────────────
  const renderStep1 = () => (
    <div className="animate-fadeIn w-full">
      <div className={`w-full ${embedded ? 'space-y-3.5' : 'bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4'}`}>

        {/* Route Section */}
        <div className="space-y-2">
          {!embedded && (
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
              <Navigation className="h-3 w-3 text-amber-500" /> Route
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
            <AddressInput
              id="pickup"
              label="Pickup Location"
              icon={MapPin}
              color="text-emerald-500"
              hook={pickupHook}
              placeholder="Enter pickup address / city..."
            />
            <AddressInput
              id="delivery"
              label="Delivery Location"
              icon={MapPin}
              color="text-red-500"
              hook={deliveryHook}
              placeholder="Enter destination address..."
            />
          </div>

          {/* Route Distance Pill & Collapsible Map Preview */}
          {pickupHook.selected?.lat && deliveryHook.selected?.lat && (
            <div className="pt-0.5 space-y-2">
              <div className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold border ${
                routeLoading ? 'bg-slate-50 border-slate-200 text-slate-400'
                  : routeData ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}>
                {routeLoading ? (
                  <div className="flex items-center gap-1.5 text-xs">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600" /> Calculating route...
                  </div>
                ) : routeData ? (
                  <div className="flex items-center justify-between w-full text-xs">
                    <div className="flex items-center gap-2">
                      <Navigation className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span className="font-bold text-slate-900">{routeData.distanceKm} km</span>
                      <span className="text-slate-300">·</span>
                      <Clock className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span className="text-slate-700">~{formatDuration(routeData.durationMins)} drive</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowMap(!showMap)}
                      className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1 shadow-xs ml-2"
                    >
                      <MapPin className="h-3 w-3 text-amber-500" />
                      {showMap ? 'Hide Map' : 'View Map'}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-xs">
                    <AlertCircle className="h-3.5 w-3.5 text-amber-500" /> Distance will be calculated at quote
                  </div>
                )}
              </div>

              {showMap && (
                <RouteMap pickup={pickupHook.selected} delivery={deliveryHook.selected} routeData={routeData} />
              )}
            </div>
          )}
        </div>

        {/* Vehicle & Cargo Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              <Truck className="h-3.5 w-3.5 text-amber-500" /> Vehicle Category <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <select
                name="vehicleType"
                value={form.vehicleType}
                onChange={handleFormChange}
                className="w-full px-3.5 h-10.5 text-xs sm:text-[13px] font-semibold border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 bg-slate-50/70 hover:bg-white appearance-none cursor-pointer"
              >
                <option value="">{categoriesLoading ? 'Loading categories...' : 'Select vehicle category'}</option>
                {vehicleCategories.map(cat => (
                  <option key={cat.id || cat.name} value={cat.name}>
                    {cat.name} — R{Number(cat.base_price_per_km || 15).toFixed(0)}/km {cat.capacity_tons ? `(Max ${cat.capacity_tons}t)` : ''}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>

            {/* Quick interactive category pills */}
            {vehicleCategories.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pt-1 pb-0.5 no-scrollbar">
                {vehicleCategories.map(cat => {
                  const isSelected = form.vehicleType === cat.name;
                  return (
                    <button
                      key={cat.id || cat.name}
                      type="button"
                      onClick={() => setForm(prev => ({ ...prev, vehicleType: cat.name }))}
                      className={`shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                        isSelected 
                          ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs' 
                          : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className={`text-[9px] ${isSelected ? 'text-slate-900 font-extrabold' : 'text-amber-600'}`}>
                        R{Number(cat.base_price_per_km || 15).toFixed(0)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              <Box className="h-3.5 w-3.5 text-amber-500" /> Cargo Category <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <select
                name="cargoCategory"
                value={form.cargoCategory}
                onChange={handleFormChange}
                className="w-full px-3.5 h-10.5 text-xs sm:text-[13px] font-semibold border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 bg-slate-50/70 hover:bg-white appearance-none cursor-pointer"
              >
                <option value="">Select cargo category</option>
                {CARGO_CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Cargo Description & Schedule Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
              Cargo Description <span className="text-red-400">*</span>
            </label>
            <input
              name="cargoName"
              value={form.cargoName}
              onChange={handleFormChange}
              placeholder="e.g. 20 boxes, furniture, pallets..."
              className="w-full px-3.5 h-10.5 text-xs sm:text-[13px] font-semibold border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 bg-slate-50/70 hover:bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              <Calendar className="h-3.5 w-3.5 text-amber-500" /> Pickup Date <span className="text-red-400">*</span>
            </label>
            <input
              name="pickupDate"
              type="date"
              value={form.pickupDate}
              min={new Date().toISOString().split('T')[0]}
              onChange={handleFormChange}
              className="w-full px-3.5 h-10.5 text-xs sm:text-[13px] font-semibold border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 bg-slate-50/70 hover:bg-white"
            />
          </div>
        </div>

        {/* Expandable Options for embedded mode or standalone mode */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowMoreOptions(!showMoreOptions)}
            className="text-xs font-bold text-amber-600 hover:text-amber-700 flex items-center gap-1.5 transition-colors"
          >
            <span>{showMoreOptions ? '− Hide additional options' : '+ Add time, special instructions & radius (optional)'}</span>
          </button>

          {showMoreOptions && (
            <div className="mt-2.5 pt-2.5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 animate-fadeIn">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Preferred Time <span className="text-slate-400 font-normal normal-case text-[10px]">optional</span>
                </label>
                <input
                  name="pickupTime"
                  type="time"
                  value={form.pickupTime}
                  onChange={handleFormChange}
                  className="w-full px-3.5 h-10 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 bg-slate-50/70"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Match Radius
                </label>
                <div className="relative">
                  <select
                    name="matchRadius"
                    value={form.matchRadius}
                    onChange={handleFormChange}
                    className="w-full px-3.5 h-10 text-xs font-semibold border border-slate-200 rounded-lg focus:outline-none focus:border-amber-500 bg-slate-50/70 appearance-none cursor-pointer"
                  >
                    <option value="10">10 km Radius</option>
                    <option value="25">25 km Radius</option>
                    <option value="50">50 km Radius (Default)</option>
                    <option value="100">100 km Radius</option>
                    <option value="200">200 km Radius</option>
                    <option value="any">Unlimited / Any Radius</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                </div>
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5 text-slate-400" /> Special Instructions
                  <span className="text-slate-400 font-normal normal-case text-[10px]">optional</span>
                </label>
                <input
                  name="specialInstructions"
                  value={form.specialInstructions}
                  onChange={handleFormChange}
                  placeholder="Gate codes, access requirements, fragile items..."
                  className="w-full px-3.5 h-10 text-xs font-medium border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 bg-slate-50/70"
                />
              </div>
            </div>
          )}
        </div>

        {/* Next / Review Button */}
        <div className="pt-2 space-y-1.5 border-t border-slate-100">
          <button
            onClick={() => setStep(2)}
            disabled={!step1Valid}
            className="w-full h-11.5 sm:h-12 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-slate-950 font-black text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-all uppercase tracking-wider shadow-lg shadow-amber-500/25 active:scale-[0.99]"
          >
            <span>Review Booking & Get Instant Quote</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <p className="text-center text-[11px] text-slate-400 font-medium">
            {!step1Valid 
              ? 'Fill in pickup, delivery, vehicle, cargo and date to continue' 
              : '⚡ Instant quote · Verified transporters across South Africa · No upfront payment'}
          </p>
        </div>

      </div>
    </div>
  );


  // ── STEP 2: Review & Confirm ──────────────
  const renderStep2 = () => {
    const pickup = pickupHook.selected;
    const delivery = deliveryHook.selected;

    return (
      <div className="space-y-5 animate-fadeIn">

        {/* Map */}
        <RouteMap pickup={pickup} delivery={delivery} routeData={routeData} />

        {/* Route Details */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
          <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">Route Summary</h4>
          <div className="space-y-2 text-xs">
            <div className="flex gap-3">
              <div className="flex flex-col items-center gap-1 pt-1">
                <div className="h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-white shadow" />
                <div className="w-0.5 h-4 bg-slate-300" />
                <div className="h-2.5 w-2.5 rounded-full bg-red-500 border-2 border-white shadow" />
              </div>
              <div className="space-y-3 flex-1">
                <div>
                  <p className="font-semibold text-slate-800">{pickup?.label?.split(',').slice(0, 2).join(', ')}</p>
                  <p className="text-[10px] text-slate-500">Pickup · {form.pickupDate}{form.pickupTime ? ` at ${form.pickupTime}` : ''}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-800">{delivery?.label?.split(',').slice(0, 2).join(', ')}</p>
                  <p className="text-[10px] text-slate-500">Delivery</p>
                </div>
              </div>
            </div>
          </div>

          {routeData && (
            <div className="flex items-center gap-4 pt-2 border-t border-slate-200">
              <div className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold">
                <Navigation className="h-3.5 w-3.5 text-amber-500" />
                {routeData.distanceKm} km
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold">
                <Clock className="h-3.5 w-3.5 text-amber-500" />
                ~{formatDuration(routeData.durationMins)} drive
              </div>
            </div>
          )}
        </div>

        {/* Cargo & Vehicle Summary */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
          <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">Cargo & Vehicle</h4>
          <div className="grid grid-cols-2 gap-3 text-xs">
            {[
              { label: 'Vehicle Category', value: form.vehicleType },
              { label: 'Cargo Category', value: form.cargoCategory },
              { label: 'Description', value: form.cargoName },
              { label: 'Match Radius', value: form.matchRadius === 'any' ? 'Unlimited' : `${form.matchRadius} km` },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="text-[9px] font-bold text-slate-400 uppercase">{label}</p>
                <p className="font-semibold text-slate-700 mt-0.5">{value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Important notice */}
        <div className="flex items-center justify-center text-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <Info className="h-4 w-4 text-amber-600 shrink-0" />
          <p className="text-xs font-semibold text-amber-800">Your instant official quotation will be generated immediately upon submission.</p>
        </div>

        {submitError && (
          <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <p className="font-medium">{submitError}</p>
          </div>
        )}

        {/* Actions */}
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
          <button
            onClick={() => setStep(1)}
            className="py-3 border-2 border-slate-200 text-slate-600 font-extrabold text-xs rounded-xl hover:border-slate-300 hover:bg-slate-50 uppercase tracking-wider transition-colors"
          >
            Edit Details
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="py-3 bg-amber-500 hover:bg-amber-400 disabled:bg-amber-300 text-slate-950 font-black text-xs rounded-xl flex items-center justify-center gap-2 uppercase tracking-wider transition-colors shadow-lg shadow-amber-500/20 active:scale-[0.99]"
          >
            {submitting ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Calculating Quote...</>
            ) : (
              <><Send className="h-4 w-4" /> Submit & Get Instant Quote</>
            )}
          </button>
        </div>
      </div>
    );
  };

  // ── STEP 3: Success & Instant Quote Display ───────────────────────
  const renderStep3 = () => {
    const quote = submittedBookingQuote || (submittedBookingData?.quotes?.[0]);
    const grandTotal = quote?.grand_total || quote?.total_amount || 0;

    return (
      <div className="py-6 max-w-lg mx-auto text-center space-y-5 animate-fadeIn">
        <div className="h-16 w-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto border-4 border-white shadow-lg shadow-emerald-500/20">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <div>
          <h3 className="text-xl font-black text-slate-900">Quotation Ready!</h3>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Your instant system quotation has been generated automatically.
          </p>
        </div>

        {/* Instant Quote Card */}
        <div className="bg-white border-2 border-amber-400 rounded-2xl p-5 shadow-lg space-y-4 text-left">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                Official Quote
              </span>
              <p className="text-[10px] font-mono text-slate-400 mt-1">
                Booking ID: {submittedBookingId}
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-black text-amber-600">
                R {Number(grandTotal).toLocaleString('en-ZA', { minimumFractionDigits: 2 })}
              </p>
              <p className="text-[9px] text-slate-400 font-medium">incl. VAT</p>
            </div>
          </div>

          {/* Breakdown Items */}
          {quote && (
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Transport / Base Fare</span>
                <span className="font-semibold">R {Number(quote.vehicle_rate || quote.distance_cost || 0).toFixed(2)}</span>
              </div>
              {Number(quote.weight_charges) > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Weight Surcharge</span>
                  <span className="font-semibold">R {Number(quote.weight_charges).toFixed(2)}</span>
                </div>
              )}
              {Number(quote.fuel_charges) > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Fuel Surcharge</span>
                  <span className="font-semibold">R {Number(quote.fuel_charges).toFixed(2)}</span>
                </div>
              )}
              {Number(quote.platform_fee) > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Platform Fee (8%)</span>
                  <span className="font-semibold">R {Number(quote.platform_fee).toFixed(2)}</span>
                </div>
              )}
              {Number(quote.tax) > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>VAT (15%)</span>
                  <span className="font-semibold">R {Number(quote.tax).toFixed(2)}</span>
                </div>
              )}
            </div>
          )}

          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-800 font-medium flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            Accepting quote triggers automated transporter matching & pickup ETA calculation.
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <button
            onClick={handleAcceptQuoteDirectly}
            disabled={acceptingQuote}
            className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-xs rounded-xl uppercase tracking-wider transition-colors shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2"
          >
            {acceptingQuote ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Matching Transporter...</>
            ) : (
              <><CheckCircle2 className="h-4 w-4" /> Accept Quote & Find Transporter</>
            )}
          </button>
        </div>
        <div className="flex justify-center gap-4 text-xs font-bold text-slate-500">
          <button onClick={() => navigate('/customer/my-quotations')} className="hover:text-amber-600">
            View in My Quotations
          </button>
          <span>·</span>
          <button onClick={() => navigate('/customer/dashboard')} className="hover:text-amber-600">
            Dashboard
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className={`w-full mx-auto text-left flex flex-col ${
      embedded 
        ? 'bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-2xl text-slate-900' 
        : 'px-2 py-1 -mt-2'
    }`}>
      {/* Page Header & Step Indicator */}
      <div className={`flex items-center justify-between gap-3 pb-3.5 border-b border-slate-100 shrink-0 ${embedded ? 'mb-3.5' : 'mb-4'}`}>
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {step > 1 && step < 3 && (
            <button
              onClick={() => setStep(step - 1)}
              className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200 bg-white shadow-xs shrink-0"
            >
              <ArrowLeft className="h-4 w-4 text-slate-600" />
            </button>
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500 animate-pulse"></span>
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight uppercase">
                {step === 1 ? 'Book Transport' : step === 2 ? 'Review & Submit' : 'Request Submitted'}
              </h2>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              {step === 1 ? 'Instant quotes & verified driver matching across SA'
                : step === 2 ? 'Confirm your booking details'
                  : 'Awaiting broker quotation'}
            </p>
          </div>
        </div>
        <div className="shrink-0">
          {renderStepIndicator()}
        </div>
      </div>

      <div className="w-full">
        {step === 1 ? renderStep1() : (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
          </div>
        )}
      </div>
    </div>
  );
}
