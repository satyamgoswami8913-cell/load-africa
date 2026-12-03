import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Upload, X, Camera, Truck, CheckCircle2, AlertCircle, FileText, Info
} from 'lucide-react';
import { fleetService } from '../../services/fleetService';
import { bookingService } from '../../services/bookingService';
import { 
  getAllVehicleTypes, 
  addCustomVehicleType, 
  deleteCustomVehicleType,
  getCustomVehicleTypes
} from '../../constants/vehicleTypes';

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 30 }, (_, i) => CURRENT_YEAR - i);

const inputCls = "w-full h-11 px-3 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all";
const selectCls = `${inputCls} cursor-pointer`;
const textareaCls = "w-full p-3 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all resize-y min-h-[100px]";
const labelCls = "block text-xs font-bold text-slate-700 mb-1.5";

const FieldError = ({ error }) => {
  if (!error) return null;
  return <p className="text-xs text-red-500 font-medium mt-1">{error}</p>;
};

export default function AddVehicle() {
  const navigate = useNavigate();
  const photoInputRef = useRef(null);
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState('');
  const [createdVehicle, setCreatedVehicle] = useState(null);

  // Form state
  const [form, setForm] = useState({
    registration_number: '',
    vehicle_type: '',
    capacity: '',
    brand: '',
    model: '',
    year: '',
    vin: '',
    notes: '',
    insurance_document: '',
    registration_document: '',
    fitness_document: '',
  });

  // Validation state
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Photo state
  const [photoPreview, setPhotoPreview] = useState(null);
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');

  // Dynamic vehicle types from Admin
  const [vehicleTypesList, setVehicleTypesList] = useState([]);
  const [showCustomTypeModal, setShowCustomTypeModal] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [newTypeCategory, setNewTypeCategory] = useState('Medium Trucks');
  const [customTypeError, setCustomTypeError] = useState('');

  useEffect(() => {
    fetchAdminVehicleCategories();
  }, []);

  const fetchAdminVehicleCategories = async () => {
    try {
      const res = await bookingService.getVehicleCategories();
      if (res.success && Array.isArray(res.data) && res.data.length > 0) {
        setVehicleTypesList(res.data.map(cat => ({
          value: cat.name,
          label: cat.name,
          capacity: cat.capacity_tons || 1.0,
          category: cat.description || 'Admin Configured'
        })));
      } else {
        setVehicleTypesList(getAllVehicleTypes());
      }
    } catch (e) {
      console.warn('Falling back to default vehicle types:', e);
      setVehicleTypesList(getAllVehicleTypes());
    }
  };

  const handleAddCustomType = async (e) => {
    e.preventDefault();
    if (!newTypeName || !newTypeName.trim()) {
      setCustomTypeError('Please enter vehicle type name');
      return;
    }
    const val = newTypeName.trim();
    
    // Save to Database via API so Customer & Admin get it immediately
    try {
      await bookingService.createVehicleCategory({
        name: val,
        description: newTypeCategory,
        capacity_tons: 1.0,
        base_price_per_km: 15.0
      });
    } catch (err) {
      console.warn('Vehicle category API sync notice:', err?.response?.data?.message || err.message);
    }

    // Keep local cache updated as well
    addCustomVehicleType({ value: val, label: val, category: newTypeCategory });

    await fetchAdminVehicleCategories();
    setForm(p => ({ ...p, vehicle_type: val }));
    setNewTypeName('');
    setCustomTypeError('');
    setShowCustomTypeModal(false);
  };

  const handleDeleteCustomType = (val) => {
    deleteCustomVehicleType(val);
    const updated = getAllVehicleTypes();
    setVehicleTypesList(updated);
    if (form.vehicle_type === val) {
      setForm(p => ({ ...p, vehicle_type: '' }));
    }
  };

  // Docs state
  const [docUploading, setDocUploading] = useState({});

  const validateField = (name, value) => {
    let err = '';
    if (name === 'registration_number' && !value.trim()) err = 'Registration number is required.';
    if (name === 'vehicle_type' && !value) err = 'Vehicle type is required.';
    if (name === 'capacity') {
      if (!value) err = 'Capacity is required.';
      else if (isNaN(value) || Number(value) <= 0) err = 'Enter a valid numeric capacity.';
    }
    if (name === 'brand' && !value.trim()) err = 'Brand / Make is required.';
    if (name === 'model' && !value.trim()) err = 'Model is required.';
    
    setErrors(prev => ({ ...prev, [name]: err }));
    return err;
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
    validateField(name, value);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'vehicle_type') {
      const match = vehicleTypesList.find(v => v.value === value);
      setForm(prev => ({ 
        ...prev, 
        [name]: value,
        capacity: match?.capacity ? String(match.capacity) : prev.capacity
      }));
    } else {
      setForm(prev => ({ ...prev, [name]: value }));
    }
    if (touched[name]) validateField(name, value);
  };

  // --- Photo Upload ---
  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setPhotoError('Only JPG, PNG or WEBP images are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('Image must be under 5MB.');
      return;
    }

    setPhotoPreview(URL.createObjectURL(file));
    setUploadingPhoto(true);
    try {
      const res = await fleetService.uploadFile(file);
      if (res.success && res.data?.urls?.[0]) {
        setUploadedPhotoUrl(res.data.urls[0]);
      }
    } catch (err) {
      setPhotoError('Upload failed. Photo will be skipped.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const removePhoto = () => {
    setPhotoPreview(null);
    setUploadedPhotoUrl('');
    setPhotoError('');
    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  // --- Document Upload ---
  const handleDocUpload = async (e, field) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocUploading(p => ({ ...p, [field]: true }));
    try {
      const res = await fleetService.uploadFile(file);
      if (res.success && res.data?.urls?.[0]) {
        setForm(p => ({ ...p, [field]: res.data.urls[0] }));
      }
    } catch (err) {
      console.error('Doc upload failed:', err);
    } finally {
      setDocUploading(p => ({ ...p, [field]: false }));
    }
  };

  // --- Submit ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    
    // Force validation on all fields
    const newTouched = { 
      registration_number: true, 
      vehicle_type: true, 
      capacity: true,
      brand: true,
      model: true,
      year: true
    };
    setTouched(newTouched);
    
    const eReg = validateField('registration_number', form.registration_number);
    const eType = validateField('vehicle_type', form.vehicle_type);
    const eCap = validateField('capacity', form.capacity);
    const eBrand = validateField('brand', form.brand);
    const eModel = validateField('model', form.model);

    if (eReg || eType || eCap || eBrand || eModel) {
      return; // Stop if invalid
    }

    setLoading(true);
    try {
      const payload = {
        ...form,
        capacity: parseFloat(form.capacity),
        year: form.year ? parseInt(form.year) : undefined,
        photo_url: uploadedPhotoUrl || undefined,
      };
      const res = await fleetService.addVehicle(payload);
      if (!res.success) throw new Error(res.message);
      
      setCreatedVehicle(res.data);
      setSuccess(true);
    } catch (err) {
      setServerError(err.response?.data?.message || err.message || 'Unable to save vehicle. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success && createdVehicle) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center py-16 px-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-200 p-8 text-center">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-5 border border-emerald-100">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight mb-2">Vehicle added successfully.</h2>
          <p className="text-sm text-slate-500 font-medium mb-8">
            The vehicle is now registered in your fleet. It will not be eligible for matching until all compliance and driver assignments are met.
          </p>

          <div className="bg-slate-50 rounded-xl p-5 text-left border border-slate-200 mb-8 space-y-4">
            <div className="text-xs text-slate-500 uppercase font-black tracking-wider border-b border-slate-200 pb-2">Vehicle Summary</div>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-slate-600 text-sm font-medium">Registration</span>
                <span className="font-bold text-slate-900 text-sm">{createdVehicle.registration_number}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 text-sm font-medium">Type</span>
                <span className="font-bold text-slate-900 text-sm">{createdVehicle.vehicle_type}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 text-sm font-medium">Capacity</span>
                <span className="font-bold text-slate-900 text-sm">{createdVehicle.capacity} Tons</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-200 border-dashed">
                <span className="text-slate-600 text-sm font-medium">Status</span>
                <div className="px-2.5 py-1 bg-amber-50 text-amber-700 font-bold text-xs rounded-full border border-amber-100">
                  {createdVehicle.status}
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={() => navigate('/fleet-portal/vehicles')}
            className="w-full h-12 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold transition-all shadow-lg shadow-slate-900/20"
          >
            Back to My Fleet
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-slate-50/50 pb-24">
      <div className="max-w-[1200px] w-full mx-auto px-4 py-8">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <button 
              onClick={() => navigate('/fleet-portal/vehicles')}
              className="text-sm font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1.5 mb-3 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to My Fleet
            </button>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Add New Vehicle</h1>
            <p className="text-sm text-slate-500 font-medium mt-1">Register a vehicle to your fleet and make it available for eligible loads.</p>
          </div>
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-full">
            <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wide">Fleet Status: ACTIVE</span>
          </div>
        </div>

        {serverError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm font-semibold text-red-700">{serverError}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Section 1: Details */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                <Truck className="w-4 h-4 text-amber-500" /> Vehicle Information
              </h2>
            </div>
            <div className="p-6 lg:p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Vehicle Type *</label>
                    <button 
                      type="button" 
                      onClick={() => setShowCustomTypeModal(true)}
                      className="text-[11px] font-bold text-amber-600 hover:text-amber-700 underline"
                    >
                      + Add New Type
                    </button>
                  </div>
                  <select 
                    name="vehicle_type" 
                    value={form.vehicle_type} 
                    onChange={handleChange} 
                    onBlur={handleBlur}
                    className={`${selectCls} ${errors.vehicle_type && touched.vehicle_type ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                  >
                    <option value="">Select type</option>
                    {vehicleTypesList.map(t => (
                      <option key={t.value} value={t.value}>
                        {t.label} ({t.category || 'General'})
                      </option>
                    ))}
                  </select>
                  {touched.vehicle_type && <FieldError error={errors.vehicle_type} />}
                </div>

                <div>
                  <label className={labelCls}>Registration Number *</label>
                  <input 
                    name="registration_number" 
                    value={form.registration_number} 
                    onChange={handleChange} 
                    onBlur={handleBlur}
                    placeholder="e.g. GP 12 ABC" 
                    className={`${inputCls} ${errors.registration_number && touched.registration_number ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                  />
                  {touched.registration_number && <FieldError error={errors.registration_number} />}
                </div>

                <div>
                  <label className={labelCls}>Capacity (Tons) *</label>
                  <input 
                    name="capacity" 
                    value={form.capacity} 
                    onChange={handleChange} 
                    onBlur={handleBlur}
                    type="number" 
                    min="0" step="0.1" 
                    placeholder="e.g. 8" 
                    className={`${inputCls} ${errors.capacity && touched.capacity ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                  />
                  {touched.capacity && <FieldError error={errors.capacity} />}
                </div>

                <div>
                  <label className={labelCls}>Brand / Make *</label>
                  <input 
                    name="brand" 
                    value={form.brand} 
                    onChange={handleChange} 
                    onBlur={handleBlur}
                    placeholder="e.g. Scania" 
                    className={`${inputCls} ${errors.brand && touched.brand ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                  />
                  {touched.brand && <FieldError error={errors.brand} />}
                </div>

                <div>
                  <label className={labelCls}>Model *</label>
                  <input 
                    name="model" 
                    value={form.model} 
                    onChange={handleChange} 
                    onBlur={handleBlur}
                    placeholder="e.g. R500" 
                    className={`${inputCls} ${errors.model && touched.model ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                  />
                  {touched.model && <FieldError error={errors.model} />}
                </div>

                <div>
                  <label className={labelCls}>Year (Optional)</label>
                  <select 
                    name="year" 
                    value={form.year} 
                    onChange={handleChange} 
                    onBlur={handleBlur}
                    className={`${selectCls} ${errors.year && touched.year ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                  >
                    <option value="">Select year</option>
                    {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                  {touched.year && <FieldError error={errors.year} />}
                </div>

                <div className="md:col-span-2">
                  <label className={labelCls}>VIN / Chassis Number</label>
                  <input 
                    name="vin" 
                    value={form.vin} 
                    onChange={handleChange} 
                    placeholder="Optional - required for advanced verification" 
                    className={inputCls} 
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={labelCls}>Additional Notes (Optional)</label>
                  <textarea 
                    name="notes" 
                    value={form.notes} 
                    onChange={handleChange} 
                    placeholder="Any extra details about this vehicle, specific features (e.g. tail-lift, tarpaulins)..." 
                    className={textareaCls} 
                  />
                </div>

              </div>
            </div>
          </div>

          {/* Section 2: Photo */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                <Camera className="w-4 h-4 text-amber-500" /> Vehicle Photo
              </h2>
            </div>
            <div className="p-6 lg:p-8">
              {!photoPreview ? (
                <div 
                  onClick={() => photoInputRef.current?.click()}
                  className="flex items-center justify-between p-5 border border-slate-200 rounded-xl hover:border-amber-400 hover:bg-amber-50/50 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center group-hover:bg-amber-100 transition-colors">
                      <Camera className="w-5 h-5 text-slate-400 group-hover:text-amber-500 transition-colors" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">Upload vehicle photo</p>
                      <p className="text-xs text-slate-500 font-medium mt-0.5">JPG, PNG up to allowed size</p>
                    </div>
                  </div>
                  <button type="button" className="text-sm font-bold text-amber-600 px-4 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 transition-colors">Browse</button>
                </div>
              ) : (
                <div className="flex items-center gap-5 p-4 border border-slate-200 rounded-xl bg-slate-50">
                  <div className="w-20 h-20 rounded-lg overflow-hidden border border-slate-200 relative bg-white shadow-sm">
                    <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                    {uploadingPhoto && (
                      <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
                        <div className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-900">Photo Uploaded</p>
                    <p className="text-xs text-emerald-600 font-bold mt-0.5">Ready to save</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => photoInputRef.current?.click()} className="px-3 py-1.5 text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-sm font-bold shadow-sm transition-colors">Replace</button>
                    <button type="button" onClick={removePhoto} className="px-3 py-1.5 text-red-500 bg-red-50 border border-red-100 hover:bg-red-100 rounded-lg text-sm font-bold transition-colors">Remove</button>
                  </div>
                </div>
              )}
              {photoError && <p className="text-xs text-red-500 font-medium flex items-center gap-1 mt-3"><AlertCircle className="w-3.5 h-3.5"/> {photoError}</p>}
              <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} className="hidden" />
            </div>
          </div>

          {/* Section 3: Documents */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 uppercase tracking-wide">
                <FileText className="w-4 h-4 text-amber-500" /> Compliance & Documents
              </h2>
            </div>
            <div className="p-6 lg:p-8 grid grid-cols-1 xl:grid-cols-3 gap-4">
              {[
                { key: 'insurance_document', title: 'Insurance Policy' },
                { key: 'registration_document', title: 'Registration / RC' },
                { key: 'fitness_document', title: 'Fitness Certificate' },
              ].map(doc => (
                <div key={doc.key} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-xl gap-3">
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-slate-800">{doc.title}</span>
                    {form[doc.key] ? (
                      <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 mt-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Uploaded
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-slate-500 mt-1">Status: Not Uploaded</span>
                    )}
                  </div>
                  
                  <label className={`px-5 py-2 text-xs font-bold rounded-lg cursor-pointer transition-colors shadow-sm text-center ${
                    form[doc.key] 
                      ? 'text-slate-700 bg-white border border-slate-200 hover:bg-slate-50' 
                      : 'text-amber-700 bg-amber-50 border border-amber-200 hover:bg-amber-100'
                  }`}>
                    {docUploading[doc.key] ? 'Uploading...' : form[doc.key] ? 'Replace' : 'Upload'}
                    <input 
                      type="file" 
                      accept=".pdf,.jpg,.png" 
                      onChange={e => handleDocUpload(e, doc.key)} 
                      className="hidden" 
                      disabled={docUploading[doc.key]}
                    />
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* Matching Information */}
          <div className="bg-[#0b1320] rounded-2xl p-6 flex gap-4 text-white shadow-md">
            <Info className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-white mb-1.5">How Load Matching Works</h3>
              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                Once your fleet, vehicle and driver are eligible, LoadAfrica automatically searches for the closest suitable transporter based on vehicle capability, availability and current driver location.
              </p>
            </div>
          </div>

          {/* Sticky Bottom Action Bar */}
          <div className="fixed bottom-0 left-0 right-0 lg:left-64 bg-white border-t border-slate-200 p-4 shadow-[0_-10px_15px_-3px_rgba(0,0,0,0.03)] z-20">
            <div className="max-w-[1200px] mx-auto flex gap-3 justify-end px-4">
              <button
                type="button"
                onClick={() => navigate('/fleet-portal/vehicles')}
                className="px-6 py-2.5 text-sm font-bold text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-8 py-2.5 text-sm font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl shadow-md shadow-amber-500/20 disabled:opacity-70 transition-all flex items-center gap-2"
              >
                {loading ? <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" /> : null}
                {loading ? 'Saving...' : 'SAVE VEHICLE'}
              </button>
            </div>
          </div>

        </form>
      </div>

      {/* Custom Vehicle Type Modal */}
      {showCustomTypeModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-100 animate-fadeIn">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Truck className="w-5 h-5 text-amber-500" /> Dynamic Vehicle Types
              </h3>
              <button 
                onClick={() => setShowCustomTypeModal(false)}
                className="p-1.5 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCustomType} className="space-y-4">
              {customTypeError && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-xs font-bold rounded-xl">
                  {customTypeError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Vehicle Type Name *</label>
                <input 
                  type="text" 
                  value={newTypeName}
                  onChange={e => setNewTypeName(e.target.value)}
                  placeholder="e.g. Superlink 34-Ton, Refrigerated Van"
                  className={inputCls}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
                <select 
                  value={newTypeCategory}
                  onChange={e => setNewTypeCategory(e.target.value)}
                  className={selectCls}
                >
                  <option value="Light Vehicles">Light Vehicles</option>
                  <option value="Medium Trucks">Medium Trucks</option>
                  <option value="Heavy Trucks">Heavy Trucks</option>
                  <option value="Specialized">Specialized</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setShowCustomTypeModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-slate-950 bg-amber-500 rounded-xl hover:bg-amber-600 shadow-md shadow-amber-500/20"
                >
                  Add Vehicle Type
                </button>
              </div>
            </form>

            {/* Custom Types List with Delete */}
            {getCustomVehicleTypes().length > 0 && (
              <div className="mt-6 pt-4 border-t border-slate-100 space-y-2">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Custom Created Types</p>
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                  {getCustomVehicleTypes().map(c => (
                    <div key={c.value} className="flex items-center justify-between p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                      <span className="font-bold text-slate-800">{c.label} ({c.category})</span>
                      <button 
                        type="button"
                        onClick={() => handleDeleteCustomType(c.value)}
                        className="text-red-500 hover:text-red-700 text-xs font-bold px-2 py-0.5 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
