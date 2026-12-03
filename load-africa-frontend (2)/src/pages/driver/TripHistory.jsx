import React, { useState, useEffect } from 'react';
import { 
  History, DollarSign, Truck, MapPin, Calendar, ArrowRight, 
  Search, Phone, CheckCircle2, ChevronRight, Eye, RefreshCw,
  Package, FileText, ArrowUpRight, Clock
} from 'lucide-react';
import { driverService } from '../../services/driverService';
import { Modal, Button, Card } from '../../components/ui';

export default function TripHistory() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await driverService.getDriverHistory();
      if (res.success && Array.isArray(res.data)) {
        setTrips(res.data);
      }
    } catch (err) {
      console.error('Failed to load trip history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const totalEarnings = trips.reduce((acc, t) => acc + (Number(t.earnings) || 0), 0);
  const totalKm = trips.reduce((acc, t) => acc + (Number(t.distanceKm) || 0), 0);

  const filteredTrips = trips.filter(t => {
    const q = search.toLowerCase();
    return (
      t.cargoName?.toLowerCase().includes(q) ||
      t.trackingNumber?.toLowerCase().includes(q) ||
      t.pickupAddress?.toLowerCase().includes(q) ||
      t.deliveryAddress?.toLowerCase().includes(q) ||
      t.customerName?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 animate-fadeIn pb-12 max-w-6xl mx-auto text-left">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <History className="h-6 w-6 text-amber-500" /> Trip History & Completed Loads
          </h1>
          <p className="text-xs font-semibold text-slate-500 mt-1">
            Review all completed delivery trips, track payouts, and view past customer load assignments.
          </p>
        </div>
        <button
          onClick={fetchHistory}
          className="self-start sm:self-auto px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 shadow-sm flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Top Lifetime Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <span className="block text-[10px] font-black uppercase text-slate-400 tracking-wider">Total Lifetime Earnings</span>
            <h3 className="text-xl font-black text-slate-900">
              R {totalEarnings.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <span className="block text-[10px] font-black uppercase text-slate-400 tracking-wider">Completed Trips</span>
            <h3 className="text-xl font-black text-slate-900">{trips.length} Trips</h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <span className="block text-[10px] font-black uppercase text-slate-400 tracking-wider">Total Distance Covered</span>
            <h3 className="text-xl font-black text-slate-900">{totalKm.toFixed(0)} km</h3>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
        <Search className="w-4 h-4 text-slate-400 shrink-0" />
        <input
          type="text"
          placeholder="Search by cargo name, tracking code, destination, or customer..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full text-xs font-semibold text-slate-800 bg-transparent focus:outline-none placeholder:text-slate-400"
        />
      </div>

      {/* Trip List / Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 font-bold text-xs flex flex-col items-center gap-3">
            <RefreshCw className="h-6 w-6 animate-spin text-amber-500" />
            <span>Loading completed trip records...</span>
          </div>
        ) : filteredTrips.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-2">
            <History className="h-10 w-10 text-slate-300 mx-auto" />
            <h4 className="font-bold text-slate-800 text-sm">No Completed Trips Yet</h4>
            <p className="text-xs text-slate-400">
              When you accept load offers and complete deliveries, your full earnings and route logs will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTrips.map(trip => (
              <div 
                key={trip.id} 
                className="p-5 sm:p-6 hover:bg-slate-50/70 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                {/* Left: Cargo & Route Information */}
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase rounded-full border border-emerald-200">
                      Completed
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-400">{trip.trackingNumber}</span>
                    <span className="text-[11px] text-slate-400 font-medium">·</span>
                    <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {trip.completedAt ? new Date(trip.completedAt).toLocaleDateString() : 'Recent'}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-black text-slate-900 leading-tight">{trip.cargoName}</h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      {trip.cargoType} • {trip.weightDisplay || `${trip.weightKg || 1.5} Tons`} • {trip.distanceKm} km
                    </p>
                  </div>

                  {/* Route points */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-semibold pt-1">
                    <div className="flex items-start gap-2 text-slate-700">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 mt-1 shrink-0" />
                      <span className="truncate" title={trip.pickupAddress}>From: {trip.pickupAddress}</span>
                    </div>
                    <div className="flex items-start gap-2 text-slate-700">
                      <span className="h-2 w-2 rounded-full bg-red-500 mt-1 shrink-0" />
                      <span className="truncate" title={trip.deliveryAddress}>To: {trip.deliveryAddress}</span>
                    </div>
                  </div>
                </div>

                {/* Right: Earnings Payout */}
                <div className="flex sm:items-center justify-between lg:justify-end gap-6 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                  {/* Earnings card */}
                  <div className="text-left lg:text-right">
                    <span className="block text-[9px] font-black uppercase text-slate-400 tracking-wider">Driver Payout</span>
                    <span className="text-lg font-black text-emerald-600">
                      R {Number(trip.earnings).toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className="block text-[10px] text-slate-400 font-medium mt-0.5">Credited to Wallet</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Trip Details Modal */}
      {selectedTrip && (
        <Modal
          isOpen={detailsOpen}
          onClose={() => setDetailsOpen(false)}
          title={`Trip Summary: ${selectedTrip.trackingNumber}`}
        >
          <div className="space-y-5 text-left text-xs">
            {/* Top Payout Highlight */}
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between">
              <div>
                <span className="block text-[10px] font-black uppercase text-emerald-800 tracking-wider">Total Driver Payout</span>
                <span className="text-2xl font-black text-emerald-700">
                  R {Number(selectedTrip.earnings).toFixed(2)}
                </span>
              </div>
              <span className="px-3 py-1 bg-emerald-600 text-white text-[10px] font-black rounded-full uppercase">
                Paid / Settled
              </span>
            </div>

            {/* Route Details */}
            <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div>
                <span className="block text-[9px] font-black uppercase text-slate-400">Pickup Address</span>
                <p className="text-xs font-bold text-slate-900 mt-0.5">{selectedTrip.pickupAddress}</p>
              </div>
              <div>
                <span className="block text-[9px] font-black uppercase text-slate-400">Delivery Address</span>
                <p className="text-xs font-bold text-slate-900 mt-0.5">{selectedTrip.deliveryAddress}</p>
              </div>
            </div>

            {/* Cargo Specs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="block text-[9px] font-black uppercase text-slate-400">Cargo Type</span>
                <span className="text-xs font-bold text-slate-800">{selectedTrip.cargoName}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="block text-[9px] font-black uppercase text-slate-400">Total Distance</span>
                <span className="text-xs font-bold text-slate-800">{selectedTrip.distanceKm} km</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="block text-[9px] font-black uppercase text-slate-400">Vehicle Assigned</span>
                <span className="text-xs font-bold text-slate-800">{selectedTrip.vehiclePlate}</span>
              </div>
            </div>

            {/* Customer Privacy Protection in Completed Trip */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
              <div>
                <span className="block text-[9px] font-black uppercase text-slate-400">Shipper / Customer</span>
                <p className="text-xs font-bold text-slate-900 mt-0.5">{selectedTrip.customerName}</p>
                <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Phone: Contact Hidden (Trip Completed)</p>
              </div>
              <span className="px-2.5 py-1 bg-slate-200 text-slate-600 text-[10px] font-black rounded-lg uppercase">
                Privacy Protected
              </span>
            </div>

            <div className="pt-2 flex justify-end">
              <Button onClick={() => setDetailsOpen(false)} className="bg-slate-900 text-white text-xs font-bold">
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

    </div>
  );
}
