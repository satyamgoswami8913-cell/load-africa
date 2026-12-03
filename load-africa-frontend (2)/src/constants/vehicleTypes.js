// ============================================================
// MASTER VEHICLE TYPE & CATEGORY DEFINITIONS
// Used across Customer Booking, Fleet Vehicle Add, Admin Management
// ============================================================

export const DEFAULT_VEHICLE_TYPES = [
  // Light Vehicles
  { value: 'Motorbike', label: 'Motorbike', category: 'Light Vehicles', icon: '🏍️' },
  { value: 'Small Car', label: 'Small Car', category: 'Light Vehicles', icon: '🚗' },
  { value: 'LDV / Bakkie', label: 'LDV / Bakkie', category: 'Light Vehicles', icon: '🛻' },
  { value: 'Coldroom Bakkie', label: 'Coldroom Bakkie', category: 'Light Vehicles', icon: '❄️' },

  // Medium Trucks
  { value: '1-3 Ton Truck', label: '1–3 Ton Truck', category: 'Medium Trucks', icon: '🚚' },
  { value: '4-8 Ton Truck', label: '4–8 Ton Truck', category: 'Medium Trucks', icon: '🚛' },
  { value: 'Box Truck', label: 'Box Truck', category: 'Medium Trucks', icon: '📦' },
  { value: 'Dropside Truck', label: 'Dropside Truck', category: 'Medium Trucks', icon: '🚚' },
  { value: 'Furniture Truck', label: 'Furniture Truck', category: 'Medium Trucks', icon: '🛋️' },

  // Heavy Trucks
  { value: '8-Ton Truck', label: '8-Ton Truck', category: 'Heavy Trucks', icon: '🚛' },
  { value: '14-Ton Truck', label: '14-Ton Truck', category: 'Heavy Trucks', icon: '🚛' },
  { value: '22-Ton Truck', label: '22-Ton Truck', category: 'Heavy Trucks', icon: '🚛' },
  { value: '34-Ton Side Tipper', label: '34-Ton Side Tipper', category: 'Heavy Trucks', icon: '🚜' },
  { value: 'Flatbed Truck', label: 'Flatbed Truck', category: 'Heavy Trucks', icon: '🚛' },
  { value: 'Curtain Side Truck', label: 'Curtain Side Truck', category: 'Heavy Trucks', icon: '🚛' },

  // Specialized
  { value: 'Crane Truck', label: 'Crane Truck', category: 'Specialized', icon: '🏗️' },
  { value: 'Tipper Truck', label: 'Tipper Truck', category: 'Specialized', icon: '🚧' },
  { value: 'Refrigerated Truck', label: 'Refrigerated Truck', category: 'Specialized', icon: '🧊' },
  { value: 'Tanker', label: 'Tanker', category: 'Specialized', icon: '⛽' }
];

const CUSTOM_TYPES_KEY = 'load_africa_custom_vehicle_types';

export function getCustomVehicleTypes() {
  try {
    const saved = localStorage.getItem(CUSTOM_TYPES_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export function addCustomVehicleType({ value, label, category, icon }) {
  const custom = getCustomVehicleTypes();
  const existing = [...DEFAULT_VEHICLE_TYPES, ...custom];
  if (existing.some(t => t.value.toLowerCase() === value.toLowerCase())) {
    return { success: false, message: 'Vehicle type already exists' };
  }

  const newEntry = {
    value,
    label: label || value,
    category: category || 'Medium Trucks',
    icon: icon || '🚚',
    isCustom: true
  };

  custom.push(newEntry);
  localStorage.setItem(CUSTOM_TYPES_KEY, JSON.stringify(custom));
  return { success: true, data: newEntry };
}

export function deleteCustomVehicleType(value) {
  const custom = getCustomVehicleTypes();
  const filtered = custom.filter(t => t.value !== value);
  localStorage.setItem(CUSTOM_TYPES_KEY, JSON.stringify(filtered));
  return { success: true };
}

export function getAllVehicleTypes() {
  return [...DEFAULT_VEHICLE_TYPES, ...getCustomVehicleTypes()];
}

export const VEHICLE_TYPES = getAllVehicleTypes();

export function getVehicleCategoriesMap() {
  const all = getAllVehicleTypes();
  const map = {
    'Light Vehicles': [],
    'Medium Trucks': [],
    'Heavy Trucks': [],
    'Specialized': []
  };

  all.forEach(item => {
    const cat = item.category || 'Medium Trucks';
    if (!map[cat]) map[cat] = [];
    if (!map[cat].includes(item.value)) {
      map[cat].push(item.value);
    }
  });

  return map;
}

export const VEHICLE_TYPE_DEFAULTS = {
  'Motorbike':          'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=400&auto=format&fit=crop&q=80',
  'Small Car':          'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=400&auto=format&fit=crop&q=80',
  'LDV / Bakkie':       'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=400&auto=format&fit=crop&q=80',
  'Coldroom Bakkie':    'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=400&auto=format&fit=crop&q=80',
  '1-3 Ton Truck':      'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=400&auto=format&fit=crop&q=80',
  '4-8 Ton Truck':      'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=400&auto=format&fit=crop&q=80',
  'Box Truck':          'https://images.unsplash.com/photo-1561361058-c24cecae35ca?w=400&auto=format&fit=crop&q=80',
  'Flatbed Truck':      'https://images.unsplash.com/photo-1519003722824-194d4455a60c?w=400&auto=format&fit=crop&q=80',
  'Dropside Truck':     'https://images.unsplash.com/photo-1519003722824-194d4455a60c?w=400&auto=format&fit=crop&q=80',
  'Curtain Side Truck': 'https://images.unsplash.com/photo-1519003722824-194d4455a60c?w=400&auto=format&fit=crop&q=80',
  'Crane Truck':        'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=400&auto=format&fit=crop&q=80',
  'Tipper Truck':       'https://images.unsplash.com/photo-1560179406-1c6c60e0dc76?w=400&auto=format&fit=crop&q=80',
};

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:5000';

export function getVehicleImage(photoUrl, vehicleType) {
  if (photoUrl) {
    if (photoUrl.startsWith('http')) return photoUrl;
    return `${API_BASE}${photoUrl}`;
  }
  return VEHICLE_TYPE_DEFAULTS[vehicleType] || 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=400&auto=format&fit=crop&q=80';
}

export function getVehicleTypeLabel(value) {
  const all = getAllVehicleTypes();
  const found = all.find(t => t.value === value);
  return found ? found.label : value;
}
