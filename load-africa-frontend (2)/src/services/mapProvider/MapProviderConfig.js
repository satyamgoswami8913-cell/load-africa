export const MAP_PROVIDERS = {
  OPEN_STREET_MAP: 'OPEN_STREET_MAP',
  GOOGLE_MAPS: 'GOOGLE_MAPS'
};

export const MapProviderConfig = {
  provider: MAP_PROVIDERS.GOOGLE_MAPS,
  tileUrl: 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
  attribution: '&copy; Google Maps',
  routingUrl: 'https://router.project-osrm.org/route/v1',
  geocoderUrl: 'https://nominatim.openstreetmap.org',
  googleApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'AIzaSyCcvh6yC8yE6hFqPLKNtG7M-dnfQpuYVKE',
};
