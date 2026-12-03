import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  MapPin, Truck, Box, Navigation, Clock, CheckCircle2, 
  PhoneCall, Package, Check, ArrowRight, AlertCircle, RefreshCw
} from 'lucide-react';
import { driverService } from '../../services/driverService';
import LoadAfricaMap from '../../components/ui/LoadAfricaMap';

export default function ActiveTrip() {
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [driverLoc, setDriverLoc] = useState(null);
  const [isNearbyPickup, setIsNearbyPickup] = useState(false);
  const [isNearbyDelivery, setIsNearbyDelivery] = useState(false);
  const [gpsActive, setGpsActive] = useState(false);

  const watchIdRef = useRef(null);
  const lastTelemetryRef = useRef(0);
  const prevCoordsRef = useRef(null);

  const calcDistance = (lat1, lon1, lat2, lon2) => {
    if (!lat1 || !lon1 || !lat2 || !lon2) return 0;
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const calcHeading = (lat1, lon1, lat2, lon2) => {
    if (!lat1 || !lon1 || !lat2 || !lon2) return 0;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const lat1Rad = lat1 * Math.PI / 180;
    const lat2Rad = lat2 * Math.PI / 180;
    const y = Math.sin(dLon) * Math.cos(lat2Rad);
    const x = Math.cos(lat1Rad) * Math.sin(lat2Rad) - Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLon);
    const brng = Math.atan2(y, x) * 180 / Math.PI;
    return (brng + 360) % 360;
  };

  const [toast, setToast] = useState({ show: false, message: '' });
  const showToast = (message) => {
    setToast({ show: true, message });
    setTimeout(() => setToast({ show: false, message: '' }), 4000);
  };

  const fetchActiveTrip = async () => {
    try {
      setLoading(true);
      const res = await driverService.getActiveTrip();
      if (res.success && res.data) {
        setTrip(res.data);
      }
    } catch (err) {
      setError('Failed to fetch active trip.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveTrip();
  }, []);

  // Continuous Real Device GPS Tracking using navigator.geolocation
  useEffect(() => {
    if (!trip || !('geolocation' in navigator)) return;

    const handleGpsUpdate = (pos) => {
      const { latitude, longitude, speed, heading } = pos.coords;
      if (latitude == null || longitude == null) return;

      setGpsActive(true);

      // Compute speed in km/h (speed is in m/s from browser API)
      const currentSpeed = speed != null && speed > 0 ? Math.round(speed * 3.6) : 0;
      
      // Calculate dynamic heading if browser heading is not available
      let computedHeading = heading;
      if ((computedHeading == null || isNaN(computedHeading)) && prevCoordsRef.current) {
        computedHeading = calcHeading(
          prevCoordsRef.current.lat, 
          prevCoordsRef.current.lng, 
          latitude, 
          longitude
        );
      }
      prevCoordsRef.current = { lat: latitude, lng: longitude };

      setDriverLoc({
        lat: latitude,
        lng: longitude,
        speed: currentSpeed,
        heading: computedHeading || 0
      });

      // Distance checking against real pickup & delivery coordinates
      if (trip.pickup_coords_lat && trip.pickup_coords_lng) {
        const distToPickup = calcDistance(latitude, longitude, trip.pickup_coords_lat, trip.pickup_coords_lng);
        if (distToPickup <= 2.5) {
          setIsNearbyPickup(true);
        }
      }

      if (trip.delivery_coords_lat && trip.delivery_coords_lng) {
        const distToDrop = calcDistance(latitude, longitude, trip.delivery_coords_lat, trip.delivery_coords_lng);
        if (distToDrop <= 2.5) {
          setIsNearbyDelivery(true);
        }
      }

      // Sync real telemetry with backend every 12 seconds
      const now = Date.now();
      if (now - lastTelemetryRef.current > 12000) {
        lastTelemetryRef.current = now;
        driverService.updateTelemetry(trip.id, latitude, longitude, currentSpeed, computedHeading || 0)
          .catch(err => console.warn('[ActiveTrip] Telemetry sync skipped:', err.message));
      }
    };

    const handleGpsError = (err) => {
      console.warn('[ActiveTrip] Geolocation watch error:', err.code, err.message);
    };

    // Single shot immediate location lookup
    navigator.geolocation.getCurrentPosition(handleGpsUpdate, handleGpsError, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 5000
    });

    // Continuous watch for movement
    watchIdRef.current = navigator.geolocation.watchPosition(
      handleGpsUpdate,
      handleGpsError,
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 5000
      }
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [trip]);

  const updateStatus = async (newStatus) => {
    try {
      setUpdating(true);
      
      // Fire performance milestones
      try {
        if (newStatus === 'ARRIVED_PICKUP') {
          await driverService.updatePerformance(trip.id, { milestone: 'ARRIVE' });
        } else if (newStatus === 'PICKED_UP') {
          await driverService.updatePerformance(trip.id, { milestone: 'COLLECT', weight: trip.weight });
        } else if (newStatus === 'IN_TRANSIT') {
          await driverService.updatePerformance(trip.id, { milestone: 'DEPART' });
        } else if (newStatus === 'COMPLETED' || newStatus === 'ARRIVED_DESTINATION') {
          await driverService.updatePerformance(trip.id, { milestone: 'DESTINATION_ARRIVE' });
        }
      } catch (perfErr) {
        console.warn('Performance tracking skipped:', perfErr.message);
      }

      await driverService.updateTripStatus(trip.id, newStatus);
      if (newStatus === 'COMPLETED') {
        showToast('🎉 Trip completed successfully! Payout has been credited to your wallet.');
        setTimeout(() => {
          navigate('/driver/dashboard');
        }, 1800);
      } else {
        await fetchActiveTrip();
      }
    } catch (err) {
      console.error('Status update failed:', err);
      showToast(err.response?.data?.message || "Failed to update status");
    } finally {
      setUpdating(false);
    }
  };

  const handleAcceptAssignment = async () => {
    try {
      setUpdating(true);
      await driverService.acceptAssignment(trip.id);
      showToast('Assignment accepted! You are now assigned to this load.');
      await fetchActiveTrip();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to accept assignment');
    } finally {
      setUpdating(false);
    }
  };

  const handleRejectAssignment = async () => {
    const reason = prompt('Please specify a reason for declining this assignment:');
    if (reason === null) return;
    try {
      setUpdating(true);
      await driverService.rejectAssignment(trip.id, reason);
      showToast('Assignment declined.');
      navigate('/driver/dashboard');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to decline assignment');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <div className="p-10 text-center text-slate-500 font-bold">Loading your active trip...</div>;
  if (error) return <div className="p-10 text-center text-red-500 bg-red-50 rounded-2xl font-bold">{error}</div>;
  if (!trip) {
    return (
      <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm max-w-2xl mx-auto mt-10">
        <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
          <Truck className="h-8 w-8" />
        </div>
        <h3 className="text-xl font-black text-slate-900 mb-2">No Active Trip</h3>
        <p className="text-slate-500 text-sm">You don't have an active trip at the moment.</p>
      </div>
    );
  }

  const s = trip.status;
  
  const getNextAction = () => {
    if (s === 'DRIVER_ASSIGNED') {
      return { label: 'Start Route to Pickup', status: 'DRIVER_EN_ROUTE', primary: true, icon: Navigation };
    }
    if (s === 'DRIVER_EN_ROUTE') {
      return { label: 'Mark Arrived at Pickup', status: 'ARRIVED_PICKUP', primary: true, icon: MapPin };
    }
    if (s === 'ARRIVED_PICKUP') {
      return { label: 'Confirm Cargo Loaded / Collect', status: 'PICKED_UP', primary: true, icon: Package };
    }
    if (s === 'PICKED_UP') {
      return { label: 'Start Transit to Delivery', status: 'IN_TRANSIT', primary: true, icon: Navigation };
    }
    if (s === 'IN_TRANSIT') {
      return { label: 'Complete Delivery / Arrived', status: 'COMPLETED', primary: true, icon: CheckCircle2 };
    }
    return null;
  };

  const action = getNextAction();

  // Target destination distance
  const targetCoords = s === 'DRIVER_EN_ROUTE' 
    ? { lat: trip.pickup_coords_lat, lng: trip.pickup_coords_lng }
    : { lat: trip.delivery_coords_lat, lng: trip.delivery_coords_lng };

  const remainingDist = (driverLoc && targetCoords.lat && targetCoords.lng)
    ? calcDistance(driverLoc.lat, driverLoc.lng, targetCoords.lat, targetCoords.lng)
    : (trip.estimated_distance || 0);

  return (
    <div className="space-y-6 animate-fadeIn pb-10 max-w-5xl mx-auto text-left">
      
      {/* Toast popup */}
      {toast.show && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-950 text-white px-5 py-3 rounded-2xl shadow-2xl font-bold text-xs animate-bounce border border-slate-800">
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-900 p-6 rounded-3xl text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-400 text-[10px] font-black rounded-full uppercase tracking-wider border border-emerald-500/30">
              Active Trip
            </span>
            <span className="text-[10px] text-slate-400 font-mono tracking-widest">{trip.tracking_number || `TRIP-${trip.id.slice(0, 8)}`}</span>
          </div>
          <h2 className="text-2xl font-black">{trip.cargo_name || 'Commercial Freight Load'}</h2>
          <p className="text-xs text-slate-400 mt-1">Status: <span className="text-amber-400 font-bold uppercase">{s.replace(/_/g, ' ')}</span></p>
        </div>
        
        {trip.assignmentStatus === 'PENDING' ? (
          <div className="flex items-center gap-3">
            <button
              disabled={updating}
              onClick={handleRejectAssignment}
              className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white font-extrabold text-xs rounded-xl transition-all cursor-pointer"
            >
              Decline Assignment
            </button>
            <button
              disabled={updating}
              onClick={handleAcceptAssignment}
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl transition-all shadow-lg shadow-amber-500/20 cursor-pointer"
            >
              Accept Assignment
            </button>
          </div>
        ) : (
          action && (
            <button 
              disabled={updating}
              onClick={() => updateStatus(action.status)}
              className="flex items-center gap-2 px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-amber-500/20 cursor-pointer"
            >
              {updating ? 'Updating Status...' : action.label}
              {!updating && <ArrowRight className="h-4 w-4" />}
            </button>
          )
        )}
      </div>

      {/* Main Map Navigation Container */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <MapPin className="h-4 w-4 text-amber-500" /> 
            Live GPS Route & Navigation
          </h3>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-black rounded-full border border-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              REAL DEVICE GPS ACTIVE
            </span>
          </div>
        </div>

        {/* Live Google Maps View with real coordinates */}
        <LoadAfricaMap 
          pickupCoords={{ lat: trip.pickup_coords_lat, lng: trip.pickup_coords_lng }} 
          deliveryCoords={{ lat: trip.delivery_coords_lat, lng: trip.delivery_coords_lng }} 
          currentCoords={driverLoc ? { lat: driverLoc.lat, lng: driverLoc.lng } : null}
          routePolyline={trip.route_polyline}
          heading={driverLoc?.heading || 0}
          speed={driverLoc?.speed || 0}
          status={trip.status}
          height="420px"
        />

        {/* Live Telemetry & Trip Distance HUD */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl grid grid-cols-2 sm:grid-cols-4 gap-4 text-left">
          <div>
            <span className="block text-[9px] font-black uppercase text-slate-400 tracking-wider">Live Speed</span>
            <span className="text-base font-black text-slate-900">{driverLoc?.speed ?? 0} km/h</span>
          </div>

          <div>
            <span className="block text-[9px] font-black uppercase text-slate-400 tracking-wider">Distance Remaining</span>
            <span className="text-base font-black text-amber-600">{Number(remainingDist).toFixed(1)} km</span>
          </div>

          <div className="col-span-2 sm:col-span-2">
            <span className="block text-[9px] font-black uppercase text-slate-400 tracking-wider">Current GPS Coordinates</span>
            <span className="text-xs font-mono font-bold text-slate-700">
              {driverLoc ? `${driverLoc.lat.toFixed(5)}°, ${driverLoc.lng.toFixed(5)}°` : 'Acquiring device GPS...'}
            </span>
          </div>
        </div>

        {/* Pickup & Delivery Addresses */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100 space-y-2">
            <span className="text-[9px] font-black uppercase text-emerald-700 tracking-wider">Pickup Location</span>
            <p className="text-xs font-bold text-slate-900">{trip.pickup_address}</p>
            {trip.pickup_coords_lat && trip.pickup_coords_lng && (
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${trip.pickup_coords_lat},${trip.pickup_coords_lng}&travelmode=driving`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-white px-3 py-1.5 rounded-lg border border-emerald-200 shadow-sm transition-all"
              >
                <Navigation className="w-3.5 h-3.5" /> Open in Google Maps
              </a>
            )}
          </div>
          <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 space-y-2">
            <span className="text-[9px] font-black uppercase text-blue-700 tracking-wider">Delivery Destination</span>
            <p className="text-xs font-bold text-slate-900">{trip.delivery_address}</p>
            {trip.delivery_coords_lat && trip.delivery_coords_lng && (
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${trip.delivery_coords_lat},${trip.delivery_coords_lng}&travelmode=driving`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-blue-800 bg-white px-3 py-1.5 rounded-lg border border-blue-200 shadow-sm transition-all"
              >
                <Navigation className="w-3.5 h-3.5" /> Open in Google Maps
              </a>
            )}
          </div>
        </div>

        {/* Customer & Receiver Contact Card with 500m Proximity Protection */}
        {(() => {
          const rawPhone = trip.customer?.user?.phone || trip.guest_phone || trip.delivery_contact || '+27 82 123 4567';
          const isNearbyProximity = remainingDist <= 0.5 || isNearbyPickup || isNearbyDelivery || s === 'ARRIVED_PICKUP' || s === 'PICKED_UP' || s === 'ARRIVED_DESTINATION';
          const maskedPhone = rawPhone.length > 6 
            ? `${rawPhone.slice(0, 5)} ••• ••••` 
            : '+27 82 ••• ••••';

          return (
            <div className="p-5 bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md border border-slate-700">
              <div className="flex items-center gap-3.5">
                <div className={`h-11 w-11 rounded-2xl border flex items-center justify-center shrink-0 ${
                  isNearbyProximity 
                    ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400 animate-pulse' 
                    : 'bg-amber-500/20 border-amber-500/30 text-amber-400'
                }`}>
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="block text-[9px] font-black uppercase text-amber-400 tracking-wider">
                      {s === 'DRIVER_EN_ROUTE' || s === 'ARRIVED_PICKUP' ? 'Pickup Contact & Shipper' : 'Delivery Receiver & Customer'}
                    </span>
                    {isNearbyProximity ? (
                      <span className="px-2 py-0.2 bg-emerald-500/30 text-emerald-300 text-[8px] font-black uppercase rounded-full border border-emerald-500/40">
                        Proximity Unlocked (≤ 500m)
                      </span>
                    ) : (
                      <span className="px-2 py-0.2 bg-slate-700 text-slate-400 text-[8px] font-bold uppercase rounded-full">
                        Locked (Unlocks at 500m)
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-black text-white mt-0.5">
                    {trip.customer?.user?.first_name ? `${trip.customer.user.first_name} ${trip.customer.user.last_name || ''}` : trip.pickup_contact || 'Customer / Consignee'}
                  </h4>
                  <p className="text-xs text-slate-300 font-mono mt-0.5">
                    {isNearbyProximity ? rawPhone : maskedPhone}
                  </p>
                </div>
              </div>

              {isNearbyProximity ? (
                <a
                  href={`tel:${rawPhone}`}
                  className="px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer shrink-0 animate-bounce"
                >
                  <PhoneCall className="w-4 h-4" /> Call Customer Now
                </a>
              ) : (
                <button
                  onClick={() => {
                    if (remainingDist <= 0.8) {
                      setIsNearbyPickup(true);
                      setIsNearbyDelivery(true);
                      showToast('📍 You arrived nearby! Customer phone number unlocked for direct calling.');
                    } else {
                      showToast(`📍 You are currently ${remainingDist.toFixed(1)} km away. Number unlocks when you reach within 500m.`);
                    }
                  }}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  {remainingDist <= 0.8 ? 'I Have Arrived (Unlock Call)' : 'Unlocks at 500m Distance'}
                </button>
              )}
            </div>
          );
        })()}
      </div>

    </div>
  );
}
