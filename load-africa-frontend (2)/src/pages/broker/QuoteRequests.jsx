import React, { useState, useEffect } from 'react';
import { Search, FileText, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { brokerService } from '../../services/brokerService';
import api from '../../services/api';

export default function QuoteRequests() {
  const [activeTab, setActiveTab] = useState('REQUESTS'); // REQUESTS, QUOTATIONS
  
  // Requests State
  const [requests, setRequests] = useState([]);
  const [loadingReqs, setLoadingReqs] = useState(true);
  
  // Quotes State
  const [quotes, setQuotes] = useState([]);
  const [loadingQuotes, setLoadingQuotes] = useState(true);
  
  const [search, setSearch] = useState('');
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [quoteForm, setQuoteForm] = useState({ 
    vehicle_rate: '', 
    weight_charges: '',
    fuel_charges: '', 
    insurance_charges: '',
    hazard_charge: '',
    discount: '' 
  });

  useEffect(() => {
    if (activeTab === 'REQUESTS') fetchRequests();
    else fetchQuotations();
  }, [activeTab]);

  const fetchRequests = async () => {
    try {
      setLoadingReqs(true);
      const res = await brokerService.getQuoteRequests();
      if (res.success) setRequests(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingReqs(false);
    }
  };

  const fetchQuotations = async () => {
    try {
      setLoadingQuotes(true);
      const res = await api.get('/broker/quotes');
      if (res.data.success) setQuotes(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingQuotes(false);
    }
  };

  const handleCreateQuoteClick = (req) => {
    setSelectedBooking(req);
    setQuoteForm({ 
      vehicle_rate: '', 
      weight_charges: '',
      fuel_charges: '', 
      insurance_charges: '',
      hazard_charge: '',
      discount: '' 
    });
    setQuoteModalOpen(true);
  };

  const handleQuoteChange = (e) => {
    setQuoteForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmitQuote = async () => {
    const vr = Number(quoteForm.vehicle_rate) || 0;
    const wc = Number(quoteForm.weight_charges) || 0;
    const fc = Number(quoteForm.fuel_charges) || 0;
    const ic = Number(quoteForm.insurance_charges) || 0;
    const hc = Number(quoteForm.hazard_charge) || 0;
    const discount = Number(quoteForm.discount) || 0;

    if (vr < 0 || wc < 0 || fc < 0 || ic < 0 || hc < 0 || discount < 0) {
      alert('Values cannot be negative.');
      return;
    }
    
    const totalCharges = vr + wc + fc + ic + hc;
    if (discount > totalCharges) {
      alert('Discount cannot exceed the total amount.');
      return;
    }
    
    const subtotal = totalCharges - discount;
    if (subtotal <= 0) {
      alert('Pricing is mandatory. Final quote value must be greater than 0.');
      return;
    }
    
    try {
      const res = await brokerService.submitQuote(selectedBooking.id, {
        vehicle_rate: Number(quoteForm.vehicle_rate) || 0,
        weight_charges: Number(quoteForm.weight_charges) || 0,
        fuel_charges: Number(quoteForm.fuel_charges) || 0,
        insurance_charges: Number(quoteForm.insurance_charges) || 0,
        hazard_charge: Number(quoteForm.hazard_charge) || 0,
        discount: Number(quoteForm.discount) || 0,
      });
      if (res.success) {
        setQuoteModalOpen(false);
        setActiveTab('QUOTATIONS');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to submit quote');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'ACCEPTED': return <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center gap-1 w-max"><CheckCircle2 className="h-3 w-3" /> Accepted</span>;
      case 'REJECTED': return <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-red-50 text-red-600 border border-red-100 flex items-center gap-1 w-max"><XCircle className="h-3 w-3" /> Rejected</span>;
      case 'SENT': return <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-amber-50 text-amber-600 border border-amber-100 flex items-center gap-1 w-max"><Clock className="h-3 w-3" /> Awaiting Decision</span>;
      default: return <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200 w-max">{status}</span>;
    }
  };

  const getCustomerName = (req) => {
    const c = req.customer;
    if (!c) return 'Guest';
    if (c.company_name && c.company_name !== 'undefined') return c.company_name;
    if (c.user?.first_name && c.user.first_name !== 'undefined') {
      return `${c.user.first_name} ${c.user.last_name && c.user.last_name !== 'undefined' ? c.user.last_name : ''}`.trim();
    }
    return c.user?.email || 'Guest';
  };

  const filteredRequests = requests.filter(req => {
    const name = getCustomerName(req).toLowerCase();
    return req.id.toLowerCase().includes(search.toLowerCase()) || name.includes(search.toLowerCase());
  });

  // Live calculation for modal
  const liveSubtotal = Number(quoteForm.vehicle_rate || 0) + 
                       Number(quoteForm.weight_charges || 0) + 
                       Number(quoteForm.fuel_charges || 0) + 
                       Number(quoteForm.insurance_charges || 0) + 
                       Number(quoteForm.hazard_charge || 0) - 
                       Number(quoteForm.discount || 0);
  const liveBrokerFee = liveSubtotal * 0.05;
  const livePlatformFee = liveSubtotal * 0.10;
  const liveTax = liveSubtotal * 0.15;
  const liveGrandTotal = liveSubtotal > 0 ? (liveSubtotal + liveBrokerFee + livePlatformFee + liveTax) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Quote Requests</h1>
          <p className="text-sm text-slate-500 font-medium">Review customer booking requests and submit official quotations</p>
        </div>
        <div className="flex bg-slate-200/60 p-1.5 rounded-2xl border border-slate-200 shadow-inner shrink-0 w-full sm:w-auto min-w-[340px]">
          <button
            onClick={() => setActiveTab('REQUESTS')}
            className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 text-[11px] font-black uppercase tracking-widest rounded-xl transition-all duration-300 ${
              activeTab === 'REQUESTS' 
                ? 'bg-white text-amber-600 shadow-md shadow-slate-200/50 scale-[1.02] ring-1 ring-slate-900/5' 
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
            }`}
          >
            Pending Requests
          </button>
          <button
            onClick={() => setActiveTab('QUOTATIONS')}
            className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 text-[11px] font-black uppercase tracking-widest rounded-xl transition-all duration-300 ${
              activeTab === 'QUOTATIONS' 
                ? 'bg-white text-emerald-600 shadow-md shadow-slate-200/50 scale-[1.02] ring-1 ring-slate-900/5' 
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
            }`}
          >
            Sent Quotes
          </button>
        </div>
      </div>

      {activeTab === 'REQUESTS' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {loadingReqs ? (
            <div className="p-16 text-center text-slate-500 font-medium">Loading requests...</div>
          ) : filteredRequests.length === 0 ? (
            <div className="p-16 text-center text-slate-500 font-medium">No pending requests found.</div>
          ) : (
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 font-black uppercase tracking-wider">Booking Info</th>
                  <th className="px-5 py-3 font-black uppercase tracking-wider">Route</th>
                  <th className="px-5 py-3 font-black uppercase tracking-wider text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRequests.map(req => (
                  <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-900">ID: {req.id.substring(0,8)}</p>
                      <p className="text-slate-500 mt-0.5">{getCustomerName(req)}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-700 truncate max-w-[200px]">{req.pickup_address}</p>
                      <p className="text-slate-400 mt-0.5 truncate max-w-[200px]">to {req.delivery_address}</p>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button 
                        onClick={() => handleCreateQuoteClick(req)}
                        className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black uppercase tracking-wider rounded-xl transition-colors"
                      >
                        Create Quote
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {loadingQuotes ? (
            <div className="p-16 text-center text-slate-500 font-medium">Loading quotations...</div>
          ) : quotes.length === 0 ? (
            <div className="p-16 text-center text-slate-500 font-medium">No prepared quotations yet.</div>
          ) : (
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 font-black uppercase tracking-wider">Date</th>
                  <th className="px-5 py-3 font-black uppercase tracking-wider">Booking ID</th>
                  <th className="px-5 py-3 font-black uppercase tracking-wider">Customer</th>
                  <th className="px-5 py-3 font-black uppercase tracking-wider">Total Amount</th>
                  <th className="px-5 py-3 font-black uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {quotes.map((quote) => (
                  <tr key={quote.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-4 text-slate-600 font-semibold">{new Date(quote.created_at).toLocaleDateString()}</td>
                    <td className="px-5 py-4 font-black text-slate-900">{quote.booking_id.substring(0,8)}</td>
                    <td className="px-5 py-4 text-slate-700 font-bold">{quote.booking?.customer?.user?.first_name}</td>
                    <td className="px-5 py-4 text-amber-600 font-black">R{Number(quote.grand_total).toFixed(2)}</td>
                    <td className="px-5 py-4">{getStatusBadge(quote.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {quoteModalOpen && selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 my-4">
            <h3 className="text-lg font-black text-slate-900 mb-3 tracking-tight">Prepare Quotation</h3>
            
            {/* Booking Details Section */}
            <div className="bg-slate-50 rounded-xl p-3 mb-4 border border-slate-100 space-y-2">
              <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1 border-b border-slate-200 pb-1">Booking Details</h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase">Route</p>
                  <p className="text-[11px] font-semibold text-slate-700 mt-0.5 truncate">{selectedBooking.pickup_address?.split(',')[0]} → {selectedBooking.delivery_address?.split(',')[0]}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase">Distance / Duration</p>
                  <p className="text-[11px] font-semibold text-slate-700 mt-0.5">{selectedBooking.estimated_distance || '--'} km / {selectedBooking.estimated_duration_mins ? `${Math.floor(selectedBooking.estimated_duration_mins/60)}h ${selectedBooking.estimated_duration_mins%60}m` : '--'}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase">Vehicle Requested</p>
                  <p className="text-[11px] font-semibold text-slate-700 mt-0.5">{selectedBooking.requested_vehicle || 'Any'}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase">Cargo & Weight</p>
                  <p className="text-[11px] font-semibold text-slate-700 mt-0.5">{selectedBooking.cargo_name || 'N/A'} • {selectedBooking.weight || 0} Tons</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-[9px] font-black text-slate-500 uppercase tracking-wider mb-1">Vehicle Base Rate (R)</label>
                <input type="number" name="vehicle_rate" value={quoteForm.vehicle_rate} onChange={handleQuoteChange} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 text-xs font-semibold transition-all outline-none" />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-[9px] font-black text-slate-500 uppercase tracking-wider mb-1">Weight Charges (R)</label>
                <input type="number" name="weight_charges" value={quoteForm.weight_charges} onChange={handleQuoteChange} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 text-xs font-semibold transition-all outline-none" />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-[9px] font-black text-slate-500 uppercase tracking-wider mb-1">Fuel Surcharge (R)</label>
                <input type="number" name="fuel_charges" value={quoteForm.fuel_charges} onChange={handleQuoteChange} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 text-xs font-semibold transition-all outline-none" />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-[9px] font-black text-slate-500 uppercase tracking-wider mb-1">Insurance (R)</label>
                <input type="number" name="insurance_charges" value={quoteForm.insurance_charges} onChange={handleQuoteChange} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 text-xs font-semibold transition-all outline-none" />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-[9px] font-black text-slate-500 uppercase tracking-wider mb-1">Hazard Charge (R)</label>
                <input type="number" name="hazard_charge" value={quoteForm.hazard_charge} onChange={handleQuoteChange} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 text-xs font-semibold transition-all outline-none" />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-[9px] font-black text-slate-500 uppercase tracking-wider mb-1">Discount (R)</label>
                <input type="number" name="discount" value={quoteForm.discount} onChange={handleQuoteChange} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 text-xs font-semibold transition-all outline-none" />
              </div>
            </div>
            
            <div className="mt-4 p-3 bg-amber-50 border border-amber-100 rounded-lg">
              <div className="flex justify-between items-center mb-1">
                <span className="text-[11px] text-amber-700 font-semibold">Subtotal</span>
                <span className="text-[11px] text-amber-900 font-bold">R{liveSubtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-[10px] text-amber-600/80 font-medium">Fees & Tax (30%)</span>
                <span className="text-[10px] text-amber-800 font-semibold">+R{(liveGrandTotal - liveSubtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center border-t border-amber-200 pt-2">
                <span className="text-xs text-amber-900 font-black">Estimated Grand Total</span>
                <span className="text-base text-amber-600 font-black">R{liveGrandTotal.toFixed(2)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setQuoteModalOpen(false)} className="px-4 py-2 text-[11px] font-black uppercase tracking-wider text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors">Cancel</button>
              <button onClick={handleSubmitQuote} className="px-4 py-2 text-[11px] font-black uppercase tracking-wider bg-slate-900 text-white hover:bg-slate-800 rounded-lg transition-all shadow-md shadow-slate-900/10">Submit Quote</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
