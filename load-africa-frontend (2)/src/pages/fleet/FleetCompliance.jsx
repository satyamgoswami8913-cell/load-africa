import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, CheckCircle2, UploadCloud, AlertCircle, FileText, Loader2, XCircle, ExternalLink } from 'lucide-react';
import { Button, Card } from '../../components/ui';
import { fleetService } from '../../services/fleetService';
import { authService } from '../../services/authService';

export default function FleetCompliance() {
  const navigate = useNavigate();
  const [status, setStatus] = useState('REGISTERED');
  const [rejectionReason, setRejectionReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  const [uploadingState, setUploadingState] = useState({
    registration: false,
    vat: false,
    license: false,
    insurance: false
  });

  const [docs, setDocs] = useState({
    registration: '',
    vat: '',
    license: '',
    insurance: ''
  });

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const res = await fleetService.getDashboard();
      if (res.success && res.data) {
        setStatus(res.data.status);
        if (res.data.rejection_reason) {
          setRejectionReason(res.data.rejection_reason);
        }
        if (res.data.company_documents) {
          try {
            const parsed = typeof res.data.company_documents === 'string' ? JSON.parse(res.data.company_documents) : res.data.company_documents;
            setDocs(prev => ({ ...prev, ...parsed }));
          } catch (e) {
            console.error('Failed to parse existing company_documents', e);
          }
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = async (e, key) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingState(prev => ({ ...prev, [key]: true }));
    try {
      const formData = new FormData();
      formData.append('files', file);
      formData.append('file', file);
      const res = await authService.uploadFile(formData);
      const uploadedUrl = res.data?.url || (res.data?.urls && res.data.urls[0]);
      if (res.success && uploadedUrl) {
        setDocs(prev => ({ ...prev, [key]: uploadedUrl }));
      } else {
        alert(`Failed to upload ${key} document. Please try again.`);
      }
    } catch (err) {
      console.error(err);
      alert(`Error uploading file: ${err.response?.data?.message || err.message || 'Server error'}`);
    } finally {
      setUploadingState(prev => ({ ...prev, [key]: false }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!docs.registration || !docs.vat || !docs.license || !docs.insurance) {
      alert("Please upload all 4 required company documents before submitting.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fleetService.submitCompliance({ company_documents: docs });
      if (res.success) {
        setStatus('UNDER_REVIEW');
        alert("Compliance documents submitted successfully! Your account is now under review by Admin.");
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to submit compliance.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-10 text-center text-slate-500 font-bold">Loading compliance status...</div>;

  const getFullUrl = (url) => {
    if (!url) return '#';
    if (url.startsWith('http')) return url;
    const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace('/api/v1', '');
    return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  return (
    <div className="space-y-6 max-w-4xl animate-fadeIn">
      <div>
        <h1 className="text-xl font-black text-slate-900">Compliance & Verification</h1>
        <p className="text-xs text-slate-500 font-medium">LoadAfrica requires strict compliance to activate your fleet on the platform.</p>
      </div>

      {status === 'ACTIVE' && (
        <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-4">
          <CheckCircle2 className="h-8 w-8 text-emerald-500 shrink-0" />
          <div>
            <h3 className="font-bold text-emerald-800 text-lg">Fleet Account Active</h3>
            <p className="text-emerald-700 text-sm mt-1">Your company has been verified and you are fully operational in the LoadAfrica marketplace.</p>
          </div>
        </div>
      )}

      {status === 'UNDER_REVIEW' && (
        <div className="p-6 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-4">
          <AlertCircle className="h-8 w-8 text-amber-500 shrink-0" />
          <div>
            <h3 className="font-bold text-amber-800 text-lg">Account Under Review</h3>
            <p className="text-amber-700 text-sm mt-1">Your fleet account is currently under compliance review. The Admin team is verifying your company, vehicles, and drivers. You will be notified once approved.</p>
          </div>
        </div>
      )}

      {status === 'REJECTED' && (
        <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-4 mb-4">
          <XCircle className="h-8 w-8 text-rose-500 shrink-0" />
          <div>
            <h3 className="font-bold text-rose-800 text-lg">Compliance Application Rejected</h3>
            <p className="text-rose-700 text-sm mt-1">Reason: {rejectionReason || 'Documents provided were invalid or unreadable.'}</p>
            <p className="text-xs text-rose-600 font-semibold mt-2">Please re-upload valid company documents below to re-submit for review.</p>
          </div>
        </div>
      )}

      {(status === 'REGISTERED' || status === 'REJECTED') && (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3">
            <ShieldAlert className="h-6 w-6 text-amber-600 shrink-0" />
            <div>
              <h4 className="font-bold text-amber-900">Action Required: Upload Business Documents</h4>
              <p className="text-xs text-amber-700 mt-0.5">Please provide all required official business documents below to initiate verification.</p>
            </div>
          </div>

          <Card className="space-y-4">
            <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2">Company Documents</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Document 1: CIPC */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-bold text-slate-700">Company Registration (CIPC)</label>
                  {docs.registration && (
                    <a href={getFullUrl(docs.registration)} target="_blank" rel="noopener noreferrer" className="text-[11px] text-amber-600 font-bold hover:underline flex items-center gap-1">
                      View File <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <div className="relative">
                  <input type="file" accept=".pdf,image/*" required={!docs.registration} onChange={(e) => handleFileChange(e, 'registration')} className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-slate-100 file:text-slate-700 font-medium" />
                  {uploadingState.registration && <Loader2 className="w-4 h-4 animate-spin text-amber-500 absolute right-3 top-3" />}
                </div>
              </div>

              {/* Document 2: VAT */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-bold text-slate-700">VAT Certificate</label>
                  {docs.vat && (
                    <a href={getFullUrl(docs.vat)} target="_blank" rel="noopener noreferrer" className="text-[11px] text-amber-600 font-bold hover:underline flex items-center gap-1">
                      View File <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <div className="relative">
                  <input type="file" accept=".pdf,image/*" required={!docs.vat} onChange={(e) => handleFileChange(e, 'vat')} className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-slate-100 file:text-slate-700 font-medium" />
                  {uploadingState.vat && <Loader2 className="w-4 h-4 animate-spin text-amber-500 absolute right-3 top-3" />}
                </div>
              </div>

              {/* Document 3: Business License */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-bold text-slate-700">Business License</label>
                  {docs.license && (
                    <a href={getFullUrl(docs.license)} target="_blank" rel="noopener noreferrer" className="text-[11px] text-amber-600 font-bold hover:underline flex items-center gap-1">
                      View File <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <div className="relative">
                  <input type="file" accept=".pdf,image/*" required={!docs.license} onChange={(e) => handleFileChange(e, 'license')} className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-slate-100 file:text-slate-700 font-medium" />
                  {uploadingState.license && <Loader2 className="w-4 h-4 animate-spin text-amber-500 absolute right-3 top-3" />}
                </div>
              </div>

              {/* Document 4: Insurance */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-bold text-slate-700">Goods in Transit Insurance</label>
                  {docs.insurance && (
                    <a href={getFullUrl(docs.insurance)} target="_blank" rel="noopener noreferrer" className="text-[11px] text-amber-600 font-bold hover:underline flex items-center gap-1">
                      View File <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <div className="relative">
                  <input type="file" accept=".pdf,image/*" required={!docs.insurance} onChange={(e) => handleFileChange(e, 'insurance')} className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-slate-100 file:text-slate-700 font-medium" />
                  {uploadingState.insurance && <Loader2 className="w-4 h-4 animate-spin text-amber-500 absolute right-3 top-3" />}
                </div>
              </div>
            </div>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" disabled={submitting || Object.values(uploadingState).some(Boolean)} className="bg-emerald-600 hover:bg-emerald-500 text-white px-8 font-bold">
              {submitting ? 'Submitting Documents...' : 'Submit for Verification'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

