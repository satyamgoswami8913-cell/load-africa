import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText, MapPin, Truck, CheckCircle2, XCircle, Clock, Loader2,
  Navigation, AlertCircle, ChevronRight, DollarSign, ArrowRight,
  RefreshCcw, Info
} from 'lucide-react';
import { customerService } from '../../services/customerService';
import { Modal, Button } from '../../components/ui';

const STATUS_CONFIG = {
  REQUEST_SUBMITTED: {
    label: 'Awaiting Broker Quote',
    color: 'text-blue-700 bg-blue-50 border-blue-200',
    dot: 'bg-blue-400',
  },
  QUOTE_PREPARED: {
    label: 'Awaiting Your Decision',
    color: 'text-amber-700 bg-amber-50 border-amber-200',
    dot: 'bg-amber-400',
  },
  QUOTE_SENT: {
    label: 'Awaiting Your Decision',
    color: 'text-amber-700 bg-amber-50 border-amber-200',
    dot: 'bg-amber-400',
  },
  QUOTE_ACCEPTED: {
    label: 'Accepted',
    color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    dot: 'bg-emerald-400',
  },
  DRIVER_SEARCHING: {
    label: 'Finding Transporter',
    color: 'text-amber-700 bg-amber-50 border-amber-200',
    dot: 'bg-amber-500 animate-ping',
  },
  DRIVER_OFFER_SENT: {
    label: 'Waiting for Driver Acceptance',
    color: 'text-amber-700 bg-amber-50 border-amber-200',
    dot: 'bg-amber-400',
  },
  BOOKING_CONFIRMED: {
    label: 'Booking Confirmed',
    color: 'text-blue-700 bg-blue-50 border-blue-200',
    dot: 'bg-blue-400',
  },
  PAYMENT_PENDING: {
    label: 'Payment Pending',
    color: 'text-amber-700 bg-amber-50 border-amber-200',
    dot: 'bg-amber-400',
  },
  PAYMENT_COMPLETED: {
    label: 'Payment Completed',
    color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    dot: 'bg-emerald-400',
  },
  PLANT_ASSIGNED: {
    label: 'Machine Assigned',
    color: 'text-blue-700 bg-blue-50 border-blue-200',
    dot: 'bg-blue-400',
  },
  REJECTED: {
    label: 'Rejected',
    color: 'text-red-700 bg-red-50 border-red-200',
    dot: 'bg-red-400',
  },
};

function QuoteCard({ booking, onAccept, onReject, actionLoading }) {
  const [expanded, setExpanded] = useState(false);
  const quote = booking.quotes?.[0];
  const cfg = STATUS_CONFIG[booking.status] || STATUS_CONFIG.QUOTE_PREPARED;
  const canAct = booking.status === 'QUOTE_PREPARED' || booking.status === 'QUOTE_SENT';

  const fmt = (val) =>
    val !== undefined && val !== null
      ? `R ${Number(val).toLocaleString('en-ZA', { minimumFractionDigits: 2 })}`
      : '—';

  const isPlantHire = booking.bookingType === 'Plant Hire' || booking.cargo_category === 'Plant Hire';

  const lineItems = quote
    ? (isPlantHire
      ? [
          { label: 'Base Machine Hire', value: quote.vehicle_rate || quote.distance_cost },
          { label: 'Mobilization / Delivery', value: quote.weight_charges },
          { label: 'Platform Escrow Fee', value: quote.platform_fee },
          { label: 'VAT (15%)', value: quote.tax },
        ].filter(Boolean)
      : [
          { label: 'Base / Vehicle Rate', value: quote.vehicle_rate },
          { label: 'Distance Charge', value: quote.distance_cost },
          { label: 'Fuel Surcharge', value: quote.fuel_charges },
          { label: 'Weight Charges', value: quote.weight_charges },
          { label: 'Insurance', value: quote.insurance_charges },
          { label: 'Broker Fee', value: quote.broker_fee },
          { label: 'Platform Fee', value: quote.platform_fee },
          { label: 'VAT (15%)', value: quote.tax },
          quote.discount > 0 && { label: 'Discount', value: -quote.discount },
        ].filter(Boolean))
    : [];

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all">
      {/* Card Header */}
      <div className="p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                isPlantHire ? 'bg-purple-100 text-purple-700 border border-purple-200' : 'bg-blue-100 text-blue-700 border border-blue-200'
              }`}>
                {isPlantHire ? 'Plant Hire' : (booking.bookingType || 'Transport')}
              </span>
              <p className="text-[10px] font-mono text-slate-400">
                {booking.id?.slice(0, 16)}...
              </p>
            </div>
            {/* Route or Machine details */}
            {isPlantHire ? (
              <div className="text-sm font-bold text-slate-800">
                {booking.cargo_name || `${booking.requested_vehicle || 'Machine'} (Plant Hire)`}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                <div className="flex items-center gap-1 truncate">
                  <div className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                  <span className="truncate">{booking.pickup_address?.split(',')[0]}</span>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <div className="flex items-center gap-1 truncate">
                  <div className="h-2 w-2 rounded-full bg-red-500 shrink-0" />
                  <span className="truncate">{booking.delivery_address?.split(',')[0]}</span>
                </div>
              </div>
            )}
          </div>
          {/* Status badge */}
          <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-1 rounded-lg border shrink-0 flex items-center gap-1 ${cfg.color}`}>
            <div className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
            {cfg.label}
          </span>
        </div>

        {/* Info pills */}
        <div className="flex flex-wrap gap-2">
          {isPlantHire ? (
            <>
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-100 rounded-lg text-[10px] font-semibold text-slate-600">
                <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                {booking.pickup_address || booking.siteAddress}
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-100 rounded-lg text-[10px] font-semibold text-slate-600">
                <Clock className="h-3 w-3 text-slate-400 shrink-0" />
                {booking.requested_vehicle || 'Plant Equipment'}
              </div>
            </>
          ) : (
            [
              { icon: Truck, text: booking.requested_vehicle || 'Any Vehicle' },
              booking.estimated_distance && { icon: Navigation, text: `${Number(booking.estimated_distance).toFixed(1)} km` },
              { icon: Clock, text: new Date(booking.created_at).toLocaleDateString('en-ZA') },
            ].filter(Boolean).map(({ icon: Icon, text }, i) => (
              <div key={i} className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-100 rounded-lg text-[10px] font-semibold text-slate-600">
                <Icon className="h-3 w-3 text-slate-400" />
                {text}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Quote Breakdown */}
      {quote ? (
        <>
          {/* Grand Total always visible */}
          <div className="mx-5 mb-3 bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Broker Quote</p>
              <p className="text-[10px] text-amber-600 font-medium mt-0.5">Official quotation prepared</p>
            </div>
            <div className="text-right">
              <p className="text-xl font-black text-amber-700">{fmt(quote.grand_total)}</p>
              <p className="text-[9px] text-amber-600 font-medium">incl. VAT</p>
            </div>
          </div>

          {/* Expandable breakdown */}
          <button
            onClick={() => setExpanded(v => !v)}
            className="w-full flex items-center justify-between px-5 py-2.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider hover:bg-slate-50 border-t border-slate-100 transition-colors"
          >
            View full breakdown
            <ChevronRight className={`h-3.5 w-3.5 transition-transform ${expanded ? 'rotate-90' : ''}`} />
          </button>

          {expanded && (
            <div className="px-5 pb-4 space-y-2 border-t border-slate-50 bg-slate-50/50">
              {lineItems.map(({ label, value }) => (
                Number(value) !== 0 && (
                  <div key={label} className="flex justify-between text-xs py-1">
                    <span className="text-slate-500 font-medium">{label}</span>
                    <span className={`font-bold ${Number(value) < 0 ? 'text-emerald-600' : 'text-slate-800'}`}>
                      {Number(value) < 0 ? `−${fmt(-value)}` : fmt(value)}
                    </span>
                  </div>
                )
              ))}
              <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-black">
                <span className="text-slate-700">Total</span>
                <span className="text-amber-600">{fmt(quote.grand_total)}</span>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="mx-5 mb-3 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-500 text-center font-medium">
          {booking.bookingType === 'Plant Hire' ? 'Awaiting broker quotation...' : 'Broker quote data unavailable'}
        </div>
      )}

      {/* Action buttons */}
      {canAct && (
        <div className="grid grid-cols-2 gap-3 p-4 border-t border-slate-100">
          <button
            onClick={() => onReject(booking.id)}
            disabled={actionLoading === booking.id}
            className="py-2.5 border-2 border-red-200 text-red-600 font-bold text-xs rounded-xl hover:bg-red-50 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <XCircle className="h-4 w-4" />
            Reject Quote
          </button>
          <button
            onClick={() => onAccept(booking.id)}
            disabled={actionLoading === booking.id}
            className="py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl flex items-center justify-center gap-2 transition-colors shadow-md shadow-amber-500/20 disabled:opacity-50"
          >
            {actionLoading === booking.id ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Accept & Confirm
          </button>
        </div>
      )}

      {['CUSTOMER_ACCEPTED', 'BOOKING_CONFIRMED', 'QUOTE_ACCEPTED', 'TRANSPORTER_SEARCHING', 'OFFER_SENT', 'TRANSPORTER_AVAILABLE', 'AVAILABILITY_CONFIRMED', 'PAYMENT_PENDING', 'PAYMENT_COMPLETED', 'PLANT_ASSIGNED', 'DRIVER_SEARCHING', 'TRANSPORTER_ASSIGNMENT', 'DRIVER_ASSIGNED'].includes(booking.status) ? (
        <div className="p-4 border-t border-slate-100 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
              {['TRANSPORTER_SEARCHING', 'OFFER_SENT'].includes(booking.status) ? (
                <><Loader2 className="h-4 w-4 animate-spin text-amber-500" /> <span className="text-amber-600">Searching for closest available transporter...</span></>
              ) : ['AVAILABILITY_CONFIRMED', 'PAYMENT_PENDING'].includes(booking.status) ? (
                <><CheckCircle2 className="h-4 w-4" /> Transporter confirmed! Ready for payment.</>
              ) : (
                <><CheckCircle2 className="h-4 w-4" /> {booking.bookingType === 'Plant Hire' ? 'Processing booking' : 'Quote accepted'}</>
              )}
            </div>
            <button
              onClick={() => window.location.href = `/customer/booking-details/${booking.id}`}
              className="text-[10px] font-bold text-amber-600 hover:text-amber-500 flex items-center gap-1"
            >
              View Details <ChevronRight className="h-3 w-3" />
            </button>
          </div>
          {['AVAILABILITY_CONFIRMED', 'PAYMENT_PENDING', 'DRIVER_ASSIGNED'].includes(booking.status) && (
            <button
              onClick={() => window.location.href = `/customer/payment/${booking.id}`}
              className="mt-2 py-2 bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 shadow-md shadow-emerald-500/20 w-full"
            >
              Proceed to Payment
            </button>
          )}
        </div>
      ) : booking.status === 'REJECTED' || booking.status === 'CANCELLED' ? (
        <div className="p-4 border-t border-red-100 bg-red-50/60 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-red-700 font-bold">
            <XCircle className="h-4 w-4 text-red-600 shrink-0" />
            <span>Quotation Declined & Slot Forfeited</span>
          </div>
          <button
            onClick={() => onReject(booking.id, true)} // dismiss
            className="px-3 py-1.5 bg-white hover:bg-red-100 border border-red-200 text-red-700 text-[10px] font-black rounded-lg transition-all cursor-pointer shadow-xs"
          >
            Remove from List
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default function MyQuotations() {
  const navigate = useNavigate();
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchQuotations();
  }, []);

  const fetchQuotations = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await customerService.getMyQuotations();
      if (res.success) {
        // Map database bookings to populate Plant Hire details from description
        const processedBookings = res.data.map(booking => {
          if (booking.cargo_category === 'Plant Hire') {
            let plantDetails = {};
            try {
              if (booking.description) {
                plantDetails = JSON.parse(booking.description);
              }
            } catch (e) {
              console.error("Error parsing plant description:", e);
            }
            return {
              ...booking,
              bookingType: 'Plant Hire',
              status: booking.status === 'QUOTE_REQUESTED' ? 'REQUEST_SUBMITTED' : booking.status,
              machineCategory: plantDetails.machineCategory || 'Plant',
              machineType: plantDetails.machineType || booking.requested_vehicle || 'Equipment',
              siteAddress: plantDetails.siteAddress || booking.pickup_address,
              durationValue: plantDetails.durationValue || '',
              durationUnit: plantDetails.durationUnit || 'Hours'
            };
          }
          return booking;
        });

        setQuotations(processedBookings);
      } else {
        setError(res.message || 'Failed to load quotations');
      }
    } catch (err) {
      setError('Unable to load quotations. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (bookingId) => {
    setActionLoading(bookingId);
    try {
      const res = await customerService.acceptQuote(bookingId);
      if (res.success) {
        setQuotations(prev =>
          prev.map(b => b.id === bookingId
            ? { ...b, status: 'PAYMENT_PENDING' }
            : b
          )
        );
      } else {
        alert(res.message || 'Failed to accept quote');
      }
    } catch (err) {
      alert('Failed to accept quote. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

  const [rejectConfirmModal, setRejectConfirmModal] = useState({ open: false, bookingId: null, amount: '' });
  const [lostSlotModal, setLostSlotModal] = useState({ open: false, bookingId: null });

  const handleOpenReject = async (bookingId, isDismiss = false) => {
    if (isDismiss) {
      // Optimistically remove from list
      setQuotations(prev => prev.filter(b => b.id !== bookingId));
      try {
        await customerService.dismissQuotation(bookingId);
      } catch (err) {
        console.error("Failed to dismiss quotation", err);
      }
      return;
    }
    const b = quotations.find(item => item.id === bookingId);
    const amt = b?.quotes?.[0]?.grand_total ? Number(b.quotes[0].grand_total).toFixed(2) : '';
    setRejectConfirmModal({ open: true, bookingId, amount: amt });
  };

  const handleConfirmReject = async () => {
    const bookingId = rejectConfirmModal.bookingId;
    if (!bookingId) return;

    setActionLoading(bookingId);
    try {
      const res = await customerService.rejectQuote(bookingId, 'Customer declined quotation');
      if (res.success) {
        setQuotations(prev =>
          prev.map(b => b.id === bookingId
            ? { ...b, status: 'REJECTED' }
            : b
          )
        );
        setRejectConfirmModal({ open: false, bookingId: null, amount: '' });
        setLostSlotModal({ open: true, bookingId });
      } else {
        alert(res.message || 'Failed to reject quote');
      }
    } catch (err) {
      alert('Failed to reject quote. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRemoveForfeited = async (bookingId) => {
    const targetId = bookingId || lostSlotModal.bookingId;
    setQuotations(prev => prev.filter(b => b.id !== targetId));
    setLostSlotModal({ open: false, bookingId: null });
    if (targetId) {
      try {
        await customerService.dismissQuotation(targetId);
      } catch (err) {
        console.error("Failed to dismiss forfeited quotation", err);
      }
    }
  };

  const filters = [
    { key: 'all', label: 'All' },
    { key: 'QUOTE_PREPARED', label: 'Pending Decision' },
    { key: 'BOOKING_CONFIRMED', label: 'Confirmed' },
    { key: 'REJECTED', label: 'Rejected' },
  ];

  const filtered = quotations.filter(q =>
    filter === 'all' || q.status === filter
  );

  const pendingCount = quotations.filter(q => q.status === 'QUOTE_PREPARED').length;

  return (
    <div className="space-y-6 max-w-3xl mx-auto pb-12">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight">My Quotations</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            System-generated instant quotations for your booking requests
          </p>
        </div>
        <div className="flex items-center gap-2">
          {pendingCount > 0 && (
            <div className="px-3 py-1.5 bg-amber-100 border border-amber-200 rounded-lg text-xs font-bold text-amber-800 flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
              {pendingCount} awaiting decision
            </div>
          )}
          <button
            onClick={fetchQuotations}
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors text-slate-500"
            title="Refresh"
          >
            <RefreshCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* How it works info */}
      <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
        <Info className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
        <div className="text-xs text-blue-700 font-medium">
          Your instant system quotation appears here. Review the price breakdown and <strong>Accept</strong> to trigger automated transporter matching and calculate your pickup ETA.
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {filters.map(({ key, label }) => {
          const count = key === 'all' ? quotations.length : quotations.filter(q => q.status === key).length;
          return (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all border ${
                filter === key
                  ? 'bg-amber-500 border-amber-500 text-slate-950 shadow-sm'
                  : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
              }`}
            >
              {label}
              {count > 0 && (
                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${
                  filter === key ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 text-slate-500'
                }`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-20 gap-3 text-slate-500 font-medium">
          <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
          Loading quotations...
        </div>
      ) : error ? (
        <div className="text-center py-16 space-y-3">
          <AlertCircle className="h-10 w-10 text-red-400 mx-auto" />
          <p className="text-sm font-bold text-slate-700">{error}</p>
          <button
            onClick={fetchQuotations}
            className="px-4 py-2 bg-amber-500 text-slate-950 font-bold text-xs rounded-xl hover:bg-amber-400 transition-colors"
          >
            Try Again
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 space-y-4">
          <div className="h-16 w-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto">
            <FileText className="h-8 w-8 text-slate-300" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-600">
              {filter === 'all' ? 'No quotations yet' : `No ${filters.find(f => f.key === filter)?.label?.toLowerCase()} quotations`}
            </p>
            <p className="text-xs text-slate-400 font-medium mt-1">
              {filter === 'all'
                ? 'Your instant system quotations will appear here when you submit a booking.'
                : 'Try a different filter.'}
            </p>
          </div>
          {filter === 'all' && (
            <button
              onClick={() => navigate('/customer/create-booking')}
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl uppercase tracking-wider transition-colors shadow-sm"
            >
              Create a Booking
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(booking => (
            <QuoteCard
              key={booking.id}
              booking={booking}
              onAccept={handleAccept}
              onReject={handleOpenReject}
              actionLoading={actionLoading}
            />
          ))}
        </div>
      )}

      {/* Rejection Confirmation Modal */}
      <Modal
        isOpen={rejectConfirmModal.open}
        onClose={() => setRejectConfirmModal({ open: false, bookingId: null, amount: '' })}
        title="Decline Quotation & Forfeit Delivery Slot"
      >
        <div className="space-y-4 text-left text-xs">
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-900">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sm text-rose-800">Forfeit Reserved Delivery Slot?</p>
              <p className="text-xs text-rose-700 mt-1">
                By declining this quotation of <strong className="font-mono font-black">R {rejectConfirmModal.amount}</strong>, this reserved transporter matching slot and promotional rate will be forfeited and released.
              </p>
            </div>
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={() => setRejectConfirmModal({ open: false, bookingId: null, amount: '' })}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all cursor-pointer"
            >
              Keep Quotation
            </button>
            <Button
              type="button"
              onClick={handleConfirmReject}
              disabled={!!actionLoading}
              className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-black py-2.5 rounded-xl shadow-md shadow-rose-600/20 cursor-pointer"
            >
              {actionLoading ? 'Declining...' : 'Yes, Decline & Forfeit'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Slot Forfeited / Lost Alert Popup */}
      <Modal
        isOpen={lostSlotModal.open}
        onClose={() => setLostSlotModal({ open: false, bookingId: null })}
        title="Quotation Declined — Slot Forfeited"
      >
        <div className="space-y-5 text-center text-xs">
          <div className="w-14 h-14 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
            <XCircle className="w-8 h-8" />
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base font-black text-slate-900">You have declined this quotation</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              This freight delivery slot and reserved rate have been forfeited and released. What would you like to do now?
            </p>
          </div>

          <div className="pt-3 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => handleRemoveForfeited()}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all cursor-pointer"
            >
              Remove from List
            </button>
            <Button
              type="button"
              onClick={() => {
                setLostSlotModal({ open: false, bookingId: null });
                navigate('/customer/create-booking');
              }}
              className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-2.5 rounded-xl shadow-md shadow-amber-500/20 cursor-pointer"
            >
              Request New Quotation
            </Button>
          </div>
        </div>
      </Modal>

    </div>
  );
}
