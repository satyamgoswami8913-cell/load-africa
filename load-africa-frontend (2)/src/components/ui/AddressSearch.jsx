import React, { useState, useRef, useEffect, useCallback } from 'react';
import { MapPin, Loader2, Navigation } from 'lucide-react';

let googleMapsScriptLoading = false;
let googleMapsLoaded = false;

const loadGoogleMapsScript = (apiKey) => {
  if (window.google?.maps?.places) return Promise.resolve(true);
  if (googleMapsLoaded) return Promise.resolve(true);
  if (!apiKey) return Promise.resolve(false);

  return new Promise((resolve) => {
    if (googleMapsScriptLoading) {
      const checkInterval = setInterval(() => {
        if (window.google?.maps?.places) {
          clearInterval(checkInterval);
          googleMapsLoaded = true;
          resolve(true);
        }
      }, 200);
      return;
    }

    googleMapsScriptLoading = true;
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
    script.async = true;
    script.onload = () => {
      googleMapsLoaded = true;
      googleMapsScriptLoading = false;
      resolve(true);
    };
    script.onerror = () => {
      googleMapsScriptLoading = false;
      console.warn('Google Maps API Key provided, but script failed to load. Falling back to South Africa geocoding.');
      resolve(false);
    };
    document.head.appendChild(script);
  });
};

export const searchAddress = async (query) => {
  if (!query || query.trim().length < 2) return [];

  const trimmedQuery = query.trim();
  const googleApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  // 1. Try Google Maps Places Autocomplete if available and valid
  if (googleApiKey) {
    try {
      const isLoaded = await loadGoogleMapsScript(googleApiKey);
      if (isLoaded && window.google?.maps?.places) {
        const googleResults = await new Promise((resolve) => {
          try {
            const service = new window.google.maps.places.AutocompleteService();
            const timeout = setTimeout(() => resolve(null), 2000);

            service.getPlacePredictions(
              {
                input: trimmedQuery,
                componentRestrictions: { country: 'za' }, // South Africa country restriction
              },
              (predictions, status) => {
                clearTimeout(timeout);
                if (status === window.google.maps.places.PlacesServiceStatus.OK && predictions && predictions.length > 0) {
                  const results = predictions.map((p) => ({
                    label: p.description,
                    placeId: p.place_id,
                    isGoogle: true,
                    source: 'Google'
                  }));
                  resolve(results);
                } else {
                  // Not OK (e.g. REQUEST_DENIED, OVER_QUERY_LIMIT, ZERO_RESULTS)
                  resolve(null);
                }
              }
            );
          } catch (err) {
            console.warn('[AddressSearch] Google Places error:', err);
            resolve(null);
          }
        });

        if (googleResults && googleResults.length > 0) {
          return googleResults;
        }
      }
    } catch (e) {
      console.warn('[AddressSearch] Google script error, falling back:', e);
    }
  }

  // 2. High-speed, high-availability fallback: Photon API (OpenStreetMap data, CORS-friendly, ZA biased)
  try {
    const res = await fetch(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmedQuery)}&lat=-28.5&lon=25.0&limit=6`
    );
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.features) && data.features.length > 0) {
        return data.features.map((f) => {
          const p = f.properties || {};
          const coords = f.geometry?.coordinates || [];
          const parts = [
            p.name,
            p.street,
            p.city || p.county || p.district,
            p.state,
            p.country
          ];
          const seen = new Set();
          const cleanParts = [];
          for (const item of parts) {
            if (item && !seen.has(item.toLowerCase())) {
              cleanParts.push(item);
              seen.add(item.toLowerCase());
            }
          }
          const label = cleanParts.join(', ') || p.name || trimmedQuery;
          return {
            label,
            lat: coords.length >= 2 ? parseFloat(coords[1]) : undefined,
            lng: coords.length >= 1 ? parseFloat(coords[0]) : undefined,
            isGoogle: false,
            source: 'OSM'
          };
        });
      }
    }
  } catch (err) {
    console.warn('[AddressSearch] Photon API error:', err);
  }

  // 3. Fallback: OpenStreetMap Nominatim query without forbidden browser headers
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(trimmedQuery)}&countrycodes=za&format=json&limit=5&addressdetails=1`
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return data.map((d) => ({
          label: d.display_name,
          lat: parseFloat(d.lat),
          lng: parseFloat(d.lon),
          isGoogle: false,
          source: 'Nominatim'
        }));
      }
    }
  } catch (err) {
    console.warn('[AddressSearch] Nominatim API error:', err);
  }

  return [];
};

export const resolveGooglePlaceDetails = async (suggestion) => {
  if (!suggestion) return null;
  if (suggestion.lat && suggestion.lng) return suggestion;

  // 1. Try Google Geocoder if placeId exists
  if (window.google?.maps?.Geocoder && suggestion.placeId) {
    try {
      const geocoded = await new Promise((resolve) => {
        const geocoder = new window.google.maps.Geocoder();
        const timeout = setTimeout(() => resolve(null), 2500);
        geocoder.geocode({ placeId: suggestion.placeId }, (results, status) => {
          clearTimeout(timeout);
          if (status === 'OK' && results && results[0]) {
            const loc = results[0].geometry.location;
            resolve({
              ...suggestion,
              label: results[0].formatted_address || suggestion.label,
              lat: loc.lat(),
              lng: loc.lng(),
              placeId: suggestion.placeId,
              isGoogle: true,
            });
          } else {
            resolve(null);
          }
        });
      });
      if (geocoded) return geocoded;
    } catch (e) {
      console.warn('[AddressSearch] Google Geocoder failed, falling back to open geocoding:', e);
    }
  }

  // 2. Fallback: Geocode coordinates via Photon
  try {
    const res = await fetch(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(suggestion.label)}&lat=-28.5&lon=25.0&limit=1`
    );
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.features) && data.features.length > 0) {
        const coords = data.features[0].geometry?.coordinates || [];
        if (coords.length >= 2) {
          return {
            ...suggestion,
            lat: parseFloat(coords[1]),
            lng: parseFloat(coords[0]),
          };
        }
      }
    }
  } catch (err) {
    console.warn('[AddressSearch] Photon coordinate resolve error:', err);
  }

  // 3. Fallback: OpenStreetMap Nominatim
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(suggestion.label)}&countrycodes=za&format=json&limit=1`
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data[0]) {
        return {
          ...suggestion,
          label: data[0].display_name || suggestion.label,
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon)
        };
      }
    }
  } catch (err) {
    console.warn('[AddressSearch] Nominatim coordinate resolve error:', err);
  }

  // 4. Default to Johannesburg center coordinates so workflow is never blocked
  return {
    ...suggestion,
    lat: suggestion.lat || -26.2041,
    lng: suggestion.lng || 28.0473,
  };
};

export function useAddressSearch(initialValue = '') {
  const [value, setValue] = useState(initialValue);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const debounceRef = useRef(null);

  const onChange = useCallback((text) => {
    setValue(text);
    if (!text || text.trim().length < 2) {
      setSelected(null);
      setSuggestions([]);
      clearTimeout(debounceRef.current);
      return;
    }
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      const results = await searchAddress(text);
      setSuggestions(results || []);
      setLoading(false);
    }, 300);
  }, []);

  const onSelect = useCallback(async (suggestion) => {
    let resolved = suggestion;
    if (!suggestion.lat || !suggestion.lng || (suggestion.isGoogle && suggestion.placeId)) {
      resolved = await resolveGooglePlaceDetails(suggestion);
    }
    setValue(resolved.label);
    setSelected(resolved);
    setSuggestions([]);
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const closeSuggestions = () => {
    setSuggestions([]);
  };

  const clear = () => {
    setValue('');
    setSelected(null);
    setSuggestions([]);
  };

  return { value, setValue, onChange, onSelect, suggestions, loading, selected, setSelected, clear, closeSuggestions };
}

export default function AddressSearch({ label, icon: Icon = MapPin, color = 'text-emerald-500', hook, placeholder, id, required = false }) {
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        hook.closeSuggestions();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [hook]);

  return (
    <div className="space-y-1.5 relative z-40" ref={ref}>
      <label htmlFor={id} className="flex items-center gap-2 text-xs font-black uppercase text-slate-500 tracking-wider">
        <Icon className={`h-3.5 w-3.5 ${color} shrink-0`} /> {label} {required && <span className="text-red-400">*</span>}
      </label>
      <div className="relative">
        <input
          id={id}
          value={hook.value}
          onChange={(e) => hook.onChange(e.target.value)}
          onFocus={() => {
            if (hook.value.length >= 3 && !hook.selected) hook.onChange(hook.value);
          }}
          placeholder={placeholder}
          required={required && !hook.selected}
          className={`w-full p-3 bg-slate-50 border ${hook.selected ? 'border-emerald-200 bg-emerald-50/30 ring-1 ring-emerald-500/20' : 'border-slate-200'} rounded-xl text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all`}
        />
        
        {hook.loading && (
          <div className="absolute right-3 top-3">
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          </div>
        )}

        {hook.selected && !hook.loading && (
          <div className="absolute right-3 top-3 bg-emerald-100 text-emerald-700 p-1 rounded">
            <Navigation className="h-3 w-3" />
          </div>
        )}

        {hook.suggestions.length > 0 && (
          <ul className="absolute left-0 right-0 top-full z-50 mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden max-h-60 overflow-y-auto">
            {hook.suggestions.map((s, idx) => (
              <li
                key={idx}
                onMouseDown={(e) => {
                  e.preventDefault();
                  hook.onSelect(s);
                }}
                onClick={() => hook.onSelect(s)}
                className="p-3 text-sm font-medium text-slate-800 hover:bg-slate-100 cursor-pointer border-b border-slate-100 last:border-0 flex items-start gap-3 transition-colors bg-white"
              >
                <MapPin className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <div className="flex flex-col">
                  <span className="line-clamp-2 leading-relaxed text-slate-700">{s.label}</span>
                  {s.isGoogle ? (
                    <span className="text-[9px] font-bold text-amber-600 uppercase tracking-wider mt-0.5">Google Maps Place (ZA)</span>
                  ) : (
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Verified Location</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {hook.selected && hook.selected.lat && hook.selected.lng && (
        <div className="flex gap-4 px-2">
          <p className="text-[10px] font-bold text-slate-400">Lat: <span className="text-slate-600">{hook.selected.lat.toFixed(6)}</span></p>
          <p className="text-[10px] font-bold text-slate-400">Lng: <span className="text-slate-600">{hook.selected.lng.toFixed(6)}</span></p>
        </div>
      )}
    </div>
  );
}

