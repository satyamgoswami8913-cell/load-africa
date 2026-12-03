import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Navigation, Plus, Minus } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function LoadAfricaMap({
  pickupCoords,
  deliveryCoords,
  currentCoords,
  routePolyline,
  heading = 0,
  driverName = 'Driver',
  speed = 0,
  height = '400px',
  isDarkMode = false,
  status = ''
}) {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markersRef = useRef({});
  const polylineRef = useRef(null);

  const [mapLoaded, setMapLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // 1. Initialize Leaflet Map with Google Maps Road Tile Layer
  useEffect(() => {
    if (!mapRef.current) return;

    if (!mapInstance.current) {
      const defaultCenter = pickupCoords?.lat && pickupCoords?.lng
        ? [Number(pickupCoords.lat), Number(pickupCoords.lng)]
        : [-26.2041, 28.0473]; // Johannesburg

      const map = L.map(mapRef.current, {
        center: defaultCenter,
        zoom: 12,
        zoomControl: false,
        attributionControl: false
      });

      // Google Maps standard road tiles (clean, authentic Google Maps appearance without API key/billing popups)
      const tileUrl = isDarkMode
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}';

      L.tileLayer(tileUrl, {
        maxZoom: 20,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        attribution: '&copy; Google Maps'
      }).addTo(map);

      mapInstance.current = map;
      setMapLoaded(true);
    }

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
        markersRef.current = {};
        polylineRef.current = null;
      }
    };
  }, [isDarkMode]);

  // 2. Update Markers & Route
  useEffect(() => {
    if (!mapInstance.current || !mapLoaded) return;
    const map = mapInstance.current;
    const bounds = L.latLngBounds([]);

    // Helper: SVG Pin Icon Builder
    const createPinIcon = (color, labelText) => L.divIcon({
      className: 'custom-svg-pin',
      html: `
        <div style="position: relative; width: 34px; height: 42px; transform: translate(-17px, -42px);">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="34" height="42" fill="${color}" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 3px 6px rgba(0,0,0,0.35));">
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
            <circle cx="12" cy="10" r="3.5" fill="#ffffff"/>
          </svg>
          <span style="position: absolute; top: 4px; left: 0; right: 0; text-align: center; font-size: 10px; font-weight: 900; color: ${color}; pointer-events: none;">
            ${labelText}
          </span>
        </div>
      `,
      iconSize: [34, 42],
      iconAnchor: [17, 42],
    });

    // Helper: Truck Vehicle Icon Builder
    const createTruckIcon = (deg, name, spd) => L.divIcon({
      className: 'custom-truck-pin',
      html: `
        <div style="position: relative; width: 44px; height: 44px; transform: translate(-22px, -22px);">
          <div style="transform: rotate(${deg}deg); transition: transform 0.3s ease-out; width: 44px; height: 44px;">
            <svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 46 46">
              <circle cx="23" cy="23" r="20" fill="#f59e0b" stroke="#ffffff" stroke-width="3" style="filter: drop-shadow(0 3px 6px rgba(0,0,0,0.4));"/>
              <g transform="translate(11, 11)">
                <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8z" fill="#0f172a"/>
                <circle cx="5.5" cy="17.5" r="2.5" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>
                <circle cx="18.5" cy="17.5" r="2.5" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>
              </g>
            </svg>
          </div>
        </div>
      `,
      iconSize: [44, 44],
      iconAnchor: [22, 22],
    });

    // A. Pickup Marker (Green Pin)
    if (pickupCoords?.lat && pickupCoords?.lng) {
      const pos = [Number(pickupCoords.lat), Number(pickupCoords.lng)];
      bounds.extend(pos);

      if (!markersRef.current.pickup) {
        markersRef.current.pickup = L.marker(pos, {
          icon: createPinIcon('#10b981', 'P'),
          title: 'Pickup Location'
        }).addTo(map);
      } else {
        markersRef.current.pickup.setLatLng(pos);
      }
    }

    // B. Delivery Marker (Red Pin)
    if (deliveryCoords?.lat && deliveryCoords?.lng) {
      const pos = [Number(deliveryCoords.lat), Number(deliveryCoords.lng)];
      bounds.extend(pos);

      if (!markersRef.current.delivery) {
        markersRef.current.delivery = L.marker(pos, {
          icon: createPinIcon('#ef4444', 'D'),
          title: 'Delivery Destination'
        }).addTo(map);
      } else {
        markersRef.current.delivery.setLatLng(pos);
      }
    }

    // C. Live Moving Driver / Truck Marker
    if (currentCoords?.lat && currentCoords?.lng) {
      const pos = [Number(currentCoords.lat), Number(currentCoords.lng)];
      bounds.extend(pos);

      if (!markersRef.current.truck) {
        markersRef.current.truck = L.marker(pos, {
          icon: createTruckIcon(heading, driverName, speed),
          zIndexOffset: 1000
        }).addTo(map);
      } else {
        markersRef.current.truck.setLatLng(pos);
        markersRef.current.truck.setIcon(createTruckIcon(heading, driverName, speed));
      }
    }

    // D. Route Polyline
    let parsedPolyline = [];
    if (routePolyline) {
      if (typeof routePolyline === 'string') {
        try {
          parsedPolyline = JSON.parse(routePolyline);
        } catch {
          // ignore
        }
      } else if (Array.isArray(routePolyline)) {
        parsedPolyline = routePolyline;
      }
    }

    if (parsedPolyline && parsedPolyline.length > 0) {
      const latLngs = parsedPolyline.map(pt => [Number(pt[0]), Number(pt[1])]);
      latLngs.forEach(pt => bounds.extend(pt));

      if (polylineRef.current) {
        map.removeLayer(polylineRef.current);
      }

      polylineRef.current = L.polyline(latLngs, {
        color: '#f59e0b',
        weight: 5,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(map);

      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [35, 35], maxZoom: 15 });
      }
    } else if (pickupCoords?.lat && pickupCoords?.lng && deliveryCoords?.lat && deliveryCoords?.lng) {
      // Calculate Route via OSRM if not provided
      const pLat = Number(pickupCoords.lat);
      const pLng = Number(pickupCoords.lng);
      const dLat = Number(deliveryCoords.lat);
      const dLng = Number(deliveryCoords.lng);

      fetch(`https://router.project-osrm.org/route/v1/driving/${pLng},${pLat};${dLng},${dLat}?overview=full&geometries=geojson`)
        .then(res => res.json())
        .then(data => {
          if (data.routes && data.routes[0]) {
            const coords = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
            coords.forEach(pt => bounds.extend(pt));

            if (polylineRef.current) {
              map.removeLayer(polylineRef.current);
            }

            polylineRef.current = L.polyline(coords, {
              color: '#f59e0b',
              weight: 5,
              opacity: 0.95,
              lineCap: 'round',
              lineJoin: 'round'
            }).addTo(map);

            if (bounds.isValid()) {
              map.fitBounds(bounds, { padding: [35, 35], maxZoom: 15 });
            }
          } else {
            drawDirectLine();
          }
        })
        .catch(() => {
          drawDirectLine();
        });

      function drawDirectLine() {
        if (polylineRef.current) {
          map.removeLayer(polylineRef.current);
        }
        polylineRef.current = L.polyline([[pLat, pLng], [dLat, dLng]], {
          color: '#f59e0b',
          weight: 4,
          opacity: 0.8,
          dashArray: '8, 8'
        }).addTo(map);

        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [35, 35], maxZoom: 15 });
        }
      }
    } else if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [35, 35], maxZoom: 15 });
    }

  }, [pickupCoords, deliveryCoords, currentCoords, routePolyline, speed, heading, driverName, mapLoaded]);

  const handleRecenter = () => {
    if (!mapInstance.current) return;
    if (currentCoords?.lat && currentCoords?.lng) {
      mapInstance.current.setView([Number(currentCoords.lat), Number(currentCoords.lng)], 14);
    } else if (pickupCoords?.lat && pickupCoords?.lng) {
      mapInstance.current.setView([Number(pickupCoords.lat), Number(pickupCoords.lng)], 13);
    }
  };

  const toggleFullscreen = () => {
    setIsFullscreen(prev => {
      const next = !prev;
      setTimeout(() => {
        if (mapInstance.current) {
          mapInstance.current.invalidateSize();
        }
      }, 200);
      return next;
    });
  };

  const handleZoomIn = () => {
    if (mapInstance.current) mapInstance.current.zoomIn();
  };

  const handleZoomOut = () => {
    if (mapInstance.current) mapInstance.current.zoomOut();
  };

  return (
    <div
      className={`relative w-full rounded-2xl border border-slate-200 shadow-sm overflow-hidden bg-slate-100 ${
        isFullscreen ? 'fixed inset-0 z-[9999] h-screen w-screen rounded-none border-0' : 'w-full'
      }`}
      style={{ height: isFullscreen ? '100vh' : height, width: '100%', minHeight: '170px' }}
    >
      {/* Interactive Map Canvas */}
      <div
        ref={mapRef}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }}
      />

      {/* Floating Live GPS HUD */}
      {currentCoords && (
        <div className="absolute top-3 left-3 z-[400] flex items-center gap-2 pointer-events-none">
          <div className="bg-slate-900/90 backdrop-blur-md text-white px-3 py-1.5 rounded-xl shadow-xl border border-slate-800 flex items-center gap-2.5 pointer-events-auto">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
            <div>
              <span className="block text-[8px] font-black uppercase text-amber-400 tracking-wider">Live GPS</span>
              <span className="text-[11px] font-bold font-mono">
                {`${Number(currentCoords.lat).toFixed(4)}°, ${Number(currentCoords.lng).toFixed(4)}°`}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Zoom Controls (Top Right) */}
      <div className="absolute top-3 right-3 z-[400] flex flex-col gap-1 shadow-md rounded-xl overflow-hidden border border-slate-200 bg-white">
        <button
          type="button"
          onClick={handleZoomIn}
          className="p-2 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer flex items-center justify-center border-b border-slate-100"
          title="Zoom in"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          className="p-2 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer flex items-center justify-center"
          title="Zoom out"
        >
          <Minus className="h-4 w-4" />
        </button>
      </div>

      {/* Map Action Buttons (Recenter & Fullscreen - Bottom Left) */}
      <div className="absolute bottom-3 left-3 z-[400] flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleRecenter}
          className="px-3 py-1.5 bg-white/95 hover:bg-white text-slate-800 rounded-xl shadow-md border border-slate-200 transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold"
          title="Recenter map"
        >
          <Navigation className="h-3.5 w-3.5 text-amber-600" />
          <span>Center</span>
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          className="p-2 bg-white/95 hover:bg-white text-slate-800 rounded-xl shadow-md border border-slate-200 transition-all cursor-pointer flex items-center justify-center"
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
        >
          {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
}
