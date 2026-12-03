import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Truck, User, Calendar, DollarSign, Loader2, Compass, ShieldCheck, Building, CheckCircle2 } from 'lucide-react';
import { adminService } from '../../services/adminService';
import LoadAfricaMap from '../../components/ui/LoadAfricaMap';
import { TrackingService } from '../../services/mapProvider/TrackingService';

export default function BookingDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [telemetry, setTelemetry] = useState(null);

  const fetchBooking = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await adminService.getBookingById(id);
      if (res.success) {
        setBooking(res.data);
        if (res.data.current_latitude && res.data.current_longitude) {
          setTelemetry({
            latitude: res.data.current_latitude,
            longitude: res.data.current_longitude,
            speed: 0,
            heading: 0
          });
        }
      } else {
        setError(res.message);
      }
    } catch (err) {
      setError('Failed to fetch booking details');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBooking();

    if (!id) return;
    
    // Subscribe to real-time driver coordinates
    TrackingService.subscribeToLiveLocation(id, (data) => {
      console.log('Admin received real-time telemetry:', data);
      setTelemetry(data);
    });

    return () => {
      TrackingService.unsubscribeFromLiveLocation(id);
    };
  }, [id]);

  if (isLoading) {
    return <div className="flex items-center justify-center p-12"><Loader2 className="h-8 w-8 text-amber-500 animate-spin" /></div>;
  }

  if (error || !booking) {
    return <div className="p-12 text-center text-red-500">{error || 'Booking not found'}</div>;
  }

  const assignment = booking.assignments && booking.assignments[0];
  let providerName = 'Unassigned / Auto-Matching';
  let assignedDriverName = 'Not Assigned Yet';
  let assignedVehicle = booking.requested_vehicle || 'Standard Fleet Truck';

  if (assignment) {
    if (assignment.driver) {
      assignedDriverName = `${assignment.driver.user?.first_name || ''} ${assignment.driver.user?.last_name || ''}`.trim() || 'Assigned Driver';
      providerName = assignment.fleet_owner?.company_name || 'Independent Transporter';
    } else if (assignment.fleet_owner) {
      providerName = assignment.fleet_owner.company_name || `${assignment.fleet_owner.user?.first_name || ''} ${assignment.fleet_owner.user?.last_name || ''}`;
      assignedDriverName = 'Fleet Assigned Driver';
    }
    if (assignment.vehicle) {
      assignedVehicle = `${assignment.vehicle.registration_number} (${assignment.vehicle.type || 'Truck'})`;
    }
  } else if (booking.broker) {
    providerName = `Broker: ${booking.broker.company_name || booking.broker.user?.first_name || 'Broker Network'}`;
  }

  const grandTotal = booking.quotes && booking.quotes.length > 0 ? booking.quotes[0].grand_total : (booking.total_price || '0.00');

  return (
    <div className="space-y-6 text-left max-w-7xl mx-auto">
      {/* Top Navigation */}
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="p-2.5 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5 text-slate-600" />
        </button>
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Booking Details: {booking.id.split('-')[0].substring(0, 8).toUpperCase()}
          </h1>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            Full operational overview, shipment telemetry, and financial breakdown.
          </p>
        </div>
      </div>

      {/* Main Info Cards */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Left Column: Customer & Route */}
          <div className="space-y-6">
            <div>
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <User className="h-4 w-4 text-slate-400" /> Customer Information
              </h3>
              <div className="p-4.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-2 text-xs">
                <p className="text-slate-600"><span className="font-bold text-slate-900">Name:</span> {booking.customer?.company_name || `${booking.customer?.user?.first_name || 'Customer'} ${booking.customer?.user?.last_name || ''}`}</p>
                <p className="text-slate-600"><span className="font-bold text-slate-900">Contact:</span> {booking.customer?.user?.phone || booking.guest_phone || 'N/A'}</p>
                <p className="text-slate-600"><span className="font-bold text-slate-900">Email:</span> {booking.customer?.user?.email || booking.guest_email || 'N/A'}</p>
                <p className="text-slate-600"><span className="font-bold text-slate-900">Cargo:</span> {booking.cargo_name || 'General Commercial Freight'} ({booking.weight || 1.5} Tons)</p>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-slate-400" /> Route & Transit Addresses
              </h3>
              <div className="p-4.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-4 text-xs">
                <div className="flex gap-3">
                  <div className="mt-0.5"><MapPin className="h-4 w-4 text-emerald-600" /></div>
                  <div>
                    <p className="text-[10px] font-black text-emerald-700 uppercase tracking-wider">Pickup Location</p>
                    <p className="text-xs font-bold text-slate-900 mt-0.5">{booking.pickup_address}</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="mt-0.5"><MapPin className="h-4 w-4 text-amber-500" /></div>
                  <div>
                    <p className="text-[10px] font-black text-amber-600 uppercase tracking-wider">Delivery Destination</p>
                    <p className="text-xs font-bold text-slate-900 mt-0.5">{booking.delivery_address}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Assignment & Pricing */}
          <div className="space-y-6">
            <div>
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Truck className="h-4 w-4 text-slate-400" /> Assignment & Dispatch Status
              </h3>
              <div className="p-4.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-500">Milestone Status:</span>
                  <span className="text-sky-700 font-black bg-sky-100 px-2.5 py-1 rounded-full text-[10px] uppercase tracking-wide">
                    {booking.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-slate-600"><span className="font-bold text-slate-900">Transporter / Fleet:</span> {providerName}</p>
                <p className="text-slate-600"><span className="font-bold text-slate-900">Assigned Driver:</span> {assignedDriverName}</p>
                <p className="text-slate-600"><span className="font-bold text-slate-900">Allocated Vehicle:</span> {assignedVehicle}</p>
                <p className="text-slate-600"><span className="font-bold text-slate-900">Dispatch Flow:</span> Managed via Transporter Marketplace & Broker Operations</p>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-slate-400" /> Pricing & Schedule
              </h3>
              <div className="p-4.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-2 text-xs">
                <p className="text-slate-600"><span className="font-bold text-slate-900">Booking Created:</span> {new Date(booking.created_at).toLocaleDateString()}</p>
                <p className="text-slate-600"><span className="font-bold text-slate-900">Pickup Date:</span> {new Date(booking.pickup_date).toLocaleDateString()}</p>
                <p className="text-slate-600"><span className="font-bold text-slate-900">Total Customer Cost:</span> <span className="text-emerald-700 font-black text-sm">R {Number(grandTotal).toFixed(2)}</span></p>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Live Route Tracking Map */}
      {booking.status !== 'DRAFT' && booking.pickup_coords_lat && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <Compass className="h-4.5 w-4.5 text-amber-500" /> Live Route Tracking Map
          </h3>
          <div className="h-[440px] rounded-2xl overflow-hidden border border-slate-200 relative">
            <LoadAfricaMap
              pickupCoords={{ lat: booking.pickup_coords_lat, lng: booking.pickup_coords_lng }}
              deliveryCoords={{ lat: booking.delivery_coords_lat, lng: booking.delivery_coords_lng }}
              currentCoords={telemetry?.latitude ? { lat: telemetry.latitude, lng: telemetry.longitude } : null}
              routePolyline={booking.route_polyline}
              heading={telemetry?.heading || 0}
              speed={telemetry?.speed || 0}
              status={booking.status}
              height="100%"
            />
          </div>
        </div>
      )}
    </div>
  );
}
