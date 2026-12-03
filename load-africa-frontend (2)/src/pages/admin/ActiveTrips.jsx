import React, { useState, useEffect } from 'react';
import { MapPin, Navigation, Map, Loader2, Compass, Truck } from 'lucide-react';
import api from '../../services/api';
import LoadAfricaMap from '../../components/ui/LoadAfricaMap';

export default function ActiveTrips() {
  const [activeTrips, setActiveTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTrip, setSelectedTrip] = useState(null);

  useEffect(() => {
    fetchActiveTrips();
    const interval = setInterval(fetchActiveTrips, 15000);
    return () => clearInterval(interval);
  }, []);

  const fetchActiveTrips = async () => {
    try {
      const res = await api.get('/admin/active-trips');
      if (res.data && res.data.success) {
        const trips = res.data.data || [];
        setActiveTrips(trips);
        if (trips.length > 0) {
          setSelectedTrip(prev => prev ? (trips.find(t => t.id === prev.id) || trips[0]) : trips[0]);
        }
      }
    } catch (error) {
      console.error('Error fetching active trips', error);
    } finally {
      setLoading(false);
    }
  };

  const parseCoords = (latVal, lngVal) => {
    const lat = parseFloat(latVal);
    const lng = parseFloat(lngVal);
    if (!isNaN(lat) && !isNaN(lng)) return { lat, lng };
    return null;
  };

  const pickupCoords = selectedTrip
    ? (selectedTrip.pickup_coords || parseCoords(selectedTrip.pickup_coords_lat || selectedTrip.pickup_lat, selectedTrip.pickup_coords_lng || selectedTrip.pickup_lng))
    : null;

  const deliveryCoords = selectedTrip
    ? (selectedTrip.delivery_coords || parseCoords(selectedTrip.delivery_coords_lat || selectedTrip.delivery_lat, selectedTrip.delivery_coords_lng || selectedTrip.delivery_lng))
    : null;

  const currentCoords = selectedTrip
    ? (selectedTrip.current_coords || parseCoords(selectedTrip.current_latitude || selectedTrip.current_lat || selectedTrip.driver_lat, selectedTrip.current_longitude || selectedTrip.current_lng || selectedTrip.driver_lng))
    : null;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Active Trips & Tracking</h1>
        <p className="text-sm font-semibold text-slate-500">Live monitoring of all IN_TRANSIT loads</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl overflow-hidden shadow-sm relative min-h-[500px]">
          <LoadAfricaMap
            pickupCoords={pickupCoords}
            deliveryCoords={deliveryCoords}
            currentCoords={currentCoords}
            routePolyline={selectedTrip?.route_polyline}
            driverName={selectedTrip?.assignments?.[0]?.driver?.user ? `${selectedTrip.assignments[0].driver.user.first_name} ${selectedTrip.assignments[0].driver.user.last_name}` : 'Driver'}
            status={selectedTrip?.status || 'IN_TRANSIT'}
            height="500px"
          />
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[500px]">
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <h3 className="font-black text-slate-900 text-sm uppercase tracking-wider flex items-center gap-2">
              <Navigation className="w-4 h-4 text-amber-500" /> Active Roster
            </h3>
            <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2 py-0.5 rounded-full">{activeTrips.length}</span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {loading && activeTrips.length === 0 ? (
              <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 text-amber-500 animate-spin" /></div>
            ) : activeTrips.length === 0 ? (
              <div className="text-center py-10 text-slate-500 text-sm font-medium">No active trips currently.</div>
            ) : (
              activeTrips.map(trip => {
                const isSelected = selectedTrip?.id === trip.id;
                return (
                  <div
                    key={trip.id}
                    onClick={() => setSelectedTrip(trip)}
                    className={`p-3 border rounded-xl cursor-pointer transition-all ${
                      isSelected
                        ? 'border-amber-500 bg-amber-50/50 shadow-sm ring-1 ring-amber-500/20'
                        : 'border-slate-100 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-xs font-black text-slate-900">#{trip.id.split('-')[0].toUpperCase()}</span>
                      <span className="text-[10px] font-bold bg-sky-100 text-sky-800 px-2 py-0.5 rounded uppercase tracking-wider">
                        {trip.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="space-y-1 mb-3">
                      <p className="text-xs text-slate-600 flex items-center gap-1.5 font-medium truncate">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0" /> {trip.pickup_address}
                      </p>
                      <p className="text-xs text-slate-600 flex items-center gap-1.5 font-medium truncate">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" /> {trip.delivery_address}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                      <Truck className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-xs font-bold text-slate-700">
                        {trip.assignments?.[0]?.driver?.user?.first_name} {trip.assignments?.[0]?.driver?.user?.last_name}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
