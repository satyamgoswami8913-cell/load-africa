import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Phone, Mail, Activity, Calendar, Truck, FileText, CreditCard, RefreshCcw, Building, AlertCircle } from 'lucide-react';
import { adminService } from '../../services/adminService';

export default function FleetDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await adminService.getUserById(id);
        if (res.success) {
          setUser(res.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-500">
        <RefreshCcw className="h-6 w-6 animate-spin mr-2" /> Loading fleet details...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-12 text-slate-500">
        Fleet not found
      </div>
    );
  }

  const wallet = user.wallets && user.wallets.length > 0 ? user.wallets[0] : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="h-5 w-5 text-slate-600" />
        </button>
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Fleet Details</h1>
          <p className="text-sm text-slate-500 font-medium">ID: {user.id}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        {user.status === 'PENDING' && (
          <div className="mb-8 p-5 bg-amber-50 border border-amber-200 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg">
                <AlertCircle className="h-6 w-6 text-amber-600" />
              </div>
              <div>
                <h3 className="text-sm font-black text-amber-900 uppercase tracking-wide">Action Required</h3>
                <p className="text-xs font-bold text-amber-700">This fleet account is pending administrative approval.</p>
              </div>
            </div>
            <div className="flex items-center gap-3 w-full md:w-auto">
              <button 
                onClick={async () => {
                  if(window.confirm('Approve this fleet?')) {
                    try {
                      await adminService.approveUser(user.id);
                      window.location.reload();
                    } catch(e) { alert(e.response?.data?.message || 'Error approving'); }
                  }
                }}
                className="flex-1 md:flex-none px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black rounded-lg uppercase tracking-wider transition-colors shadow-sm flex items-center justify-center gap-2"
              >
                Approve Fleet
              </button>
              <button 
                onClick={async () => {
                  if(window.confirm('Reject this fleet?')) {
                    try {
                      await adminService.rejectUser(user.id);
                      window.location.reload();
                    } catch(e) { alert(e.response?.data?.message || 'Error rejecting'); }
                  }
                }}
                className="flex-1 md:flex-none px-6 py-2.5 bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-black rounded-lg uppercase tracking-wider transition-colors shadow-sm flex items-center justify-center gap-2"
              >
                Reject
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                <User className="h-4 w-4 text-slate-400" /> Personal Information
              </h3>
              <div className="p-4 bg-slate-50 rounded-xl space-y-2">
                <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900">Full Name:</span> {user.first_name} {user.last_name}</p>
                <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900 flex items-center gap-1"><Phone className="h-3 w-3" /> Phone:</span> {user.phone || 'N/A'}</p>
                <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900 flex items-center gap-1"><Mail className="h-3 w-3" /> Email:</span> {user.email}</p>
                <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900 flex items-center gap-1"><Calendar className="h-3 w-3" /> Joined:</span> {new Date(user.created_at).toLocaleDateString()}</p>
              </div>
            </div>

            {user.fleet_owner && (
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <Building className="h-4 w-4 text-slate-400" /> Fleet Information
                </h3>
                <div className="p-4 bg-slate-50 rounded-xl space-y-2">
                  <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900">Company Name:</span> {user.fleet_owner.company_name || 'N/A'}</p>
                  <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900">VAT Number:</span> {user.fleet_owner.vat_number || 'N/A'}</p>
                  <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900">Number of Vehicles:</span> {user.fleet_owner.num_vehicles || 'N/A'}</p>
                  <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900">Fleet Tier:</span> {user.fleet_owner.fleet_tier || 'N/A'}</p>
                  <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900">Operating Areas:</span> {user.fleet_owner.operating_areas || 'N/A'}</p>
                  <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900">Services Offered:</span> {user.fleet_owner.services_offered || 'N/A'}</p>
                  <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900">Address:</span> {user.fleet_owner.address || 'N/A'}</p>
                  <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900">Notes:</span> {user.fleet_owner.notes || 'N/A'}</p>
                  
                  {user.fleet_owner.company_documents && (
                    <div className="mt-4 pt-4 border-t border-slate-200">
                      <p className="text-sm font-semibold text-slate-900 mb-2">Uploaded Documents:</p>
                      {user.fleet_owner.company_documents.cipc && (
                        <a href={`http://localhost:5000${user.fleet_owner.company_documents.cipc}`} target="_blank" rel="noreferrer" className="block text-sm text-blue-600 hover:underline mb-1">
                          📄 View CIPC Document
                        </a>
                      )}
                      {user.fleet_owner.company_documents.vat && (
                        <a href={`http://localhost:5000${user.fleet_owner.company_documents.vat}`} target="_blank" rel="noreferrer" className="block text-sm text-blue-600 hover:underline mb-1">
                          📄 View VAT Document
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Activity className="h-4 w-4 text-slate-400" /> Account Status
              </h3>
              <div className="p-4 bg-slate-50 rounded-xl space-y-2">
                <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900">Current Status:</span> 
                  <span className={`font-bold px-2 py-0.5 rounded ml-2 ${user.status === 'ACTIVE' ? 'text-green-600 bg-green-100' : 'text-amber-600 bg-amber-100'}`}>
                    {user.status}
                  </span>
                </p>
                <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900">Role:</span> {user.role}</p>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-slate-400" /> Financial Information
              </h3>
              <div className="p-4 bg-slate-50 rounded-xl space-y-2">
                {wallet ? (
                  <>
                    <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900">Available Balance:</span> R{Number(wallet.balance).toFixed(2)}</p>
                    <p className="text-sm text-slate-600"><span className="font-semibold text-slate-900">Pending Balance:</span> R{Number(wallet.pending_balance).toFixed(2)}</p>
                  </>
                ) : (
                  <p className="text-sm text-slate-600">No wallet configured.</p>
                )}
                {user.bank_details && (
                  <div className="mt-4 border-t border-slate-200 pt-2">
                    <p className="text-xs font-bold text-slate-500 uppercase">Bank Details</p>
                    <pre className="text-xs text-slate-600 whitespace-pre-wrap">{JSON.stringify(user.bank_details, null, 2)}</pre>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
