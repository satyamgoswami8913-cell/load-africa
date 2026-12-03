import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Camera, Upload, X, CheckCircle2, AlertCircle, User, Truck, ShieldCheck
} from 'lucide-react';
import { fleetService } from '../../services/fleetService';

const inputCls = "w-full h-11 px-4 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 focus:bg-white transition-all";

export default function EditDriver() {
  const { id } = useParams();
  const navigate = useNavigate();
  const photoRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [photoPreview, setPhotoPreview] = useState(null);
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    license: '',
    license_expiry: '',
    national_id: '',
    status: 'ACTIVE',
  });

  const [vehicles, setVehicles] = useState([]);
  const [assignedVehicleId, setAssignedVehicleId] = useState('');

  const fetchDriverAndVehicles = async () => {
    try {
      const [driversRes, vehiclesRes] = await Promise.all([
        fleetService.getDrivers(),
        fleetService.getVehicles()
      ]);

      let currentDriver = null;

      if (driversRes.success) {
        currentDriver = driversRes.data.find(d => d.id === id);
        if (currentDriver) {
          const fullName = `${currentDriver.user?.first_name || ''} ${currentDriver.user?.last_name || ''}`.trim();
          setForm({
            name: fullName,
            email: currentDriver.user?.email || '',
            phone: currentDriver.user?.phone || '',
            license: currentDriver.license || '',
            license_expiry: currentDriver.license_expiry ? currentDriver.license_expiry.split('T')[0] : '',
            national_id: currentDriver.national_id || '',
            status: currentDriver.user?.status || 'ACTIVE',
          });
          setAssignedVehicleId(currentDriver.assigned_vehicle_id || '');
          if (currentDriver.user?.avatar) {
            const src = currentDriver.user.avatar.startsWith('http') ? currentDriver.user.avatar : `http://localhost:5000${currentDriver.user.avatar}`;
            setPhotoPreview(src);
            setUploadedPhotoUrl(currentDriver.user.avatar);
          }
        }
      }

      if (vehiclesRes.success) {
        const eligibleVehicles = vehiclesRes.data.filter(v => {
          if (v.is_deleted) return false;
          const isAssignedToThisDriver = currentDriver && currentDriver.assigned_vehicle_id === v.id;
          const isUnassigned = !v.assigned_drivers || v.assigned_drivers.length === 0;
          return isUnassigned || isAssignedToThisDriver;
        });
        setVehicles(eligibleVehicles);
      }
    } catch (e) {
      setError('Failed to load driver data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDriverAndVehicles(); }, [id]);

  const onChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      return setPhotoError('Only JPG, PNG or WEBP allowed.');
    }
    if (file.size > 5 * 1024 * 1024) return setPhotoError('Image must be under 5MB.');
    setPhotoPreview(URL.createObjectURL(file));
    setUploadingPhoto(true);
    try {
      const res = await fleetService.uploadFile(file);
      if (res.success && res.data?.urls?.[0]) setUploadedPhotoUrl(res.data.urls[0]);
    } catch { setPhotoError('Upload failed.'); }
    finally { setUploadingPhoto(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) {
      setError('Driver name is required.');
      return;
    }
    setSaving(true);

    const nameParts = form.name.trim().split(' ');
    const first_name = nameParts[0] || '';
    const last_name = nameParts.slice(1).join(' ') || '';

    try {
      const payload = {
        first_name,
        last_name,
        email: form.email,
        phone: form.phone,
        license: form.license,
        license_expiry: form.license_expiry,
        national_id: form.national_id,
        status: form.status,
        avatar: uploadedPhotoUrl || undefined,
        assigned_vehicle_id: assignedVehicleId || null,
      };
      const res = await fleetService.updateDriver(id, payload);
      if (!res.success) throw new Error(res.message);
      setSuccess(true);
      setTimeout(() => navigate('/fleet-portal/drivers'), 1500);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="min-h-full bg-slate-50/50 pb-24 text-left">
      <div className="max-w-[1000px] w-full mx-auto px-4 py-8 space-y-6">
        
        {/* Header */}
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/fleet-portal/drivers')}
            className="p-2 hover:bg-white rounded-xl border border-transparent hover:border-slate-200 transition-all cursor-pointer">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Edit Driver</h1>
            <p className="text-xs text-slate-500 font-semibold mt-0.5">{form.name}</p>
          </div>
        </div>

        {success && (
          <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
            <p className="text-sm font-bold text-emerald-800">Driver updated successfully! Redirecting…</p>
          </div>
        )}
        {error && (
          <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-100 rounded-2xl">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm font-medium text-red-700">{error}</p>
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
                    <button type="button" onClick={() => { setPhotoPreview(null); setUploadedPhotoUrl(''); }}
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

          {/* Necessary Details */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 uppercase tracking-wide">
              <User className="w-4 h-4 text-amber-500" /> Driver Details
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-bold text-slate-700">Driver Full Name <span className="text-red-500">*</span></label>
                <input 
                  name="name" 
                  value={form.name} 
                  onChange={onChange} 
                  placeholder="e.g. Deepu Sharma"
                  required 
                  className={inputCls} 
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Email Address <span className="text-red-500">*</span></label>
                <input 
                  name="email" 
                  type="email" 
                  value={form.email} 
                  onChange={onChange} 
                  placeholder="e.g. driver@domain.com"
                  required 
                  className={inputCls} 
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Phone Number <span className="text-red-500">*</span></label>
                <input 
                  name="phone" 
                  value={form.phone} 
                  onChange={onChange} 
                  placeholder="e.g. +27 82 123 4567"
                  required 
                  className={inputCls} 
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">National ID / Passport</label>
                <input 
                  name="national_id" 
                  value={form.national_id} 
                  onChange={onChange} 
                  placeholder="e.g. 9501015009087"
                  className={inputCls} 
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Account Status</label>
                <select name="status" value={form.status} onChange={onChange} className={inputCls + ' cursor-pointer'}>
                  <option value="ACTIVE">Active (Can accept trips)</option>
                  <option value="PENDING">Pending Review</option>
                  <option value="SUSPENDED">Suspended</option>
                </select>
              </div>
            </div>
          </section>

          {/* License Information */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 uppercase tracking-wide">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Driving License
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">License Number <span className="text-red-500">*</span></label>
                <input 
                  name="license" 
                  value={form.license} 
                  onChange={onChange} 
                  placeholder="e.g. LIC-998822"
                  required 
                  className={inputCls} 
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">License Expiry Date</label>
                <input 
                  name="license_expiry" 
                  type="date" 
                  value={form.license_expiry} 
                  onChange={onChange} 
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
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">Assign Fleet Vehicle <span className="text-red-500">*</span></label>
                  <select 
                    value={assignedVehicleId} 
                    onChange={e => setAssignedVehicleId(e.target.value)} 
                    className={inputCls + ' cursor-pointer'}
                  >
                    <option value="">Select vehicle... (Unassigned)</option>
                    {vehicles.map(v => (
                      <option key={v.id} value={v.id}>
                        {v.vehicle_type || 'Truck'}{v.brand ? ` - ${v.brand} ${v.model || ''}` : ''} • {v.registration_number} {v.capacity ? `(${v.capacity} Tons)` : ''}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-400 font-medium mt-1.5">Drivers must have an assigned vehicle to receive matching load dispatches.</p>
                </div>
              ) : (
                <div className="text-center p-6 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50">
                  <p className="text-xs font-bold text-slate-700">No vehicles available in your fleet.</p>
                </div>
              )}
            </div>
          </section>

          {/* Sticky Bottom Action Bar */}
          <div className="fixed bottom-0 left-0 right-0 lg:left-64 bg-white border-t border-slate-200 p-4 shadow-[0_-10px_15px_-3px_rgba(0,0,0,0.03)] z-20">
            <div className="max-w-[1000px] mx-auto flex gap-3 justify-end px-4">
              <button
                type="button"
                onClick={() => navigate('/fleet-portal/drivers')}
                className="px-6 py-2.5 text-xs font-bold text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || success}
                className="px-8 py-2.5 text-xs font-black bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl shadow-md shadow-amber-500/20 disabled:opacity-70 transition-all flex items-center gap-2 cursor-pointer"
              >
                {saving ? <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" /> : null}
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
