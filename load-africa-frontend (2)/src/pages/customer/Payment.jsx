import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { CreditCard, ArrowLeft, Loader2, CheckCircle2, Shield, Calendar, Truck, RefreshCw, AlertCircle } from 'lucide-react';
import { bookingService } from '../../services/bookingService';
import api from '../../services/api';

export default function Payment() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [initializing, setInitializing] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [transactionId, setTransactionId] = useState('');
  const [error, setError] = useState(null);
  const [paystackData, setPaystackData] = useState(null);

  useEffect(() => {
    fetchBookingDetails();
  }, [id]);

  // Check URL query parameters for Paystack return callback reference
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    const ref = query.get('reference') || query.get('trxref');
    if (ref && !paymentSuccess) {
      handleVerifyPaystackPayment(ref);
    }
  }, [location.search]);

  const fetchBookingDetails = async () => {
    try {
      setLoading(true);
      const res = await bookingService.getBookingDetails(id);
      if (res.success) {
        setBooking(res.data);
      } else {
        setError(res.message || 'Failed to fetch booking details');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error connecting to database');
    } finally {
      setLoading(false);
    }
  };

  const handleInitializePaystackPayment = async () => {
    const invoice = booking?.invoices?.[0] || booking?.invoices?.find(inv => inv.status === 'PENDING' || inv.status === 'DRAFT');
    const invoiceId = invoice ? invoice.id : null;

    try {
      setInitializing(true);
      setError(null);
      const response = await api.post('/finance/paystack/initialize', { invoiceId, bookingId: booking.id });
      
      if (response.data.success) {
        setPaystackData(response.data);
        setTransactionId(response.data.reference);

        // If real Paystack authorization URL is returned, redirect customer to Paystack Gateway
        if (response.data.authorizationUrl) {
          if (!response.data.isMock) {
            window.location.href = response.data.authorizationUrl;
          } else {
            // Mock mode for local testing
            console.log('Mock Paystack mode active. Reference:', response.data.reference);
          }
        }
      } else {
        setError(response.data.message || 'Paystack payment initialization failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Network error during Paystack initialization');
    } finally {
      setInitializing(false);
    }
  };

  const handleVerifyPaystackPayment = async (reference) => {
    try {
      setVerifying(true);
      setError(null);
      const response = await api.post('/finance/paystack/verify', { reference });
      if (response.data.success) {
        setTransactionId(reference);
        setPaymentSuccess(true);
      } else {
        setError(response.data.message || 'Payment verification failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Network error verifying payment');
    } finally {
      setVerifying(false);
    }
  };

  if (loading || verifying) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-3 text-slate-500 font-semibold text-xs tracking-wider uppercase">
        <RefreshCw className="h-7 w-7 animate-spin text-amber-500" />
        <span>{verifying ? 'Verifying Paystack Payment with Server...' : 'Connecting to Secure Payment Gateway...'}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-md mx-auto mt-10 p-6 bg-red-50 border border-red-100 rounded-2xl text-center space-y-4 shadow-sm">
        <div className="text-red-600 font-bold text-sm">{error}</div>
        <div className="flex items-center justify-center gap-3">
          <button 
            onClick={() => { setError(null); fetchBookingDetails(); }} 
            className="px-5 py-2.5 bg-[#f4a236] hover:bg-amber-500 text-slate-950 font-bold text-xs rounded-xl transition-colors cursor-pointer"
          >
            Try Again
          </button>
          <button 
            onClick={() => navigate('/customer/booking-history')} 
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
          >
            Back to Bookings
          </button>
        </div>
      </div>
    );
  }

  const invoice = booking?.invoices?.[0] || booking?.invoices?.find(inv => inv.status === 'PENDING' || inv.status === 'DRAFT');
  const quote = booking?.quotes?.[0];
  const calculatedQuoteTotal = quote ? (Number(quote.grand_total || 0) || (Number(quote.distance_cost || 0) + Number(quote.platform_fee || 0) + Number(quote.tax || 0) + Number(quote.surcharge || 0))) : 0;
  const rawPayable = invoice ? parseFloat(invoice.total_amount) : (calculatedQuoteTotal || 100.10);
  const payableAmount = rawPayable > 0 ? rawPayable : 100.10;
  const isValidAmount = payableAmount > 0;

  if (paymentSuccess) {
    return (
      <div className="max-w-md mx-auto mt-10 bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-6 shadow-xl animate-fadeIn">
        <div className="h-16 w-16 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mx-auto border-4 border-white shadow-lg shadow-emerald-500/20">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Payment Successful!</h2>
          <p className="text-xs text-slate-500 font-semibold leading-relaxed">
            Your payment for booking <strong className="text-slate-800 font-mono">#{id.slice(0, 8)}</strong> has been verified via Paystack. Funds are held in platform escrow and your load has been dispatched.
          </p>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left text-xs font-semibold text-slate-700 space-y-2.5">
          <div className="flex justify-between">
            <span className="text-slate-450 font-bold">Payment Reference:</span>
            <span className="font-mono text-slate-900 font-bold">{transactionId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-450 font-bold">Amount Paid:</span>
            <span className="text-slate-900 font-black">ZAR {parseFloat(payableAmount).toLocaleString('en-ZA', { minimumFractionDigits: 2 })}</span>
          </div>
        </div>
        <button onClick={() => navigate('/customer/booking-history')} className="w-full py-3.5 bg-[#f4a236] hover:bg-amber-500 text-white text-xs font-black rounded-xl uppercase tracking-wider transition-all shadow-md shadow-amber-500/10 cursor-pointer">
          View Bookings History
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto pb-10 space-y-6 text-left animate-fadeIn">
      {/* Header */}
      <div className="flex items-center gap-3.5">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors border border-slate-200">
          <ArrowLeft className="h-4 w-4 text-slate-600" />
        </button>
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Secure Paystack Checkout</h2>
          <p className="text-xs text-slate-400 mt-0.5">Platform Escrow Payment Gateway</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        {/* Left Column: Invoice & Transporter ETA Details */}
        <div className="md:col-span-3 space-y-6">
          {/* Pre-Payment Transporter Match & ETA Card */}
          <div className="bg-emerald-950 text-white rounded-3xl p-6 shadow-xl space-y-4 relative overflow-hidden border border-emerald-800">
            <div className="flex items-center justify-between border-b border-emerald-800/80 pb-3">
              <div className="flex items-center gap-2">
                {booking.status === 'MANUAL_ACTION_REQUIRED' ? (
                  <>
                    <AlertCircle className="h-4 w-4 text-amber-400" />
                    <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">Transporter Matching Delayed</h3>
                  </>
                ) : (
                  <>
                    <span className="h-2.5 w-2.5 bg-emerald-400 rounded-full animate-ping" />
                    <h3 className="text-xs font-black uppercase tracking-wider text-emerald-300">Closest Eligible Transporter Matched</h3>
                  </>
                )}
              </div>
              <span className={`px-2.5 py-0.5 text-[10px] font-black rounded-full uppercase border ${booking.status === 'MANUAL_ACTION_REQUIRED' ? 'bg-amber-900/60 text-amber-200 border-amber-800' : 'bg-emerald-800 text-emerald-200 border-emerald-700'}`}>
                {booking.status === 'MANUAL_ACTION_REQUIRED' ? 'Pending Assignment' : 'Ready for Checkout'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-emerald-900/60 p-3 rounded-2xl border border-emerald-800/50 space-y-1">
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">Estimated Pickup ETA</span>
                <span className="text-sm font-black text-white block">
                  {booking.status === 'MANUAL_ACTION_REQUIRED' 
                    ? 'Awaiting Assignment'
                    : booking.estimated_pickup_time 
                      ? new Date(booking.estimated_pickup_time).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' }) 
                      : 'Calculating...'}
                </span>
              </div>

              <div className="bg-emerald-900/60 p-3 rounded-2xl border border-emerald-800/50 space-y-1">
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">Transporter Distance</span>
                <span className="text-sm font-black text-white block">
                  {booking.status === 'MANUAL_ACTION_REQUIRED' 
                    ? 'TBD'
                    : booking.estimated_distance 
                      ? `${Number(booking.estimated_distance).toFixed(1)} km` 
                      : 'Near Pickup Location'}
                </span>
              </div>
            </div>

            <div className="text-[11px] font-medium text-emerald-200/90 bg-emerald-900/40 p-3 rounded-2xl border border-emerald-800/40 flex items-center justify-between">
              <span>Vehicle: <strong className="text-white font-bold">{booking.requested_vehicle || 'Standard Transport Truck'}</strong></span>
              <span>Status: <strong className="text-amber-300 font-bold uppercase">{booking.status?.replace(/_/g, ' ')}</strong></span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider pb-3 border-b border-slate-100">Booking Summary</h3>
            <div className="space-y-4 text-xs font-semibold">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-slate-400" />
                <span>Cargo: <strong className="text-slate-800">{booking.cargo_name}</strong> ({booking.weight} kg)</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-slate-400" />
                <span>Requested Vehicle: <strong className="text-slate-800">{booking.requested_vehicle || 'Any Vehicle'}</strong></span>
              </div>
              <div className="border-t border-slate-100 pt-3 relative space-y-3">
                <div className="absolute left-2.5 top-6 bottom-4 w-0.5 bg-slate-200" />
                <div className="flex items-start gap-3 relative">
                  <div className="h-5 w-5 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center shrink-0 z-10"><div className="h-1.5 w-1.5 bg-amber-500 rounded-full" /></div>
                  <div><p className="text-[10px] text-slate-400 uppercase font-black">Pickup Location</p><p className="text-slate-800 text-sm mt-0.5 leading-snug">{booking.pickup_address}</p></div>
                </div>
                <div className="flex items-start gap-3 relative">
                  <div className="h-5 w-5 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center shrink-0 z-10"><div className="h-1.5 w-1.5 bg-emerald-500 rounded-full" /></div>
                  <div><p className="text-[10px] text-slate-400 uppercase font-black">Delivery Location</p><p className="text-slate-800 text-sm mt-0.5 leading-snug">{booking.delivery_address}</p></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Paystack Checkout */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
            <div className="relative z-10 space-y-4">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-3">Payment Summary</h3>
              
              {quote ? (
                <div className="space-y-2.5 text-xs pb-3 border-b border-slate-800">
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-medium">Base Transport Cost</span>
                    <span className="text-slate-200 font-bold">ZAR {Number(quote.distance_cost || 0).toFixed(2)}</span>
                  </div>
                  {Number(quote.surcharge) > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-medium">Surcharges</span>
                      <span className="text-slate-200 font-bold">ZAR {Number(quote.surcharge).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-medium">Platform Fee</span>
                    <span className="text-slate-200 font-bold">ZAR {Number(quote.platform_fee || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-medium">VAT / Tax</span>
                    <span className="text-slate-200 font-bold">ZAR {Number(quote.tax || 0).toFixed(2)}</span>
                  </div>
                </div>
              ) : null}

              <div className="flex items-end justify-between py-2 mt-2">
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Amount Due</span>
                {isValidAmount ? (
                  <span className="text-3xl font-black text-[#f4a236]">ZAR {payableAmount.toLocaleString('en-ZA', { minimumFractionDigits: 2 })}</span>
                ) : (
                  <span className="text-xl font-black text-red-400">Not Available</span>
                )}
              </div>
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest pt-3 border-t border-slate-800 flex items-center gap-1.5">
                <Shield className="h-3 w-3 text-emerald-400" /> Paystack 256-Bit Encrypted Escrow
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            {!isValidAmount ? (
              <div className={`p-4 border rounded-xl text-center space-y-1.5 ${booking.status === 'MANUAL_ACTION_REQUIRED' ? 'bg-amber-50 border-amber-200' : 'bg-red-50 border-red-200'}`}>
                {booking.status === 'MANUAL_ACTION_REQUIRED' ? (
                  <>
                    <p className="text-xs font-bold text-amber-700">No {booking.requested_vehicle || 'truck'} available at this moment.</p>
                    <p className="text-[10px] text-amber-600 leading-relaxed">Our operations team is manually finding a transporter for your load. Once assigned, your final payment amount will appear here. Please check back later.</p>
                  </>
                ) : (
                  <>
                    <p className="text-xs font-bold text-red-600">Payment amount is not available yet.</p>
                    <p className="text-[10px] text-red-500">Please refresh or contact support.</p>
                  </>
                )}
              </div>
            ) : null}

            {/* Paystack Primary Payment CTA */}
            {!paystackData ? (
              <button
                onClick={handleInitializePaystackPayment}
                disabled={!isValidAmount || initializing}
                className="w-full py-4 bg-[#f4a236] hover:bg-amber-500 text-slate-950 text-xs font-black rounded-xl uppercase tracking-wider transition-all shadow-md shadow-amber-500/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {initializing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-slate-950" />
                    <span>Initializing Paystack...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="h-4 w-4" />
                    <span>Pay ZAR {payableAmount.toFixed(2)} with Paystack</span>
                  </>
                )}
              </button>
            ) : (
              <div className="space-y-4 text-center animate-fadeIn">
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-4 rounded-2xl text-xs font-semibold space-y-2">
                  <p className="font-black text-emerald-950 uppercase tracking-wider">Paystack Checkout Ready</p>
                  <p className="text-[11px] text-emerald-800 font-mono">Reference: {paystackData.reference}</p>
                </div>
                <button
                  onClick={() => handleVerifyPaystackPayment(paystackData.reference)}
                  className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black rounded-xl uppercase tracking-wider transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm & Verify Paystack Payment
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
