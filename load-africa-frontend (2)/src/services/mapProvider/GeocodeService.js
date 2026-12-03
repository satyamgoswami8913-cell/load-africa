import axios from 'axios';
import { MapProviderConfig, MAP_PROVIDERS } from './MapProviderConfig';

export const GeocodeService = {
  /**
   * Geocodes an address to latitude and longitude
   * @param {string} address 
   * @returns {Promise<{lat: number, lng: number, displayName: string}>}
   */
  geocode: async (address) => {
    if (!address) throw new Error('Address is required');

    // 1. Try Google Maps Geocoder if loaded in window
    if (window.google?.maps?.Geocoder) {
      try {
        const geocoder = new window.google.maps.Geocoder();
        const googleResult = await new Promise((resolve) => {
          const timeout = setTimeout(() => resolve(null), 2500);
          geocoder.geocode({ address, componentRestrictions: { country: 'za' } }, (results, status) => {
            clearTimeout(timeout);
            if (status === 'OK' && results && results[0]) {
              const loc = results[0].geometry.location;
              resolve({
                lat: loc.lat(),
                lng: loc.lng(),
                displayName: results[0].formatted_address
              });
            } else {
              resolve(null);
            }
          });
        });
        if (googleResult) return googleResult;
      } catch (err) {
        console.warn('[GeocodeService] Google Geocoding failed, falling back:', err);
      }
    }

    // 2. High-availability Fallback: Photon API with South Africa bias
    try {
      const photonRes = await fetch(
        `https://photon.komoot.io/api/?q=${encodeURIComponent(address)}&lat=-28.5&lon=25.0&limit=1`
      );
      if (photonRes.ok) {
        const data = await photonRes.json();
        if (data && Array.isArray(data.features) && data.features.length > 0) {
          const f = data.features[0];
          const coords = f.geometry?.coordinates || [];
          if (coords.length >= 2) {
            return {
              lat: parseFloat(coords[1]),
              lng: parseFloat(coords[0]),
              displayName: f.properties?.name || address
            };
          }
        }
      }
    } catch (err) {
      console.warn('[GeocodeService] Photon Geocoding Error:', err);
    }

    // 3. Fallback to OpenStreetMap Nominatim
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&countrycodes=za&limit=1`;
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data) && data.length > 0) {
          const item = data[0];
          return {
            lat: parseFloat(item.lat),
            lng: parseFloat(item.lon),
            displayName: item.display_name
          };
        }
      }
    } catch (error) {
      console.warn('[GeocodeService] Nominatim Geocoding Error:', error);
    }

    // 4. Default to Johannesburg coordinates
    return { lat: -26.2041, lng: 28.0473, displayName: address };
  },

  /**
   * Reverse geocodes latitude and longitude to an address
   * @param {number} lat 
   * @param {number} lng 
   * @returns {Promise<string>}
   */
  reverseGeocode: async (lat, lng) => {
    if (lat === undefined || lng === undefined) throw new Error('Coordinates are required');

    // 1. Try Google Maps Geocoder if loaded in window
    if (window.google?.maps?.Geocoder) {
      try {
        const geocoder = new window.google.maps.Geocoder();
        const googleResult = await new Promise((resolve) => {
          const timeout = setTimeout(() => resolve(null), 2500);
          geocoder.geocode({ location: { lat: Number(lat), lng: Number(lng) } }, (results, status) => {
            clearTimeout(timeout);
            if (status === 'OK' && results && results[0]) {
              resolve(results[0].formatted_address);
            } else {
              resolve(null);
            }
          });
        });
        if (googleResult) return googleResult;
      } catch (err) {
        console.warn('[GeocodeService] Google Reverse Geocoding failed, falling back:', err);
      }
    }

    // 2. Fallback: Photon Reverse Geocoder
    try {
      const photonRes = await fetch(
        `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`
      );
      if (photonRes.ok) {
        const data = await photonRes.json();
        if (data && Array.isArray(data.features) && data.features.length > 0) {
          const p = data.features[0].properties || {};
          const parts = [p.name, p.street, p.city || p.county, p.state, p.country].filter(Boolean);
          if (parts.length > 0) {
            return parts.join(', ');
          }
        }
      }
    } catch (err) {
      console.warn('[GeocodeService] Photon Reverse Geocoding Error:', err);
    }

    // 3. Fallback: OpenStreetMap Nominatim
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        if (data && data.display_name) {
          return data.display_name;
        }
      }
    } catch (error) {
      console.warn('[GeocodeService] Nominatim Reverse Geocoding Error:', error);
    }

    return `${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)}`;
  }
};
