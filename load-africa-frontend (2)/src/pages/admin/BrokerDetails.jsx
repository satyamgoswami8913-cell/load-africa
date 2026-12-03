import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, User, Phone, Mail, Activity, Calendar, 
  Briefcase, FileText, CreditCard, RefreshCcw, Building, 
  AlertCircle, CheckCircle2, XCircle, MapPin, Globe, 
  Layers, ExternalLink, Download, ShieldCheck
} from 'lucide-react';
import { adminService } from '../../services/adminService';

export default function BrokerDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUser = async () => {
    try {
      setLoading(true);
      const res = await adminService.getUserById(id);
      if (res.success) {
        setUser(res.data);
      }
    } catch (err) {
      console.error('Failed to load broker details', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, [id]);

  const handleApprove = async () => {
    if (!window.confirm('Are you sure you want to approve this freight broker?')) return;
    try {
      setActionLoading(true);
      const res = await adminService.approveUser(user.id);
      if (res.success) {
        alert('Broker approved successfully!');
        fetchUser();
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to approve broker');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    const reason = window.prompt('Enter reason for rejecting this broker:', 'Incomplete documentation or verification failed');
    if (reason === null) return;
    try {
      setActionLoading(true);
      const res = await adminService.rejectUser(user.id);
      if (res.success) {
        alert('Broker rejected.');
        fetchUser();
      }
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to reject broker');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-500 font-bold">
        <RefreshCcw className="h-6 w-6 animate-spin mr-2 text-amber-500" /> Loading broker details...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-12 text-slate-500 font-bold">
        Broker not found.
      </div>
    );
  }

  const broker = user.broker || {};
  const wallet = user.wallets && user.wallets.length > 0 ? user.wallets[0] : null;

  // Parse Documents
  let docs = {};
  if (broker.company_documents) {
    if (typeof broker.company_documents === 'string') {
      try {
        docs = JSON.parse(broker.company_documents);
      } catch (e) {
        docs = { cipc: broker.company_documents };
      }
    } else if (typeof broker.company_documents === 'object') {
      docs = broker.company_documents;
    }
  }

  const getFullUrl = (url) => {
    if (!url) return '#';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace('/api/v1', '');
    return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  // Parse Services Offered
  const servicesList = broker.services_offered 
    ? broker.services_offered.split(',').map(s => s.trim()).filter(Boolean)
    : [];

  const isPending = user.status === 'PENDING' || user.status === 'PENDING_APPROVAL' || broker.status === 'PENDING_APPROVAL';

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="p-2.5 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5 text-slate-700" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                {broker.company_name || `${user.first_name || ''} ${user.last_name || ''}` || 'Freight Broker Details'}
              </h1>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider ${
                user.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' :
                isPending ? 'bg-amber-100 text-amber-800' :
                'bg-rose-100 text-rose-800'
              }`}>
                {user.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-bold mt-0.5">Broker User ID: {user.id}</p>
          </div>
        </div>

        <button 
          onClick={fetchUser}
          className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl transition-colors shadow-sm flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCcw className="w-3.5 h-3.5" /> Refresh Data
        </button>
      </div>

      {/* Action Banner for Pending Approval */}
      {isPending && (
        <div className="p-5 bg-amber-50/80 border border-amber-200 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 bg-amber-100 text-amber-700 rounded-xl">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-sm font-black text-amber-950 uppercase tracking-wide">Verification & Approval Required</h3>
              <p className="text-xs font-bold text-amber-800 mt-0.5">
                Review the broker's business credentials and uploaded compliance documents before activating their account.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto shrink-0">
            <button 
              disabled={actionLoading}
              onClick={handleApprove}
              className="flex-1 md:flex-none px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl uppercase tracking-wider transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" /> Approve Broker
            </button>
            <button 
              disabled={actionLoading}
              onClick={handleReject}
              className="flex-1 md:flex-none px-5 py-2.5 bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-black rounded-xl uppercase tracking-wider transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <XCircle className="w-4 h-4" /> Reject
            </button>
          </div>
        </div>
      )}

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Left Column: Personal & Business Info */}
        <div className="space-y-6">
          
          {/* Business & Operations Information Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide flex items-center gap-2 pb-3 border-b border-slate-100">
              <Building className="h-4 w-4 text-[#f99c00]" /> Brokerage & Business Operations
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Brokerage Name</p>
                <p className="text-sm font-black text-slate-900 mt-0.5">{broker.company_name || 'N/A'}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">CIPC Reg / Tax Number</p>
                <p className="text-sm font-black text-slate-900 mt-0.5">{broker.vat_number || broker.tax_number || 'N/A'}</p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <MapPin className="h-3 w-3 text-slate-500" /> Business Office Address
              </p>
              <p className="text-sm font-bold text-slate-800 mt-0.5">{broker.address || 'Address not specified'}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Globe className="h-3 w-3 text-slate-500" /> Operational Province / Area
                </p>
                <p className="text-xs font-black text-slate-900 mt-1">{broker.operating_areas || 'National'}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Briefcase className="h-3 w-3 text-slate-500" /> Experience & Volume
                </p>
                <p className="text-xs font-bold text-slate-800 mt-1">{broker.notes || 'N/A'}</p>
              </div>
            </div>

            {/* Freight Types / Specializations */}
            {servicesList.length > 0 && (
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Layers className="h-3 w-3 text-slate-500" /> Freight Specializations Handled
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {servicesList.map((service, idx) => (
                    <span key={idx} className="px-2.5 py-1 bg-amber-50 border border-amber-200 text-amber-900 rounded-lg text-xs font-bold">
                      {service}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Primary Contact Person Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide flex items-center gap-2 pb-3 border-b border-slate-100">
              <User className="h-4 w-4 text-[#f99c00]" /> Primary Contact Person
            </h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <span className="text-xs font-bold text-slate-500 flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-slate-400" /> Full Name
                </span>
                <span className="text-sm font-black text-slate-900">{user.first_name} {user.last_name || ''}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <span className="text-xs font-bold text-slate-500 flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-400" /> Work Email
                </span>
                <span className="text-xs font-bold text-slate-800">{user.email}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <span className="text-xs font-bold text-slate-500 flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400" /> Phone Number
                </span>
                <span className="text-xs font-bold text-slate-800">{user.phone || 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <span className="text-xs font-bold text-slate-500 flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" /> Registration Date
                </span>
                <span className="text-xs font-bold text-slate-800">{new Date(user.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Uploaded Documents & Financials */}
        <div className="space-y-6">

          {/* VERIFICATION & COMPLIANCE DOCUMENTS CARD */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#f99c00]" /> Uploaded Compliance Documents
              </h3>
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 bg-slate-100 text-slate-700 rounded">
                Verification Files
              </span>
            </div>

            {/* Document 1: CIPC Certificate */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className={`p-2.5 rounded-xl ${docs.cipc ? 'bg-amber-100 text-amber-700' : 'bg-slate-200 text-slate-400'}`}>
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-black text-slate-900">CIPC Registration Certificate</p>
                  <p className="text-xs text-slate-500 mt-0.5">Company Incorporation document</p>
                  <div className="mt-1.5">
                    {docs.cipc ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md">
                        <CheckCircle2 className="w-3 h-3" /> Uploaded & Ready
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 bg-slate-200/80 px-2 py-0.5 rounded-md">
                        Not Provided
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {docs.cipc && (
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={getFullUrl(docs.cipc)}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> View Document
                  </a>
                </div>
              )}
            </div>

            {/* Document 2: GIT Insurance */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className={`p-2.5 rounded-xl ${docs.git ? 'bg-amber-100 text-amber-700' : 'bg-slate-200 text-slate-400'}`}>
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-black text-slate-900">Goods in Transit (GIT) Insurance</p>
                  <p className="text-xs text-slate-500 mt-0.5">Freight liability & cargo cover policy</p>
                  <div className="mt-1.5">
                    {docs.git ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md">
                        <CheckCircle2 className="w-3 h-3" /> Uploaded & Ready
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 bg-slate-200/80 px-2 py-0.5 rounded-md">
                        Not Provided
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {docs.git && (
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={getFullUrl(docs.git)}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> View Document
                  </a>
                </div>
              )}
            </div>

            {!docs.cipc && !docs.git && (
              <p className="text-xs text-slate-400 font-medium italic text-center py-2">
                No compliance documents have been attached by this broker yet.
              </p>
            )}
          </div>

          {/* Account Status & Financials Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide flex items-center gap-2 pb-3 border-b border-slate-100">
              <CreditCard className="h-4 w-4 text-[#f99c00]" /> Financials & Wallet
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Available Wallet Balance</p>
                <p className="text-lg font-black text-slate-900 mt-1">
                  R{wallet ? Number(wallet.balance).toFixed(2) : '0.00'}
                </p>
              </div>
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pending Balance</p>
                <p className="text-lg font-black text-slate-600 mt-1">
                  R{wallet ? Number(wallet.pending_balance).toFixed(2) : '0.00'}
                </p>
              </div>
            </div>

            {/* Quick Status Control Buttons */}
            <div className="pt-2 border-t border-slate-100">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Account Control Actions</p>
              <div className="flex flex-wrap gap-2">
                {user.status !== 'ACTIVE' && (
                  <button
                    onClick={handleApprove}
                    disabled={actionLoading}
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black rounded-xl uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Activate Broker
                  </button>
                )}
                {user.status === 'ACTIVE' && (
                  <button
                    onClick={handleReject}
                    disabled={actionLoading}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-black rounded-xl uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Suspend Broker
                  </button>
                )}
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
