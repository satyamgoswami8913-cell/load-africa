// Data Store for Load Africa Logistics Platform

const DEFAULT_USERS = [];
const DEFAULT_DRIVERS = [];
const DEFAULT_BROKERS = [];
const DEFAULT_VEHICLES = [];
const DEFAULT_LOADS = [];
const DEFAULT_BOOKINGS = [];
const DEFAULT_EQUIPMENT = [];
const DEFAULT_OPERATORS = [];
const DEFAULT_HIRE_REQUESTS = [];
const DEFAULT_MAINTENANCE = [];
const DEFAULT_PAYMENTS = [];
const DEFAULT_NOTIFICATIONS = {
  customer: [],
  driver: [],
  broker: [],
  admin: []
};

// Initial state helpers
const getStored = (key, fallback) => {
  const item = localStorage.getItem(`loadafrica_${key}`);
  return item ? JSON.parse(item) : fallback;
};

const setStored = (key, val) => {
  localStorage.setItem(`loadafrica_${key}`, JSON.stringify(val));
};

export const initializeMockData = () => {
  // Clear any existing dummy data stored in localStorage on initial run
  if (localStorage.getItem('loadafrica_initialized_sa')) {
    const keysToRemove = [
      'users', 'drivers', 'brokers', 'vehicles', 'loads', 'bookings',
      'payments', 'equipment', 'operators', 'hireRequests', 'maintenance',
      'notifications', 'focused_bookings'
    ];
    keysToRemove.forEach(k => localStorage.removeItem(`loadafrica_${k}`));
    localStorage.removeItem('loadafrica_initialized_sa');
  }
};

export const getMockData = (key) => {
  switch (key) {
    case 'users': return getStored('users', DEFAULT_USERS);
    case 'drivers': return getStored('drivers', DEFAULT_DRIVERS);
    case 'brokers': return getStored('brokers', DEFAULT_BROKERS);
    case 'vehicles': return getStored('vehicles', DEFAULT_VEHICLES);
    case 'loads': return getStored('loads', DEFAULT_LOADS);
    case 'bookings': return getStored('bookings', DEFAULT_BOOKINGS);
    case 'payments': return getStored('payments', DEFAULT_PAYMENTS);
    case 'equipment': return getStored('equipment', DEFAULT_EQUIPMENT);
    case 'operators': return getStored('operators', DEFAULT_OPERATORS);
    case 'hireRequests': return getStored('hireRequests', DEFAULT_HIRE_REQUESTS);
    case 'maintenance': return getStored('maintenance', DEFAULT_MAINTENANCE);
    case 'notifications': return getStored('notifications', DEFAULT_NOTIFICATIONS);
    default: return [];
  }
};

export const saveMockData = (key, data) => {
  setStored(key, data);
  window.dispatchEvent(new CustomEvent('loadafrica_mockdata_updated', { detail: { key, data } }));
};

export const createLoad = (loadData) => {
  const loads = getMockData('loads') || [];
  const newLoad = {
    id: `ld-${Math.floor(100 + Math.random() * 900)}`,
    status: 'available',
    date: new Date().toISOString().split('T')[0],
    driverId: null,
    brokerId: null,
    ...loadData
  };
  loads.unshift(newLoad);
  saveMockData('loads', loads);
  return newLoad;
};

export const acceptLoad = (loadId, driverId, vehicleId) => {
  const loads = getMockData('loads') || [];
  const drivers = getMockData('drivers') || [];
  const bookings = getMockData('bookings') || [];
  
  const loadIndex = loads.findIndex(l => l.id === loadId);
  const driver = drivers.find(d => d.id === driverId);
  
  if (loadIndex > -1 && driver) {
    loads[loadIndex].status = 'assigned';
    loads[loadIndex].driverId = driverId;
    saveMockData('loads', loads);
    
    const newBookingId = `bk-${Math.floor(1000 + Math.random() * 9000)}`;
    const newBooking = {
      id: newBookingId,
      loadId: loadId,
      customerId: loads[loadIndex].customerId,
      driverId: driverId,
      vehicleId: vehicleId || driver.vehicleId || 'vh-1',
      price: loads[loadIndex].budget,
      paymentStatus: 'paid',
      bookingStatus: 'assigned',
      date: new Date().toISOString().split('T')[0]
    };
    
    bookings.unshift(newBooking);
    saveMockData('bookings', bookings);
    return newBooking;
  }
  return null;
};
