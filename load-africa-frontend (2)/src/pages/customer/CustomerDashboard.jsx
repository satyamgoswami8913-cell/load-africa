import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package, Truck, MapPin, Clock, CheckCircle2, Plus,
  ArrowRight, TrendingUp, DollarSign, Star, ChevronRight, Loader2
} from 'lucide-react';
import { customerService } from '../../services/customerService';
import { authService } from '../../services/authService';
import { bookingService } from '../../services/bookingService';

const fallbackQuickVehicles = [
  { name: 'Bakkie / Light Duty', capacity: '1 ton', icon: '🛻', desc: 'Parcels & light cargo' },
  { name: '4-Ton Truck', capacity: '4 ton', icon: '🚚', desc: 'Home & office moves' },
  { name: '8-Ton Truck', capacity: '8 ton', icon: '🚛', desc: 'Pallets & heavy cargo' },
  { name: '34-Ton Tri-Axle', capacity: '34 ton', icon: '🚜', desc: 'Bulk industrial loads' },
];

export default function CustomerDashboard() {
  const navigate = useNavigate();
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [popularVehicles, setPopularVehicles] = useState(fallbackQuickVehicles);
  
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const user = authService.getCurrentUser();

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await customerService.getDashboard();
        setDashboardData(res.data);
      } catch (error) {
        console.error('Failed to load dashboard data', error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();

    // Fetch dynamic categories from DB so any added vehicle by Admin or Fleet Owner appears here
    bookingService.getVehicleCategories()
      .then(res => {
        if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
          const mapped = res.data.map(cat => ({
            name: cat.name,
            capacity: cat.capacity_tons ? `${cat.capacity_tons} ton` : (cat.base_price_per_km ? `R${Number(cat.base_price_per_km).toFixed(0)}/km` : 'Available'),
            icon: cat.name.toLowerCase().includes('bike') ? '🏍️' 
                  : cat.name.toLowerCase().includes('bakkie') ? '🛻'
                  : cat.name.toLowerCase().includes('furniture') ? '🛋️'
                  : cat.name.toLowerCase().includes('tipper') ? '🚜'
                  : cat.name.toLowerCase().includes('cold') || cat.name.toLowerCase().includes('refrigerated') ? '❄️'
                  : '🚚',
            desc: cat.description || `Starting at R${Number(cat.base_price_per_km || 15).toFixed(0)}/km`
          }));
          setPopularVehicles(mapped);
        }
      })
      .catch(err => console.warn('Vehicle categories fetch fallback:', err));
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
      </div>
    );
  }

  const activeBookingsCount = dashboardData?.activeBookingsCount || 0;
  const totalBookings = dashboardData?.totalBookings || 0;
    const recentBookings = dashboardData?.recentBookings || [];

  // pendingQuotesCount counts bookings in QUOTE_PREPARED status specifically
  const pendingQuotesCount = dashboardData?.pendingQuotesCount || 0;

  const stats = [
    { label: 'Total Bookings', value: totalBookings.toString(), icon: Package, color: 'text-amber-500', bg: 'bg-amber-500/10', onClick: null },
    { label: 'Pending Quotes', value: pendingQuotesCount.toString(), icon: Clock, color: 'text-blue-500', bg: 'bg-blue-500/10', onClick: () => navigate('/customer/my-quotations'), badge: pendingQuotesCount > 0 },
    { label: 'Active Deliveries', value: activeBookingsCount.toString(), icon: Truck, color: 'text-emerald-500', bg: 'bg-emerald-500/10', onClick: () => navigate('/customer/active-deliveries') }
  ];

  return (
    <div className="space-y-6">

      {/* Welcome header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900">Good morning, {user?.firstName || 'Customer'} 👋</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">Here's what's happening with your shipments today.</p>
        </div>
        <button
          onClick={() => navigate('/customer/create-booking')}
          className="flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg shadow-amber-500/20"
        >
          <Plus className="h-3.5 w-3.5" />
          Book a Load
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              onClick={stat.onClick}
              className={`bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3 shadow-sm relative overflow-hidden ${stat.onClick ? 'cursor-pointer hover:border-amber-300 hover:shadow-md transition-all' : ''}`}
            >
              {stat.badge && (
                <div className="absolute top-2 right-2 h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
              )}
              <div className={`h-10 w-10 rounded-xl ${stat.bg} flex items-center justify-center shrink-0`}>
                <Icon className={`h-5 w-5 ${stat.color}`} />
              </div>
              <div>
                <p className="text-lg font-extrabold text-slate-900 leading-none">{stat.value}</p>
                <p className="text-[10px] text-slate-500 font-semibold mt-0.5">{stat.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pending Quotes alert banner */}
      {pendingQuotesCount > 0 && (
        <div
          onClick={() => navigate('/customer/my-quotations')}
          className="flex items-center justify-between gap-4 bg-amber-50 border border-amber-300 rounded-2xl px-5 py-4 cursor-pointer hover:bg-amber-100 transition-colors shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-amber-500 flex items-center justify-center shrink-0">
              <Star className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-black text-amber-900">
                {pendingQuotesCount} Quotation{pendingQuotesCount > 1 ? 's' : ''} Ready for Review
              </p>
              <p className="text-xs text-amber-700 font-medium">
                A broker has prepared your quote. Accept to confirm your booking.
              </p>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-amber-600 shrink-0" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Active Bookings (using recent for demo, filtered by status) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-800">Active Deliveries</h2>
            <button onClick={() => navigate('/customer/active-deliveries')} className="text-[10px] font-bold text-amber-500 hover:text-amber-600 flex items-center gap-1">
              View all <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          <div className="space-y-2.5">
            {recentBookings.filter(b => ['PAYMENT_PENDING', 'DRIVER_ASSIGNED', 'PICKUP_SCHEDULED', 'PICKUP_ARRIVED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'POD_UPLOADED', 'POD_VERIFIED'].includes(b.status)).length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500 bg-white border border-slate-200 rounded-2xl">
                No active deliveries at the moment.
              </div>
            ) : (
              recentBookings
                .filter(b => ['PAYMENT_PENDING', 'DRIVER_ASSIGNED', 'PICKUP_SCHEDULED', 'PICKUP_ARRIVED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'POD_UPLOADED', 'POD_VERIFIED'].includes(b.status))
                .map((booking) => (
                <div 
                  key={booking.id} 
                  onClick={() => navigate(`/customer/booking-details/${booking.id}`)}
                  className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm space-y-2.5 cursor-pointer hover:border-amber-400 hover:shadow-md transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPin className="h-3 w-3 text-amber-500" />
                        <span className="font-semibold truncate max-w-[120px]">{booking.pickup_address?.split(',')[0] || 'Pickup'}</span>
                        <ArrowRight className="h-3 w-3 shrink-0" />
                        <span className="font-semibold truncate max-w-[120px]">{booking.delivery_address?.split(',')[0] || 'Delivery'}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 font-medium">{booking.requested_vehicle || 'Any Vehicle'} · {booking.cargo_name}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide bg-blue-100 text-blue-700">
                        {booking.status?.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                  <p className="text-[9px] text-slate-400 font-mono">{booking.id}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-4">

                    {/* Quick Book panel */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col items-center justify-center text-center space-y-3 min-h-[160px]">
            <div className="h-12 w-12 rounded-full bg-amber-50 flex items-center justify-center shrink-0">
              <Truck className="h-6 w-6 text-amber-500" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold text-slate-800">Need to move cargo?</h3>
              <p className="text-[10px] text-slate-500 mt-1">Submit a request to receive a quote.</p>
            </div>
            <button
              onClick={() => navigate('/customer/create-booking')}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-sm"
            >
              Create Booking
            </button>
          </div>

          {/* Popular Vehicles */}
          <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm">
            <h3 className="text-xs font-extrabold text-slate-800 mb-2">Popular Vehicles</h3>
            <div className="space-y-2">
              {popularVehicles.map((v) => (
                <div 
                  key={v.name} 
                  className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-amber-50/50 hover:border-amber-200 border border-transparent cursor-pointer transition-all" 
                  onClick={() => navigate('/customer/create-booking', { state: { selectedVehicle: v.name } })}
                >
                  <span className="text-lg shrink-0">{v.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">{v.name}</p>
                    <p className="text-[9px] text-slate-400 truncate">{v.desc}</p>
                  </div>
                  <span className="text-[9px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded shrink-0">{v.capacity}</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* Booking History */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex items-center justify-between p-3 border-b border-slate-100">
          <h2 className="text-sm font-extrabold text-slate-800">Recent History</h2>
          <button onClick={() => navigate('/customer/booking-history')} className="text-[10px] font-bold text-amber-500 hover:text-amber-600 flex items-center gap-1">
            View all <ChevronRight className="h-3 w-3" />
          </button>
        </div>
        <div className="divide-y divide-slate-50">
          {recentBookings.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-500">No booking history yet.</div>
          ) : (
            recentBookings.map((b) => (
            <div 
              key={b.id} 
              onClick={() => navigate(`/customer/booking-details/${b.id}`)}
              className="flex items-center justify-between px-3 py-2.5 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="space-y-0.5 min-w-0 flex-1 mr-3">
                <p className="text-xs font-bold text-slate-800 truncate">{b.pickup_address?.split(',')[0] || 'Pickup'} → {b.delivery_address?.split(',')[0] || 'Delivery'}</p>
                <p className="text-[10px] text-slate-400">{b.requested_vehicle || 'Any Vehicle'} · {new Date(b.created_at).toLocaleDateString()}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs font-extrabold text-slate-800">R {b.quotes?.[0]?.grand_total || '—'}</p>
                <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">{b.status?.replace(/_/g, ' ')}</span>
              </div>
            </div>
          )))}
        </div>
      </div>

    </div>
  );
}
