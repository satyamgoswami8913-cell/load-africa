import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Truck, MapPin, Package, Clock, ChevronRight, CreditCard, 
  XCircle, CheckCircle2, Navigation, AlertTriangle, Loader2 
} from 'lucide-react';
import { Card, Badge, Table, Button } from '../../components/ui';
import { bookingService } from '../../services/bookingService';
import { customerService } from '../../services/customerService';

export default function ActiveDeliveries() {
  const navigate = useNavigate();
  const [activeLoads, setActiveLoads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmingId, setConfirmingId] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  
  // Cancel / Reject Modal state
  const [cancelModal, setCancelModal] = useState({ open: false, bookingId: null, cargoName: '' });

  useEffect(() => {
    fetchActiveLoads();
  }, []);

  const fetchActiveLoads = async () => {
    try {
      setLoading(true);
      const res = await bookingService.getCustomerBookingsHistory();
      if (res.success && res.data) {
        const activeStatuses = [
          'CUSTOMER_ACCEPTED', 'TRANSPORTER_SEARCHING', 'TRANSPORTER_FOUND', 
          'ETA_CALCULATED', 'PAYMENT_PENDING', 'PAYMENT_RECEIVED', 
          'FLEET_ASSIGNED', 'DRIVER_ASSIGNED', 'DRIVER_EN_ROUTE', 'ARRIVED_PICKUP', 
          'PICKUP_SCHEDULED', 'PICKUP_ARRIVED', 'PICKED_UP', 'IN_TRANSIT', 
          'DELIVERED', 'POD_UPLOADED', 'POD_VERIFIED', 'MANUAL_ACTION_REQUIRED'
        ];
        const active = res.data.filter(l => activeStatuses.includes(l.status));
        setActiveLoads(active);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmDelivery = async (bookingId) => {
    try {
      setConfirmingId(bookingId);
      const res = await bookingService.updateBookingStatus(bookingId, 'COMPLETED', 'Customer confirmed cargo receipt.');
      if (res.success) {
        alert('Delivery confirmed! Final invoice generated and payout split completed.');
        await fetchActiveLoads();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to confirm delivery');
    } finally {
      setConfirmingId(null);
    }
  };

  const handleOpenCancel = (booking) => {
    setCancelModal({
      open: true,
      bookingId: booking.id,
      cargoName: booking.cargo_name || 'Cargo Shipment'
    });
  };

  const handleConfirmCancel = async () => {
    const bookingId = cancelModal.bookingId;
    if (!bookingId) return;

    try {
      setActionLoading(bookingId);
      const res = await customerService.rejectQuote(bookingId, 'Customer cancelled booking prior to payment.');
      if (res.success) {
        setCancelModal({ open: false, bookingId: null, cargoName: '' });
        await fetchActiveLoads();
      } else {
        alert(res.message || 'Failed to cancel booking');
      }
    } catch (err) {
      console.error("Failed to cancel booking", err);
      alert('An error occurred while cancelling the booking.');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusBadge = (status) => {
    const s = status ? status.toUpperCase() : 'DRAFT';
    switch (s) {
      case 'PAYMENT_PENDING':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            Payment Pending
          </span>
        );
      case 'IN_TRANSIT':
      case 'PICKED_UP':
      case 'LOADING':
      case 'DRIVER_EN_ROUTE':
      case 'ARRIVED_PICKUP':
        return <Badge status="in_transit" />;
      case 'DELIVERED':
      case 'POD_UPLOADED':
      case 'POD_VERIFIED':
        return <Badge status="completed" />;
      default:
        return <Badge status="assigned" />;
    }
  };

  return (
    <div className="space-y-6 text-left animate-fadeIn pb-12">
      
      <div>
        <h2 className="text-2xl font-black text-slate-900 tracking-tight">Active Deliveries</h2>
        <p className="text-xs text-slate-500 font-medium">Manage and track your commercial cargo shipments currently transiting corridors.</p>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-500 font-medium flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
          <span>Loading active deliveries...</span>
        </div>
      ) : activeLoads.length === 0 ? (
        <Card className="p-8 text-center space-y-4 max-w-md mx-auto rounded-3xl border border-slate-200">
          <div className="inline-flex p-4 bg-amber-50 text-amber-600 rounded-2xl border border-amber-100">
            <Truck className="h-8 w-8" />
          </div>
          <div>
            <h4 className="font-bold text-slate-800 text-base">No Active Deliveries</h4>
            <p className="text-xs text-slate-400 font-medium mt-1">You currently have no active freight transiting or awaiting payment.</p>
          </div>
          <Button onClick={() => navigate('/customer/create-booking')} className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs">
            + Create New Booking
          </Button>
        </Card>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden text-xs">
          <Table headers={['Cargo Shipment', 'Route Details', 'Budget & Weight', 'Status', 'Actions']}>
            {activeLoads.map((load) => {
              const assignment = load.assignments?.find(a => a.status === 'ACTIVE') || load.assignments?.[0];
              const driverName = assignment?.driver?.user 
                ? `${assignment.driver.user.first_name} ${assignment.driver.user.last_name || ''}` 
                : (load.status === 'PAYMENT_PENDING' ? 'Awaiting payment to dispatch' : 'Awaiting dispatch');

              const isPaymentPending = load.status === 'PAYMENT_PENDING';
              const isLiveTrackingAvailable = ['DRIVER_EN_ROUTE', 'ARRIVED_PICKUP', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED'].includes(load.status);

              return (
                <tr key={load.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      <div className={`p-2.5 rounded-2xl shrink-0 ${isPaymentPending ? 'bg-amber-50 text-amber-600 border border-amber-200' : 'bg-slate-100 text-slate-600'}`}>
                        <Package className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 text-sm">{load.cargo_name}</p>
                        <span className="text-[10px] text-slate-400 font-mono font-medium">
                          {load.tracking_number || `BK-${load.id.slice(0, 8)}`}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-4 max-w-xs">
                    <div className="space-y-1 font-semibold">
                      <p className="truncate text-slate-800">From: {load.pickup_address?.split(',')[0]}</p>
                      <p className="truncate text-slate-800">To: {load.delivery_address?.split(',')[0]}</p>
                      <p className="text-[10px] text-slate-400 font-medium pt-0.5">Driver: {driverName}</p>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <p className="font-black text-slate-900 text-sm">R{load.quotes?.[0]?.grand_total ? Number(load.quotes[0].grand_total).toFixed(2) : '0.00'}</p>
                    <span className="text-slate-400 font-medium text-[11px]">{load.weight} tons</span>
                  </td>
                  <td className="py-4 px-4">
                    {getStatusBadge(load.status)}
                    <span className="block text-[9px] text-slate-400 font-bold uppercase mt-1 tracking-wider">{load.status.replace(/_/g, ' ')}</span>
                  </td>
                  <td className="py-4 px-4 text-right">
                    <div className="flex justify-end items-center gap-2 flex-wrap">
                      
                      {/* 1. Payment Pending: Show Pay Now & Reject / Cancel */}
                      {isPaymentPending && (
                        <>
                          <button 
                            onClick={() => handleOpenCancel(load)}
                            disabled={actionLoading === load.id}
                            className="px-3 py-1.5 border border-red-200 hover:bg-red-50 text-red-600 font-bold text-xs rounded-xl transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            title="Cancel Booking"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject
                          </button>
                          <button 
                            onClick={() => navigate(`/customer/payment/${load.id}`)}
                            className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            Pay Now
                          </button>
                        </>
                      )}

                      {/* 2. POD Verified: Confirm Receipt */}
                      {load.status === 'POD_VERIFIED' && (
                        <Button 
                          onClick={() => handleConfirmDelivery(load.id)}
                          size="sm"
                          disabled={confirmingId === load.id}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[10px] uppercase"
                        >
                          {confirmingId === load.id ? 'Confirming...' : 'Confirm Receipt'}
                        </Button>
                      )}

                      {/* 3. Live Transits: Show Track Live */}
                      {isLiveTrackingAvailable && (
                        <button 
                          onClick={() => navigate(`/customer/tracking/${load.id}`)}
                          className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-sm transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          Track Live
                        </button>
                      )}

                      {/* 4. Common: View Details */}
                      <button 
                        onClick={() => navigate(`/customer/booking-details/${load.id}`)}
                        className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
                      >
                        View Details
                      </button>

                    </div>
                  </td>
                </tr>
              );
            })}
          </Table>
        </div>
      )}

      {/* Cancel / Reject Confirmation Modal */}
      {cancelModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 text-left space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <div className="p-2.5 bg-red-50 rounded-2xl border border-red-100">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Cancel & Reject Booking?</h3>
                <p className="text-xs text-slate-400 font-medium">This action will cancel the pending dispatch.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 font-medium bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
              Are you sure you want to cancel the shipment for <strong className="text-slate-900">{cancelModal.cargoName}</strong>? The allocated transporter slot will be released.
            </p>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCancelModal({ open: false, bookingId: null, cargoName: '' })}
                className="flex-1 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                Keep Booking
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={actionLoading !== null}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 text-white font-black text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
