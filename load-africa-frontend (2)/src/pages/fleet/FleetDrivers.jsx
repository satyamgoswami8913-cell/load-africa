import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, Search, ShieldAlert, Trash2, Edit2, CheckCircle2, Mail, Phone, 
  AlertCircle, Clock, FileText, UserCheck, ShieldCheck, ExternalLink, XCircle, Truck
} from 'lucide-react';
import { Modal, Button, Input } from '../../components/ui';
import { fleetService } from '../../services/fleetService';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:5000';

export default function FleetDrivers() {
  const navigate = useNavigate();
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('active'); // 'active' | 'pending'
  const [processingId, setProcessingId] = useState(null);

  const [actionModal, setActionModal] = useState({ open: false, driver: null, action: '' });
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    fetchDrivers();
  }, []);

  const fetchDrivers = async () => {
    try {
      setLoadError('');
      const data = await fleetService.getDrivers();
      if (data.success) {
        setDrivers(data.data || []);
      } else {
        setLoadError(data.message || 'Failed to load drivers.');
      }
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        setLoadError('You do not have Fleet Owner access. Please log in with a Fleet Owner account.');
      } else {
        setLoadError(err?.response?.data?.message || 'Failed to load drivers. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Separate Active vs Pending Driver Requests
  const isPending = (d) => {
    const uStatus = d.user?.status;
    const dStatus = d.status;
    return uStatus === 'PENDING' || dStatus === 'REGISTERED' || (dStatus === 'INACTIVE' && uStatus !== 'ACTIVE' && uStatus !== 'SUSPENDED');
  };

  const pendingDrivers = drivers.filter(isPending);
  const activeDrivers = drivers.filter(d => !isPending(d));

  const currentList = activeTab === 'pending' ? pendingDrivers : activeDrivers;

  const filteredDrivers = currentList.filter(d =>
    d.user?.first_name?.toLowerCase().includes(search.toLowerCase()) ||
    d.user?.last_name?.toLowerCase().includes(search.toLowerCase()) ||
    d.user?.email?.toLowerCase().includes(search.toLowerCase()) ||
    d.user?.phone?.toLowerCase().includes(search.toLowerCase()) ||
    d.license?.toLowerCase().includes(search.toLowerCase())
  );

  const handleApproveDriver = async (driverId) => {
    setProcessingId(driverId);
    try {
      const res = await fleetService.updateDriverStatus(driverId, 'ACTIVE');
      if (res.success) {
        await fetchDrivers();
      } else {
        alert(res.message || 'Failed to approve driver');
      }
    } catch (err) {
      alert(err.message || 'Error approving driver');
    } finally {
      setProcessingId(null);
    }
  };

  const handleAction = async () => {
    setActionError('');
    const { driver, action } = actionModal;

    try {
      if (action === 'delete') {
        const data = await fleetService.deleteDriver(driver.id);
        if (!data.success) throw new Error(data.message);
      } else if (action === 'suspend' || action === 'activate') {
        const newStatus = action === 'suspend' ? 'SUSPENDED' : 'ACTIVE';
        const data = await fleetService.updateDriverStatus(driver.id, newStatus);
        if (!data.success) throw new Error(data.message);
      }

      setActionModal({ open: false, driver: null, action: '' });
      fetchDrivers();
    } catch (err) {
      setActionError(err.message || 'Action failed');
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500 font-medium">Loading drivers...</div>;

  if (loadError) return (
    <div className="p-8 flex flex-col items-center justify-center gap-4 text-center">
      <AlertCircle className="h-12 w-12 text-red-400" />
      <h2 className="text-lg font-bold text-slate-700">Access Denied</h2>
      <p className="text-sm text-slate-500 max-w-md">{loadError}</p>
    </div>
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 text-left max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Fleet Drivers</h1>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            Manage your fleet's active drivers, verify KYC compliance, and approve incoming driver applications.
          </p>
        </div>
        <Button
          className="bg-amber-500 hover:bg-amber-600 text-slate-950 px-5 py-2.5 rounded-xl font-bold shadow-md shadow-amber-500/20 text-xs flex items-center gap-2 cursor-pointer"
          onClick={() => navigate('/fleet-portal/drivers/add')}
        >
          <Plus className="w-4 h-4" />
          Add Driver
        </Button>
      </div>

      {/* Tabs Header */}
      <div className="flex items-center gap-3 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('active')}
          className={`px-4 py-2 text-xs font-black rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'active'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          Active Fleet Drivers ({activeDrivers.length})
        </button>

        <button
          onClick={() => setActiveTab('pending')}
          className={`px-4 py-2 text-xs font-black rounded-xl transition-all flex items-center gap-2 cursor-pointer relative ${
            activeTab === 'pending'
              ? 'bg-amber-500 text-slate-950 shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Clock className="w-4 h-4" />
          Pending Requests ({pendingDrivers.length})
          {pendingDrivers.length > 0 && (
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          )}
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <Input
            icon={Search}
            placeholder={`Search ${activeTab === 'pending' ? 'pending requests' : 'active drivers'} by name, phone or license...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-md bg-white"
          />
        </div>

        {/* PENDING DRIVER REQUESTS TAB */}
        {activeTab === 'pending' ? (
          <div className="p-4 sm:p-6 space-y-4">
            {filteredDrivers.length === 0 ? (
              <div className="text-center py-12 space-y-2">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                <p className="text-sm font-bold text-slate-800">No Pending Driver Requests</p>
                <p className="text-xs text-slate-400">All registered drivers for your fleet are approved and active.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {filteredDrivers.map(driver => {
                  const docs = driver.documents_relation || {};
                  return (
                    <div 
                      key={driver.id} 
                      className="p-5 bg-gradient-to-br from-slate-50 to-white rounded-2xl border border-amber-200 shadow-sm space-y-4"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        {/* Driver Profile */}
                        <div className="flex items-center gap-4">
                          <img
                            src={driver.user?.avatar ? (driver.user.avatar.startsWith('http') ? driver.user.avatar : `${API_BASE}${driver.user.avatar}`) : `https://api.dicebear.com/7.x/initials/svg?seed=${driver.user?.first_name || 'Driver'}`}
                            alt="Driver"
                            className="w-12 h-12 rounded-full object-cover bg-amber-100 border-2 border-amber-300 shadow-sm"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-base font-black text-slate-900">
                                {driver.user?.first_name} {driver.user?.last_name}
                              </h3>
                              <span className="px-2.5 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-black rounded-full uppercase border border-amber-200">
                                Pending Approval
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 font-medium mt-1">
                              <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-slate-400" /> {driver.user?.phone || 'N/A'}</span>
                              <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5 text-slate-400" /> {driver.user?.email || 'N/A'}</span>
                              <span>License: <strong className="text-slate-800">{driver.license || 'Uploaded'}</strong></span>
                            </div>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleApproveDriver(driver.id)}
                            disabled={processingId === driver.id}
                            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-md shadow-emerald-600/10 cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            {processingId === driver.id ? 'Approving...' : 'Approve & Add to Fleet'}
                          </button>
                          <button
                            onClick={() => setActionModal({ open: true, driver, action: 'delete' })}
                            className="px-4 py-2.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                            Reject
                          </button>
                        </div>
                      </div>

                      {/* Submitted KYC Documents Strip */}
                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-3 text-xs">
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">KYC Documents:</span>
                        
                        {docs.govt_id ? (
                          <a href={docs.govt_id} target="_blank" rel="noreferrer" className="px-2.5 py-1 bg-white border border-slate-200 hover:border-emerald-500 rounded-lg text-emerald-700 font-bold flex items-center gap-1">
                            <FileText className="w-3.5 h-3.5" /> ID Document <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                          </a>
                        ) : <span className="text-slate-400">No ID doc</span>}

                        {docs.license_front ? (
                          <a href={docs.license_front} target="_blank" rel="noreferrer" className="px-2.5 py-1 bg-white border border-slate-200 hover:border-emerald-500 rounded-lg text-emerald-700 font-bold flex items-center gap-1">
                            <FileText className="w-3.5 h-3.5" /> License Front <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                          </a>
                        ) : null}

                        {docs.license_back ? (
                          <a href={docs.license_back} target="_blank" rel="noreferrer" className="px-2.5 py-1 bg-white border border-slate-200 hover:border-emerald-500 rounded-lg text-emerald-700 font-bold flex items-center gap-1">
                            <FileText className="w-3.5 h-3.5" /> License Back <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                          </a>
                        ) : null}

                        {docs.proof_of_address ? (
                          <a href={docs.proof_of_address} target="_blank" rel="noreferrer" className="px-2.5 py-1 bg-white border border-slate-200 hover:border-emerald-500 rounded-lg text-emerald-700 font-bold flex items-center gap-1">
                            <FileText className="w-3.5 h-3.5" /> Proof of Address <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                          </a>
                        ) : null}

                        {docs.police_clearance ? (
                          <a href={docs.police_clearance} target="_blank" rel="noreferrer" className="px-2.5 py-1 bg-white border border-slate-200 hover:border-emerald-500 rounded-lg text-emerald-700 font-bold flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Police Clearance <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* ACTIVE FLEET DRIVERS TABLE */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider font-bold border-b border-slate-100">
                  <th className="p-4 pl-6">Driver</th>
                  <th className="p-4">Contact</th>
                  <th className="p-4">License Info</th>
                  <th className="p-4">Assigned Vehicle</th>
                  <th className="p-4">Availability</th>
                  <th className="p-4">Compliance</th>
                  <th className="p-4">Account Status</th>
                  <th className="p-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredDrivers.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center py-10 text-xs text-slate-400 font-semibold">
                      No active drivers found matching your search.
                    </td>
                  </tr>
                ) : (
                  filteredDrivers.map(driver => (
                    <tr key={driver.id} className="hover:bg-slate-50/50 transition-colors text-xs">
                      <td className="p-4 pl-6">
                        <div className="flex items-center gap-3">
                          <img
                            src={driver.user?.avatar ? (driver.user.avatar.startsWith('http') ? driver.user.avatar : `${API_BASE}${driver.user.avatar}`) : `https://api.dicebear.com/7.x/initials/svg?seed=${driver.user?.first_name || 'Driver'}`}
                            alt="Driver"
                            className="w-10 h-10 rounded-full object-cover bg-slate-100 border border-slate-200"
                          />
                          <div>
                            <p className="font-bold text-slate-900">{driver.user?.first_name} {driver.user?.last_name}</p>
                            <p className="text-[10px] text-slate-400 font-medium">ID: {driver.national_id || 'N/A'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="space-y-1">
                          <div className="flex items-center text-xs text-slate-600">
                            <Phone className="w-3 h-3 mr-1.5" />
                            {driver.user?.phone || 'N/A'}
                          </div>
                          <div className="flex items-center text-xs text-slate-600">
                            <Mail className="w-3 h-3 mr-1.5" />
                            {driver.user?.email}
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div>
                          <p className="font-bold text-slate-800">{driver.license || 'N/A'}</p>
                          <p className="text-[10px] text-slate-400">
                            Exp: {driver.license_expiry ? new Date(driver.license_expiry).toLocaleDateString() : 'N/A'}
                          </p>
                        </div>
                      </td>
                      <td className="p-4">
                        {driver.assigned_vehicle ? (
                          <span className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg font-bold text-[10px]">
                            {driver.assigned_vehicle.registration_number}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">Unassigned</span>
                        )}
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                          driver.status === 'AVAILABLE' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          driver.status === 'ON_TRIP' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                          'bg-slate-100 text-slate-600'
                        }`}>
                          {driver.status}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" /> Verified
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          driver.user?.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' :
                          driver.user?.status === 'SUSPENDED' ? 'bg-rose-100 text-rose-800' :
                          'bg-amber-100 text-amber-800'
                        }`}>
                          {driver.user?.status}
                        </span>
                      </td>
                      <td className="p-4 pr-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => navigate(`/fleet-portal/drivers/${driver.id}/edit`)}
                            className="p-1.5 text-slate-400 hover:text-slate-900 transition-colors"
                            title="Edit Driver"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setActionModal({ open: true, driver, action: driver.user?.status === 'ACTIVE' ? 'suspend' : 'activate' })}
                            className="p-1.5 text-slate-400 hover:text-amber-600 transition-colors"
                            title={driver.user?.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                          >
                            <ShieldAlert className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setActionModal({ open: true, driver, action: 'delete' })}
                            className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={actionModal.open}
        onClose={() => setActionModal({ open: false, driver: null, action: '' })}
        title={
          actionModal.action === 'delete' ? 'Delete Driver' :
          actionModal.action === 'suspend' ? 'Suspend Driver' : 'Activate Driver'
        }
      >
        <div className="space-y-4 text-left text-xs">
          <p className="text-slate-600">
            Are you sure you want to {actionModal.action} driver <strong className="text-slate-900">{actionModal.driver?.user?.first_name} {actionModal.driver?.user?.last_name}</strong>?
          </p>

          {actionError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold">
              {actionError}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              className="bg-slate-100 hover:bg-slate-200 text-slate-700"
              onClick={() => setActionModal({ open: false, driver: null, action: '' })}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className={actionModal.action === 'delete' ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold'}
              onClick={handleAction}
            >
              Confirm
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
