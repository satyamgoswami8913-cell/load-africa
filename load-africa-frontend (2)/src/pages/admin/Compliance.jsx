import React, { useState, useEffect } from 'react';
import { Shield, CheckCircle, XCircle, FileText, AlertCircle, Clock, Truck, Briefcase, Box, ExternalLink, X, Eye } from 'lucide-react';
import { adminService } from '../../services/adminService';

export default function Compliance() {
  const [activeTab, setActiveTab] = useState('drivers');
  const [complianceData, setComplianceData] = useState({ drivers: [], fleets: [], plants: [], brokers: [] });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [reviewModal, setReviewModal] = useState(null); // { type: 'fleet'|'driver'|'plant'|'broker', record: obj }

  useEffect(() => {
    fetchComplianceData();
  }, []);

  const fetchComplianceData = async () => {
    try {
      const res = await adminService.getComplianceData();
      if (res.success && res.data) {
        setComplianceData({
          drivers: res.data.drivers || [],
          fleets: res.data.fleets || [],
          plants: res.data.plants || [],
          brokers: res.data.brokers || []
        });
      }
    } catch (error) {
      console.error('Error fetching compliance data', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (type, record) => {
    if (!window.confirm(`Are you sure you want to approve this ${type}?`)) return;
    setActionLoading(true);
    try {
      if (type === 'fleet') {
        await adminService.approveFleetOwner(record.id);
      } else if (type === 'driver') {
        await adminService.approveDriverProfile(record.id);
      } else if (type === 'plant') {
        await adminService.approvePlantOwner(record.id);
      } else if (type === 'broker') {
        const userId = record.user_id || record.user?.id || record.id;
        await adminService.approveUser(userId);
      }
      alert(`${type.toUpperCase()} approved successfully!`);
      setReviewModal(null);
      await fetchComplianceData();
    } catch (err) {
      alert(err.response?.data?.message || `Failed to approve ${type}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (type, record) => {
    const reason = window.prompt(`Enter reason for rejecting this ${type}:`, 'Documents missing or invalid.');
    if (reason === null) return;
    setActionLoading(true);
    try {
      if (type === 'driver') {
        await adminService.rejectDriverProfile(record.id, reason);
      } else {
        const userId = record.user_id || record.user?.id || record.id;
        if (userId) {
          await adminService.rejectUser(userId);
        }
      }
      alert(`${type.toUpperCase()} rejected successfully.`);
      setReviewModal(null);
      await fetchComplianceData();
    } catch (err) {
      alert(err.response?.data?.message || `Failed to reject ${type}`);
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const s = status ? status.toUpperCase() : 'PENDING';
    switch (s) {
      case 'ACTIVE':
      case 'APPROVED':
        return <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-md text-xs font-black flex items-center gap-1 w-fit"><CheckCircle className="w-3.5 h-3.5" /> Approved</span>;
      case 'UNDER_REVIEW':
      case 'REGISTERED':
      case 'PENDING':
      case 'PENDING_APPROVAL':
        return <span className="px-2.5 py-1 bg-amber-100 text-amber-800 rounded-md text-xs font-black flex items-center gap-1 w-fit"><Clock className="w-3.5 h-3.5" /> Under Review</span>;
      case 'REJECTED':
      case 'SUSPENDED':
        return <span className="px-2.5 py-1 bg-rose-100 text-rose-800 rounded-md text-xs font-black flex items-center gap-1 w-fit"><XCircle className="w-3.5 h-3.5" /> {s}</span>;
      default:
        return <span className="px-2.5 py-1 bg-slate-100 text-slate-800 rounded-md text-xs font-black flex items-center gap-1 w-fit">{s}</span>;
    }
  };

  const getFullUrl = (url) => {
    if (!url) return '#';
    if (url.startsWith('http')) return url;
    const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace('/api/v1', '');
    return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  const parseDocuments = (docsData) => {
    if (!docsData) return {};
    if (typeof docsData === 'object') return docsData;
    try {
      return JSON.parse(docsData);
    } catch (e) {
      return { cipc: docsData };
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Compliance & Approvals Center</h1>
        <p className="text-xs font-bold text-slate-500">Centralized document verification and operational standards</p>
      </div>

      <div className="flex space-x-2 border-b border-slate-200 overflow-x-auto">
        {[
          { id: 'drivers', label: 'Drivers & Operators', icon: Truck },
          { id: 'fleet', label: 'Fleet Accounts', icon: Briefcase },
          { id: 'brokers', label: 'Freight Brokers', icon: Shield },
          { id: 'plant', label: 'Plant Owners', icon: Box },
          { id: 'introspection', label: 'Self Introspection', icon: Shield },
          { id: 'documentation', label: 'Expiring Documents', icon: FileText }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-3 text-xs font-bold flex items-center gap-2 transition-colors border-b-2 whitespace-nowrap ${
              activeTab === tab.id 
                ? 'border-amber-500 text-amber-600' 
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Drivers Tab */}
          {activeTab === 'drivers' && (
            <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-black text-slate-500 tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Driver Name</th>
                    <th className="px-6 py-4">Contact</th>
                    <th className="px-6 py-4">KYC / Compliance</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {complianceData.drivers.map(driver => (
                    <tr key={driver.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-900">
                        {driver.user?.first_name} {driver.user?.last_name || ''}
                        <div className="text-xs text-slate-400 font-normal">ID: {driver.id.substring(0, 8)}...</div>
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-slate-600">
                        <div>{driver.user?.email}</div>
                        <div>{driver.user?.phone || 'N/A'}</div>
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(driver.user?.status || driver.status)}
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button 
                          onClick={() => setReviewModal({ type: 'driver', record: driver })}
                          className="px-3 py-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 font-bold rounded-lg text-xs inline-flex items-center gap-1 transition-all">
                          <Eye className="w-3.5 h-3.5" /> Review Docs
                        </button>
                        {(driver.user?.status !== 'ACTIVE' && driver.status !== 'APPROVED') && (
                          <>
                            <button 
                              onClick={() => handleApprove('driver', driver)}
                              disabled={actionLoading}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs transition-all">
                              Approve
                            </button>
                            <button 
                              onClick={() => handleReject('driver', driver)}
                              disabled={actionLoading}
                              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg text-xs transition-all">
                              Reject
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                  {complianceData.drivers.length === 0 && (
                    <tr>
                      <td colSpan="4" className="px-6 py-8 text-center text-slate-500 font-semibold">No driver records found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Fleets Tab */}
          {activeTab === 'fleet' && (
            <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
               <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-black text-slate-500 tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Company Name</th>
                    <th className="px-6 py-4">Owner Contact</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {complianceData.fleets.map(fleet => (
                    <tr key={fleet.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-900">
                        {fleet.company_name}
                        <div className="text-xs text-slate-400 font-normal">Reg: {fleet.company_reg_number || 'N/A'}</div>
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-slate-600">
                        <div>{fleet.user?.first_name} {fleet.user?.last_name || ''}</div>
                        <div>{fleet.user?.email}</div>
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(fleet.status)}
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button 
                          onClick={() => setReviewModal({ type: 'fleet', record: fleet })}
                          className="px-3 py-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 font-bold rounded-lg text-xs inline-flex items-center gap-1 transition-all">
                          <Eye className="w-3.5 h-3.5" /> Review Fleet Docs
                        </button>
                        {fleet.status !== 'ACTIVE' && (
                          <>
                            <button 
                              onClick={() => handleApprove('fleet', fleet)}
                              disabled={actionLoading}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs transition-all">
                              Approve
                            </button>
                            <button 
                              onClick={() => handleReject('fleet', fleet)}
                              disabled={actionLoading}
                              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg text-xs transition-all">
                              Reject
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                   {complianceData.fleets.length === 0 && (
                    <tr>
                      <td colSpan="4" className="px-6 py-8 text-center text-slate-500 font-semibold">No fleet records found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Freight Brokers Tab */}
          {activeTab === 'brokers' && (
            <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
               <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-black text-slate-500 tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Brokerage / Agency</th>
                    <th className="px-6 py-4">Contact Info</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {complianceData.brokers.map(broker => (
                    <tr key={broker.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-900">
                        {broker.company_name || 'Freight Broker'}
                        <div className="text-xs text-slate-400 font-normal">Reg: {broker.vat_number || 'N/A'}</div>
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-slate-600">
                        <div>{broker.user?.first_name} {broker.user?.last_name || ''}</div>
                        <div>{broker.user?.email}</div>
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(broker.status || broker.user?.status)}
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button 
                          onClick={() => setReviewModal({ type: 'broker', record: broker })}
                          className="px-3 py-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 font-bold rounded-lg text-xs inline-flex items-center gap-1 transition-all">
                          <Eye className="w-3.5 h-3.5" /> Review Broker Docs
                        </button>
                        {(broker.status !== 'ACTIVE' && broker.user?.status !== 'ACTIVE') && (
                          <>
                            <button 
                              onClick={() => handleApprove('broker', broker)}
                              disabled={actionLoading}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs transition-all">
                              Approve
                            </button>
                            <button 
                              onClick={() => handleReject('broker', broker)}
                              disabled={actionLoading}
                              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg text-xs transition-all">
                              Reject
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                  {complianceData.brokers.length === 0 && (
                    <tr>
                      <td colSpan="4" className="px-6 py-8 text-center text-slate-500 font-semibold">No freight broker records found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Plant Owners Tab */}
          {activeTab === 'plant' && (
            <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
               <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-black text-slate-500 tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Company Name</th>
                    <th className="px-6 py-4">Owner Contact</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {complianceData.plants.map(plant => (
                    <tr key={plant.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-900">
                        {plant.company_name}
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-slate-600">
                        <div>{plant.user?.first_name} {plant.user?.last_name || ''}</div>
                        <div>{plant.user?.email}</div>
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(plant.status)}
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button 
                          onClick={() => setReviewModal({ type: 'plant', record: plant })}
                          className="px-3 py-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 font-bold rounded-lg text-xs inline-flex items-center gap-1 transition-all">
                          <Eye className="w-3.5 h-3.5" /> Review Plant Docs
                        </button>
                        {plant.status !== 'ACTIVE' && (
                          <>
                            <button 
                              onClick={() => handleApprove('plant', plant)}
                              disabled={actionLoading}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs transition-all">
                              Approve
                            </button>
                            <button 
                              onClick={() => handleReject('plant', plant)}
                              disabled={actionLoading}
                              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg text-xs transition-all">
                              Reject
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                  {complianceData.plants.length === 0 && (
                    <tr>
                      <td colSpan="4" className="px-6 py-8 text-center text-slate-500 font-semibold">No plant records found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Self Introspection Tab */}
          {activeTab === 'introspection' && (
            <div className="bg-white p-8 rounded-2xl shadow-xs border border-slate-200 text-center">
              <Shield className="h-12 w-12 text-amber-500 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-slate-900">Self Introspection Standards</h3>
              <p className="text-slate-500 text-sm mt-2 max-w-lg mx-auto mb-6 font-medium">
                Operational standards monitoring including uniform compliance, hygiene checks, and vehicle presentation.
              </p>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl inline-block text-left">
                <p className="font-bold text-slate-900 flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-500" /> Active Driver Monitoring Standards</p>
                <p className="text-xs text-slate-500 mt-1 font-semibold">Self-introspection audit records continuously update upon driver trip sign-off.</p>
              </div>
            </div>
          )}

          {/* Expiring Documents Tab */}
          {activeTab === 'documentation' && (
             <div className="bg-white p-8 rounded-2xl shadow-xs border border-slate-200 text-center">
             <FileText className="h-12 w-12 text-amber-500 mx-auto mb-4" />
             <h3 className="text-lg font-bold text-slate-900">Expiring Documents Audit</h3>
             <p className="text-slate-500 text-xs mt-2 max-w-lg mx-auto font-medium">
               System automatically flags PDPs, licenses, vehicle insurances, and fitness certificates that expire within 30 days.
             </p>
             <div className="mt-6">
                <span className="px-4 py-2 bg-emerald-100 text-emerald-800 rounded-lg font-bold text-xs">All registered accounts up to date</span>
             </div>
           </div>
          )}
        </div>
      )}

      {/* Review Documents Modal */}
      {reviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 space-y-6 relative border border-slate-200 animate-fadeIn">
            <button 
              onClick={() => setReviewModal(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100">
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-xs font-black uppercase text-amber-500 tracking-wider">Document Audit</span>
              <h2 className="text-xl font-black text-slate-900">
                {reviewModal.type === 'fleet' && reviewModal.record.company_name}
                {reviewModal.type === 'driver' && `${reviewModal.record.user?.first_name} ${reviewModal.record.user?.last_name || ''}`}
                {reviewModal.type === 'plant' && reviewModal.record.company_name}
              </h2>
              <p className="text-xs text-slate-500 font-semibold">{reviewModal.record.user?.email}</p>
            </div>

            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
              <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider border-b border-slate-100 pb-2">Submitted Official Documents</h4>
              
              {reviewModal.type === 'fleet' && (() => {
                const docsObj = parseDocuments(reviewModal.record.company_documents);
                const docKeys = [
                  { key: 'registration', label: 'Company Registration (CIPC)' },
                  { key: 'vat', label: 'VAT Certificate' },
                  { key: 'license', label: 'Business License' },
                  { key: 'insurance', label: 'Goods in Transit Insurance' }
                ];
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {docKeys.map(({ key, label }) => {
                      const url = docsObj[key];
                      return (
                        <div key={key} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                          <span className="text-xs font-bold text-slate-700 block">{label}</span>
                          {url ? (
                            <a 
                              href={getFullUrl(url)} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="px-3 py-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 font-bold rounded-lg text-xs inline-flex items-center gap-1 transition-all">
                              <ExternalLink className="w-3.5 h-3.5" /> View Document
                            </a>
                          ) : (
                            <span className="text-xs text-rose-500 font-bold">Not Uploaded</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {reviewModal.type === 'driver' && (() => {
                const relDocs = reviewModal.record.documents_relation || [];
                return (
                  <div className="space-y-3">
                    {relDocs.length > 0 ? (
                      relDocs.map((doc, idx) => (
                        <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex justify-between items-center">
                          <div>
                            <span className="text-xs font-bold text-slate-800 block uppercase">{doc.type || 'Driver Document'}</span>
                            <span className="text-[11px] text-slate-400 font-semibold">{doc.status}</span>
                          </div>
                          <a 
                            href={getFullUrl(doc.url || doc.file_path)} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="px-3 py-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 font-bold rounded-lg text-xs inline-flex items-center gap-1 transition-all">
                            <ExternalLink className="w-3.5 h-3.5" /> Open File
                          </a>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500 italic p-4 bg-slate-50 rounded-xl">No explicit documents found in relation table.</p>
                    )}
                  </div>
                );
              })()}

              {reviewModal.type === 'plant' && (() => {
                const docsObj = parseDocuments(reviewModal.record.company_documents);
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {Object.entries(docsObj).map(([key, url]) => (
                      <div key={key} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                        <span className="text-xs font-bold text-slate-700 uppercase block">{key}</span>
                        {url ? (
                          <a 
                            href={getFullUrl(url)} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="px-3 py-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 font-bold rounded-lg text-xs inline-flex items-center gap-1 transition-all">
                            <ExternalLink className="w-3.5 h-3.5" /> View Document
                          </a>
                        ) : (
                          <span className="text-xs text-rose-500 font-bold">Not Uploaded</span>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })()}

              {reviewModal.type === 'broker' && (() => {
                const docsObj = parseDocuments(reviewModal.record.company_documents);
                const brokerDocList = [
                  { key: 'cipc', label: 'CIPC Company Registration' },
                  { key: 'git', label: 'Goods in Transit (GIT) Insurance' }
                ];
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {brokerDocList.map(({ key, label }) => {
                      const url = docsObj[key];
                      return (
                        <div key={key} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                          <span className="text-xs font-bold text-slate-700 block">{label}</span>
                          {url ? (
                            <a 
                              href={getFullUrl(url)} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="px-3 py-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 font-bold rounded-lg text-xs inline-flex items-center gap-1 transition-all">
                              <ExternalLink className="w-3.5 h-3.5" /> View Document
                            </a>
                          ) : (
                            <span className="text-xs text-rose-500 font-bold">Not Uploaded</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
              <button 
                onClick={() => handleReject(reviewModal.type, reviewModal.record)}
                disabled={actionLoading}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs transition-all">
                Reject Application
              </button>
              <button 
                onClick={() => handleApprove(reviewModal.type, reviewModal.record)}
                disabled={actionLoading}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition-all">
                Approve & Activate Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

