import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, X, CheckCircle2, AlertCircle, User, ShieldCheck, Lock, Truck, Upload } from 'lucide-react';
import { fleetService } from '../../services/fleetService';

const inputCls = "w-full h-11 px-4 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 focus:bg-white transition-all";
const selectCls = `${inputCls} cursor-pointer`;
const labelCls = "block text-xs font-bold text-slate-700 mb-1.5";

const FieldError = ({ error }) => {
  if (!error) return null;
  return <p className="text-xs text-red-500 font-medium mt-1">{error}</p>;
};

export default function AddDriver() {
  const navigate = useNavigate();
  const photoRef = useRef(null);
  
  const [fleetProfile, setFleetProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const [createdDriver, setCreatedDriver] = useState(null);

  // Form state
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    license: '',
    license_expiry: '',
    national_id: '',
    status: 'ACTIVE'
  });

  // Validation state
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Photo state
  const [photoPreview, setPhotoPreview] = useState(null);
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');

  // Vehicles state
  const [vehicles, setVehicles] = useState([]);
  const [assignedVehicleId, setAssignedVehicleId] = useState('');

  useEffect(() => {
    const fetchProfileAndVehicles = async () => {
      try {
        const [profileRes, vehiclesRes] = await Promise.all([
          fleetService.getProfile(),
          fleetService.getVehicles()
        ]);
        if (profileRes.success && profileRes.data) {
          setFleetProfile(profileRes.data);
        }
        if (vehiclesRes.success && vehiclesRes.data) {
          const eligibleVehicles = vehiclesRes.data.filter(v => 
            !v.is_deleted && 
            (!v.assigned_drivers || v.assigned_drivers.length === 0)
          );
          setVehicles(eligibleVehicles);
        }
      } catch (err) {
        console.error('Failed to load fleet context');
      }
    };
    fetchProfileAndVehicles();
  }, []);

  const validateField = (name, value) => {
    let err = '';
    if (name === 'name' && !value.trim()) err = 'Driver Full Name is required.';
    if (name === 'email') {
      if (!value.trim()) err = 'Email Address is required.';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) err = 'Invalid email address.';
    }
    if (name === 'phone' && !value.trim()) err = 'Phone Number is required.';
    if (name === 'password') {
      if (!value) err = 'Password is required.';
      else if (value.length < 6) err = 'Password must be at least 6 characters.';
    }
    if (name === 'license' && !value.trim()) err = 'License Number is required.';
    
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
    setForm(prev => ({ ...prev, [name]: value }));
    if (touched[name]) validateField(name, value);
  };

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
    if (photoRef.current) photoRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const errName = validateField('name', form.name);
    const errEmail = validateField('email', form.email);
    const errPhone = validateField('phone', form.phone);
    const errPass = validateField('password', form.password);
    const errLic = validateField('license', form.license);

    setTouched({
      name: true,
      email: true,
      phone: true,
      password: true,
      license: true,
    });

    if (errName || errEmail || errPhone || errPass || errLic) {
      setServerError('Please fix the errors before submitting.');
      return;
    }

    setLoading(true);

    const nameParts = form.name.trim().split(' ');
    const first_name = nameParts[0] || '';
    const last_name = nameParts.slice(1).join(' ') || '';

    try {
      const payload = {
        first_name,
        last_name,
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        license: form.license.trim(),
        license_expiry: form.license_expiry || null,
        national_id: form.national_id.trim() || null,
        status: form.status,
        avatar: uploadedPhotoUrl || undefined,
        assigned_vehicle_id: assignedVehicleId || undefined
      };

      const res = await fleetService.addDriver(payload);
      if (res.success) {
        setCreatedDriver({
          ...res.data,
          name: form.name,
          email: form.email,
          phone: form.phone,
          license: form.license,
          avatar: uploadedPhotoUrl
        });
      } else {
        setServerError(res.message || 'Failed to register driver.');
      }
    } catch (err) {
      setServerError(err.response?.data?.message || err.message || 'Error occurred while saving driver.');
    } finally {
      setLoading(false);
    }
  };

  if (createdDriver) {
    return (
      <div className="min-h-full bg-slate-50/50 flex items-center justify-center p-4 py-16 text-left">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-black text-slate-900">Driver Added Successfully!</h2>
            <p className="text-xs text-slate-500 font-semibold">
              The driver account is now active and ready for assignments.
            </p>
          </div>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-slate-500 font-medium">Name</span>
              <span className="font-bold text-slate-900">{createdDriver.name}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500 font-medium">Email</span>
              <span className="font-bold text-slate-900">{createdDriver.email}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500 font-medium">License</span>
              <span className="font-bold text-slate-900">{createdDriver.license}</span>
            </div>
          </div>

          <button
            onClick={() => navigate('/fleet-portal/drivers')}
            className="w-full h-11 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black transition-all shadow-md cursor-pointer"
          >
            Back to Drivers List
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-slate-50/50 pb-24 text-left">
      <div className="max-w-[1000px] w-full mx-auto px-4 py-8 space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <button 
              onClick={() => navigate('/fleet-portal/drivers')}
              className="text-xs font-bold text-slate-500 hover:text-slate-900 flex items-center gap-1.5 mb-2 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Drivers
            </button>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Add New Driver</h1>
            <p className="text-xs text-slate-500 font-semibold mt-0.5">Register a driver into your fleet for load dispatches.</p>
          </div>
          <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 bg-white border border-slate-200 rounded-full shadow-sm text-xs font-bold text-slate-700">
            <Lock className="w-3.5 h-3.5 text-amber-500" /> {fleetProfile ? fleetProfile.company_name || 'Fleet' : 'Your Fleet'}
          </div>
        </div>

        {serverError && (
          <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs font-bold text-red-700">{serverError}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Photo */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 uppercase tracking-wide">
              <Camera className="w-4 h-4 text-amber-500" /> Driver Photo
              <span className="text-[10px] font-bold text-slate-400 normal-case">(Optional)</span>
            </h2>
            <div className="flex items-center gap-5">
              <div className="relative w-20 h-20 rounded-full overflow-hidden bg-slate-100 border-2 border-slate-200 flex-shrink-0">
                {photoPreview
                  ? <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                  : <div className="w-full h-full flex items-center justify-center">
                      <User className="w-8 h-8 text-slate-300" />
                    </div>
                }
                {uploadingPhoto && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-full">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <button type="button" onClick={() => photoRef.current?.click()}
                    className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-xl border border-amber-200 transition-colors cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> {photoPreview ? 'Replace Photo' : 'Upload Photo'}
                  </button>
                  {photoPreview && (
                    <button type="button" onClick={removePhoto}
                      className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl border border-rose-200 transition-colors cursor-pointer">
                      <X className="w-3.5 h-3.5" /> Remove
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-slate-400 font-medium">JPG, PNG or WEBP · Max 5MB</p>
                {photoError && <p className="text-xs text-red-500">{photoError}</p>}
              </div>
              <input ref={photoRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} className="hidden" />
            </div>
          </section>

          {/* Personal Information */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 uppercase tracking-wide">
              <User className="w-4 h-4 text-amber-500" /> Driver Information
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
              <div className="space-y-1.5 md:col-span-2">
                <label className={labelCls}>Driver Full Name <span className="text-red-500">*</span></label>
                <input 
                  name="name" 
                  value={form.name} 
                  onChange={handleChange} 
                  onBlur={handleBlur}
                  placeholder="e.g. Sipho Zuma" 
                  className={`${inputCls} ${errors.name && touched.name ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                />
                {touched.name && <FieldError error={errors.name} />}
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Email Address <span className="text-red-500">*</span></label>
                <input 
                  type="email"
                  name="email" 
                  value={form.email} 
                  onChange={handleChange} 
                  onBlur={handleBlur}
                  placeholder="driver@domain.com" 
                  className={`${inputCls} ${errors.email && touched.email ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                />
                {touched.email && <FieldError error={errors.email} />}
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Phone Number <span className="text-red-500">*</span></label>
                <input 
                  name="phone" 
                  value={form.phone} 
                  onChange={handleChange} 
                  onBlur={handleBlur}
                  placeholder="e.g. +27 82 123 4567" 
                  className={`${inputCls} ${errors.phone && touched.phone ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                />
                {touched.phone && <FieldError error={errors.phone} />}
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Initial Password <span className="text-red-500">*</span></label>
                <input 
                  type="password"
                  name="password" 
                  value={form.password} 
                  onChange={handleChange} 
                  onBlur={handleBlur}
                  placeholder="Min. 6 characters" 
                  className={`${inputCls} ${errors.password && touched.password ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                />
                {touched.password && <FieldError error={errors.password} />}
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>National ID / Passport Number</label>
                <input 
                  name="national_id" 
                  value={form.national_id} 
                  onChange={handleChange} 
                  placeholder="e.g. 9501015009087" 
                  className={inputCls}
                />
              </div>
            </div>
          </section>

          {/* License */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 uppercase tracking-wide">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Driving License
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
              <div className="space-y-1.5">
                <label className={labelCls}>License Number <span className="text-red-500">*</span></label>
                <input 
                  name="license" 
                  value={form.license} 
                  onChange={handleChange} 
                  onBlur={handleBlur}
                  placeholder="e.g. LIC-998822" 
                  className={`${inputCls} ${errors.license && touched.license ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                />
                {touched.license && <FieldError error={errors.license} />}
              </div>
              <div className="space-y-1.5">
                <label className={labelCls}>License Expiry Date</label>
                <input 
                  name="license_expiry" 
                  type="date"
                  value={form.license_expiry} 
                  onChange={handleChange} 
                  className={inputCls}
                />
              </div>
            </div>
          </section>

          {/* Vehicle Assignment */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 uppercase tracking-wide">
              <Truck className="w-4 h-4 text-amber-500" /> Vehicle Assignment
            </h2>
            <div className="space-y-3">
              {vehicles.length > 0 ? (
                <div>
                  <label className={labelCls}>Assign Fleet Vehicle</label>
                  <select 
                    value={assignedVehicleId} 
                    onChange={e => setAssignedVehicleId(e.target.value)} 
                    className={selectCls}
                  >
                    <option value="">Select vehicle... (Can assign later)</option>
                    {vehicles.map(v => (
                      <option key={v.id} value={v.id}>
                        {v.vehicle_type || 'Truck'}{v.brand ? ` - ${v.brand} ${v.model || ''}` : ''} • {v.registration_number} {v.capacity ? `(${v.capacity} Tons)` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="text-center p-6 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50">
                  <p className="text-xs font-bold text-slate-700">No unassigned vehicles available in your fleet.</p>
                </div>
              )}
            </div>
          </section>

          {/* Submit */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => navigate('/fleet-portal/drivers')}
              className="px-6 py-2.5 text-xs font-bold text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-2.5 text-xs font-black bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl shadow-md shadow-amber-500/20 disabled:opacity-70 transition-all flex items-center gap-2 cursor-pointer"
            >
              {loading ? <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" /> : null}
              {loading ? 'Saving Driver...' : 'Add Driver to Fleet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
