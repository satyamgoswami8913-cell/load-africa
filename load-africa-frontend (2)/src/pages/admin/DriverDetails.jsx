import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, User, Phone, Mail, Activity, Calendar, Truck, FileText,
  CreditCard, RefreshCw, ZoomIn, ZoomOut, RotateCw, Download, Check, X,
  AlertTriangle, Shield, CheckCircle2, ListFilter, UserPlus, Clock, PauseCircle,
  Building, CheckCircle, XCircle, AlertCircle
} from 'lucide-react';
import { adminService } from '../../services/adminService';

const DOCUMENT_LABELS = {
  govt_id: 'Government ID / Passport',
  license_front: 'Driver License (Front)',
  license_back: 'Driver License (Back)',
  profile_photo: 'Profile Photo',
  selfie: 'Selfie Verification',
  proof_of_address: 'Proof of Address',
  police_clearance: 'Police Clearance Certificate',
  medical_certificate: 'Medical Certificate',
  vehicle_registration: 'Vehicle Registration Document'
};

export default function DriverDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [fleetOwners, setFleetOwners] = useState([]);
  const [selectedFleetId, setSelectedFleetId] = useState('');

  // Modals / Action Prompts
  const [suspensionModalOpen, setSuspensionModalOpen] = useState(false);
  const [suspensionReason, setSuspensionReason] = useState('');

  // Document Viewer settings
  const [activeDocKey, setActiveDocKey] = useState('govt_id');
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  const fetchDriverDetails = async () => {
    try {
      setLoading(true);
      const res = await adminService.getUserById(id);
      if (res.success) {
        setUser(res.data);
        if (res.data?.driver?.fleet_owner_id) {
          setSelectedFleetId(res.data.driver.fleet_owner_id);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchFleets = async () => {
    try {
      const res = await adminService.getApprovedFleetOwners();
      if (res.success && res.data) {
        setFleetOwners(res.data);
      }
    } catch (err) {
      console.warn('Could not load fleet owners:', err);
    }
  };

  useEffect(() => {
    fetchDriverDetails();
    fetchFleets();
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-slate-500 gap-3 font-semibold text-xs uppercase tracking-wider">
        <RefreshCw className="h-6 w-6 animate-spin text-amber-500" /> Loading driver verification files...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-12 text-slate-500 font-bold text-sm">
        Driver profile records not found.
      </div>
    );
  }

  const driver = user.driver || {};
  const profile = driver.profile || {};
  const photos = driver.photos || {};
  const docs = driver.documents_relation || {};
  const allDocs = { 
    ...docs, 
    profile_photo: photos?.profile_photo || user.avatar, 
    selfie: photos?.selfie 
  };
  const approval = driver.approval || {};
  const statusHistory = driver.status_history || [];

  // Helper to safely format document URLs (handles Cloudinary, S3, or relative uploads)
  const getDocUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const baseServerUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace('/api/v1', '');
    return `${baseServerUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  // Document Viewer Handlers
  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.2, 3));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.2, 0.5));
  const handleRotate = () => setRotation(prev => (prev + 90) % 360);

  const handleDownloadActiveDoc = () => {
    const fileUrl = allDocs[activeDocKey];
    if (fileUrl) {
      window.open(getDocUrl(fileUrl), '_blank');
    }
  };

  // Approval Handlers for Admin
  const handleApprove = async () => {
    const confirm = window.confirm(`Approve and activate driver profile for ${user.first_name || 'this driver'}?`);
    if (!confirm) return;
    try {
      setActionLoading(true);
      const res = await adminService.approveDriverProfile(user.id);
      if (res.success) {
        alert("Driver profile approved and activated successfully!");
        fetchDriverDetails();
      } else {
        alert(res.message || "Failed to approve driver.");
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    const reason = prompt("Enter reason for rejecting this driver application:");
    if (reason === null) return;
    try {
      setActionLoading(true);
      const res = await adminService.rejectDriverProfile(user.id, reason);
      if (res.success) {
        alert("Driver application rejected.");
        fetchDriverDetails();
      } else {
        alert(res.message || "Failed to reject application.");
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignFleet = async () => {
    if (!selectedFleetId) {
      alert("Please select a Fleet Owner.");
      return;
    }
    try {
      setActionLoading(true);
      const res = await adminService.assignDriverFleet(user.id, selectedFleetId);
      if (res.success) {
        alert("Driver successfully assigned to fleet!");
        fetchDriverDetails();
      } else {
        alert(res.message || "Failed to assign fleet.");
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSuspendSubmit = async () => {
    if (!suspensionReason) {
      alert("Please enter a suspension reason.");
      return;
    }
    try {
      setActionLoading(true);
      const res = await adminService.suspendDriverProfile(user.id, suspensionReason);
      if (res.success) {
        alert("Driver profile suspended successfully.");
        setSuspensionModalOpen(false);
        setSuspensionReason('');
        fetchDriverDetails();
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReactivate = async () => {
    const confirm = window.confirm("Reactivate this driver account?");
    if (!confirm) return;
    try {
      setActionLoading(true);
      const res = await adminService.approveDriverProfile(user.id);
      if (res.success) {
        alert("Driver profile reactivated successfully.");
        fetchDriverDetails();
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header breadcrumb & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 text-slate-650" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Driver Profile Monitoring</h1>
            <p className="text-sm font-semibold text-slate-500">Monitor compliance, review submitted documents, and manage account approval.</p>
          </div>
        </div>

        {/* Quick Decision Buttons for Admin when PENDING */}
        {user.status === 'PENDING' && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleReject}
              disabled={actionLoading}
              className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-black text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              <X className="w-4 h-4" /> Reject
            </button>
            <button
              onClick={handleApprove}
              disabled={actionLoading}
              className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-md shadow-emerald-600/20 cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              <Check className="w-4 h-4" /> Approve & Activate Driver
            </button>
          </div>
        )}
      </div>

      {/* Main Grid: Profile Details Card + Document Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Profile Summary Card */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* Driver Avatar Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm text-center relative overflow-hidden">
            {/* Status bar */}
            <div className={`absolute top-0 left-0 right-0 h-1.5 ${
              user.status === 'ACTIVE' ? 'bg-emerald-500' :
              user.status === 'PENDING' ? 'bg-amber-500' :
              user.status === 'SUSPENDED' ? 'bg-orange-500' : 'bg-red-500'
            }`} />

            <div className="mx-auto h-24 w-24 rounded-full border-2 border-slate-200 overflow-hidden bg-slate-100 shadow-inner relative group">
              {user.avatar ? (
                <img src={getDocUrl(user.avatar)} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-slate-400 font-bold text-xs uppercase">No Photo</div>
              )}
            </div>

            <div className="mt-4">
              <h3 className="text-lg font-black text-slate-900 leading-tight">{user.first_name} {user.last_name || ''}</h3>
              <p className="text-[10px] font-black uppercase text-slate-400 mt-1 tracking-wider">Fleet Driver</p>
              {driver.fleet_owner ? (
                <p className="text-xs text-amber-700 font-bold mt-1 flex items-center justify-center gap-1">
                  <Building className="w-3.5 h-3.5" />
                  <span>Fleet: {driver.fleet_owner.company_name}</span>
                </p>
              ) : (
                <p className="text-xs text-red-600 font-bold mt-1 flex items-center justify-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Unassigned to Fleet</span>
                </p>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-2 text-left">
              <div className="p-2 bg-slate-50 rounded-xl">
                <span className="block text-[9px] font-black text-slate-400 uppercase tracking-wide">Status</span>
                <span className={`text-xs font-black uppercase tracking-tight ${
                  user.status === 'ACTIVE' ? 'text-emerald-700' :
                  user.status === 'PENDING' ? 'text-amber-700' : 'text-red-700'
                }`}>
                  {user.status}
                </span>
              </div>
              <div className="p-2 bg-slate-50 rounded-xl">
                <span className="block text-[9px] font-black text-slate-400 uppercase tracking-wide">License Expiry</span>
                <span className="text-xs font-bold text-slate-800">
                  {driver.license_expiry ? new Date(driver.license_expiry).toLocaleDateString() : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Fleet Affiliation & Assignment Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-3">
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Building className="h-4 w-4 text-amber-500" /> Fleet Affiliation Management
            </h4>

            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Assigned Fleet Company</label>
              <select
                value={selectedFleetId}
                onChange={e => setSelectedFleetId(e.target.value)}
                className="w-full text-xs font-bold rounded-xl border border-slate-200 p-2.5 bg-slate-50 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-500"
              >
                <option value="">-- Select Fleet Owner --</option>
                {fleetOwners.map(f => (
                  <option key={f.id} value={f.id}>{f.company_name || f.name} ({f.user?.email || f.email})</option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleAssignFleet}
                disabled={actionLoading || !selectedFleetId}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-black text-xs uppercase rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Check className="w-3.5 h-3.5" /> Save Fleet Link
              </button>
            </div>
          </div>

          {/* Compliance & Oversight Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-3">
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Shield className="h-4 w-4 text-amber-500" /> Compliance Oversight
            </h4>

            {user.status === 'PENDING' && (
              <div className="space-y-2">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 font-semibold leading-relaxed">
                  ⚠️ Verification Pending: Please inspect submitted ID and License documents on the right before approving.
                </div>
                <button
                  onClick={handleApprove}
                  disabled={actionLoading}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-xs uppercase tracking-wide rounded-xl shadow-sm cursor-pointer transition-colors flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4" /> Approve & Activate Driver
                </button>
                <button
                  onClick={handleReject}
                  disabled={actionLoading}
                  className="w-full py-2.5 bg-red-50 hover:bg-red-100 disabled:opacity-50 text-red-700 border border-red-200 font-bold text-xs uppercase tracking-wide rounded-xl cursor-pointer transition-colors flex items-center justify-center gap-2"
                >
                  <X className="w-4 h-4" /> Reject Driver Application
                </button>
              </div>
            )}

            {user.status === 'ACTIVE' && (
              <button
                onClick={() => setSuspensionModalOpen(true)}
                disabled={actionLoading}
                className="w-full py-2.5 bg-orange-50 hover:bg-orange-100 disabled:opacity-50 text-orange-700 border border-orange-200 font-bold text-xs uppercase tracking-wide rounded-xl cursor-pointer transition-colors flex items-center justify-center gap-2"
              >
                <PauseCircle className="w-4 h-4" /> Suspend Driver Account
              </button>
            )}

            {user.status === 'SUSPENDED' && (
              <button
                onClick={handleReactivate}
                disabled={actionLoading}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-xs uppercase tracking-wide rounded-xl shadow-sm cursor-pointer transition-colors flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" /> Reactivate Driver Profile
              </button>
            )}

            {user.status === 'REJECTED' && (
              <div className="space-y-2">
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold">
                  ❌ Application Rejected: {approval.rejection_reason || 'Documents failed compliance check.'}
                </div>
                <button
                  onClick={handleApprove}
                  disabled={actionLoading}
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase rounded-xl cursor-pointer"
                >
                  Re-evaluate & Approve
                </button>
              </div>
            )}
            
            {approval.suspension_reason && user.status === 'SUSPENDED' && (
              <div className="p-3 bg-orange-50 border border-orange-200 rounded-xl text-xs text-orange-700">
                <span className="font-bold">Suspension Reason:</span> {approval.suspension_reason}
              </div>
            )}
          </div>

        </div>

        {/* Right Side: Document Review Section */}
        <div className="lg:col-span-2 space-y-6">
          
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden flex flex-col md:flex-row h-[550px]">
            
            {/* Sidebar list of documents */}
            <div className="w-full md:w-64 border-r border-slate-100 bg-slate-50/50 flex flex-col shrink-0">
              <div className="p-4 border-b border-slate-100 bg-slate-100/50 text-[10px] font-black text-slate-500 uppercase tracking-wider">
                Submitted Documents
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {Object.entries(DOCUMENT_LABELS).map(([key, label]) => {
                  const url = allDocs[key];
                  const isUploaded = Boolean(url);
                  return (
                    <button
                      key={key}
                      onClick={() => { setActiveDocKey(key); setZoom(1); setRotation(0); }}
                      className={`w-full text-left p-2.5 rounded-xl text-xs font-semibold flex items-center justify-between transition-all select-none cursor-pointer ${
                        activeDocKey === key
                          ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span className="truncate pr-2">{label}</span>
                      <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${isUploaded ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Document display screen with Zoom/Rotate */}
            <div className="flex-1 flex flex-col bg-slate-900 relative">
              {allDocs[activeDocKey] ? (
                <>
                  {/* Toolbar */}
                  <div className="absolute top-4 right-4 z-10 flex gap-2">
                    <button onClick={handleZoomIn} className="p-2 bg-slate-800/80 hover:bg-slate-800 text-white rounded-lg backdrop-blur cursor-pointer" title="Zoom In"><ZoomIn className="h-4 w-4" /></button>
                    <button onClick={handleZoomOut} className="p-2 bg-slate-800/80 hover:bg-slate-800 text-white rounded-lg backdrop-blur cursor-pointer" title="Zoom Out"><ZoomOut className="h-4 w-4" /></button>
                    <button onClick={handleRotate} className="p-2 bg-slate-800/80 hover:bg-slate-800 text-white rounded-lg backdrop-blur cursor-pointer" title="Rotate"><RotateCw className="h-4 w-4" /></button>
                    <button onClick={handleDownloadActiveDoc} className="p-2 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg shadow font-black cursor-pointer" title="Download Document"><Download className="h-4 w-4" /></button>
                  </div>

                  {/* Viewer frame */}
                  <div className="flex-1 overflow-auto flex items-center justify-center p-6">
                    {allDocs[activeDocKey].toLowerCase().endsWith('.pdf') ? (
                      <div className="text-center text-slate-300 font-bold space-y-3">
                        <FileText className="h-12 w-12 mx-auto text-slate-400 animate-pulse" />
                        <p className="text-xs">PDF Document uploaded. Click the button to view/download.</p>
                        <button
                          onClick={handleDownloadActiveDoc}
                          className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs uppercase rounded-lg shadow-md cursor-pointer"
                        >
                          Open PDF In New Tab
                        </button>
                      </div>
                    ) : (
                      <img
                        src={getDocUrl(allDocs[activeDocKey])}
                        alt="Doc preview"
                        className="max-w-full max-h-full object-contain transition-all shadow-xl rounded-md"
                        style={{
                          transform: `scale(${zoom}) rotate(${rotation}deg)`
                        }}
                      />
                    )}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-slate-500 text-xs font-bold gap-2">
                  <AlertTriangle className="h-8 w-8 text-slate-600" />
                  <span>Document has not been uploaded by this driver yet.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Additional Driver info panel & status history */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
        {/* Personal details info board */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3 flex items-center gap-1.5">
            <User className="h-4 w-4 text-slate-500" /> Personal Profile Details
          </h3>

          <div className="grid grid-cols-2 gap-4 text-xs font-semibold text-slate-700 text-left">
            <div>
              <span className="block text-[10px] font-black text-slate-400 uppercase tracking-wide">Full Name</span>
              <span className="text-slate-900 font-bold">{user.first_name} {user.last_name || ''}</span>
            </div>
            <div>
              <span className="block text-[10px] font-black text-slate-400 uppercase tracking-wide">Email Address</span>
              <span className="text-slate-900 font-bold">{user.email}</span>
            </div>
            <div>
              <span className="block text-[10px] font-black text-slate-400 uppercase tracking-wide">Phone Number</span>
              <span className="text-slate-900 font-bold">{user.phone || 'N/A'}</span>
            </div>
            <div>
              <span className="block text-[10px] font-black text-slate-400 uppercase tracking-wide">National ID / Passport</span>
              <span className="text-slate-900 font-bold">{driver.national_id || driver.id_document || 'N/A'}</span>
            </div>
            <div>
              <span className="block text-[10px] font-black text-slate-400 uppercase tracking-wide">Driving License Number</span>
              <span className="text-slate-900 font-bold">{driver.license || 'N/A'}</span>
            </div>
            <div>
              <span className="block text-[10px] font-black text-slate-400 uppercase tracking-wide">Associated Fleet</span>
              <span className="text-amber-700 font-bold">{driver.fleet_owner?.company_name || 'Unassigned'}</span>
            </div>
            <div className="col-span-2">
              <span className="block text-[10px] font-black text-slate-400 uppercase tracking-wide">Residential Base Address</span>
              <span className="text-slate-900 font-bold">{profile.address || driver.address || 'N/A'}</span>
            </div>
          </div>
        </div>

        {/* Audit Log status history timeline */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3 flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-slate-500" /> Status Change Audit Logs
          </h3>

          <div className="space-y-3">
            {statusHistory.length === 0 ? (
              <p className="text-xs text-slate-400 font-medium">No previous status change history recorded.</p>
            ) : (
              statusHistory.map((hist, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl text-xs">
                  <span className={`h-2.5 w-2.5 rounded-full mt-1 shrink-0 ${
                    hist.new_status === 'ACTIVE' || hist.new_status === 'APPROVED' ? 'bg-emerald-500' :
                    hist.new_status === 'PENDING' ? 'bg-amber-500' : 'bg-red-500'
                  }`} />
                  <div>
                    <p className="font-bold text-slate-900">
                      Status changed to <span className="uppercase">{hist.new_status}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{hist.change_reason || 'Status update'}</p>
                    <p className="text-[10px] text-slate-400 mt-1">{new Date(hist.created_at).toLocaleString()}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
