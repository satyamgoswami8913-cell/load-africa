import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Bell, CheckCircle2, Truck, DollarSign, AlertCircle, 
  Package, ShieldCheck, MapPin, X, ArrowRight, Clock
} from 'lucide-react';
import api from '../../services/api';

const DEFAULT_NOTIFICATIONS = {
  DRIVER: [
    { id: 'n-d1', title: 'New Load Offer Available', message: 'Matching booking Sandton to Durban is waiting for your review.', time: '2 mins ago', read: false, type: 'offer', link: '/driver/load-offers' },
    { id: 'n-d2', title: 'GPS Location Active', message: 'Radar tracking active. You are eligible for automatic matching.', time: '10 mins ago', read: true, type: 'system', link: '/driver/dashboard' },
    { id: 'n-d3', title: 'Wallet Earnings Credited', message: 'R 850.00 credited for completed load #B82F10A.', time: '1 hour ago', read: true, type: 'payment', link: '/driver/earnings' }
  ],
  FLEET_OWNER: [
    { id: 'n-f1', title: 'Driver Assigned to Booking', message: 'Sipho Zuma dispatched to 8-Ton Truck booking #C910B.', time: '5 mins ago', read: false, type: 'fleet', link: '/fleet-portal/dashboard' },
    { id: 'n-f2', title: 'Vehicle Compliance Approval', message: 'Volvo FH16 registration verified by Admin.', time: '30 mins ago', read: false, type: 'success', link: '/fleet-portal/vehicles' },
    { id: 'n-f3', title: 'Paystack Settlement Received', message: 'R 12,450.00 payout transferred to business account.', time: '2 hours ago', read: true, type: 'payment', link: '/fleet-portal/revenue' }
  ],
  ADMIN: [
    { id: 'n-a1', title: 'New Payment Received', message: 'Paystack confirmed R 3,500.00 payment for booking #B7E0CB07.', time: 'Just now', read: false, type: 'payment', link: '/admin-portal/bookings' },
    { id: 'n-a2', title: 'Driver KYC Document Uploaded', message: 'New driver submitted license and PrDP for verification.', time: '15 mins ago', read: false, type: 'approval', link: '/admin-portal/compliance' },
    { id: 'n-a3', title: 'System Performance Normal', message: 'All APIs and matching engines operating at 100% uptime.', time: '1 hour ago', read: true, type: 'system', link: '/admin-portal/dashboard' }
  ],
  BROKER: [
    { id: 'n-b1', title: 'Quote Request Submitted', message: 'Enterprise client requested quote for 34-Ton Side Tipper.', time: '12 mins ago', read: false, type: 'quote', link: '/broker/quote-requests' },
    { id: 'n-b2', title: 'Commission Credited', message: 'R 1,250.00 broker commission added to wallet.', time: '1 hour ago', read: true, type: 'payment', link: '/broker/commission' }
  ],
  PLANT_OWNER: [
    { id: 'n-p1', title: 'Yellow Metal Rental Booking', message: 'Construction contractor booked CAT Excavator for 5 days.', time: '8 mins ago', read: false, type: 'booking', link: '/plant-portal/requests' },
    { id: 'n-p2', title: 'Machine Maintenance Due', message: 'Scheduled inspection recommended for TLB #M-402.', time: '3 hours ago', read: true, type: 'system', link: '/plant-portal/dashboard' }
  ],
  CUSTOMER: [
    { id: 'n-c1', title: 'Booking Confirmed', message: 'Transporter matched and en route for pickup.', time: '5 mins ago', read: false, type: 'booking', link: '/customer/dashboard' },
    { id: 'n-c2', title: 'Invoice Issued', message: 'Paystack receipt generated for R 1,850.00.', time: '20 mins ago', read: true, type: 'payment', link: '/customer/booking-history' }
  ]
};

export default function NotificationCenter({ role = 'CUSTOMER' }) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem(`load_africa_notifications_${role}`);
    if (saved) {
      try { 
        const parsed = JSON.parse(saved); 
        // Migrate old links
        const migrated = parsed.map(n => ({
          ...n,
          link: n.link ? n.link.replace('/fleet/vehicles', '/fleet-portal/vehicles').replace('/fleet/dashboard', '/fleet-portal/dashboard').replace('/fleet/wallet', '/fleet-portal/revenue') : n.link
        }));
        return migrated;
      } catch (e) { /* fallback */ }
    }
    return DEFAULT_NOTIFICATIONS[role] || DEFAULT_NOTIFICATIONS.CUSTOMER;
  });

  const navigate = useNavigate();

  useEffect(() => {
    localStorage.setItem(`load_africa_notifications_${role}`, JSON.stringify(notifications));
  }, [notifications, role]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleMarkAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const handleItemClick = (notif) => {
    setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, read: true } : n));
    setIsOpen(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'offer':
      case 'booking':
        return <Package className="h-4 w-4 text-amber-500" />;
      case 'payment':
        return <DollarSign className="h-4 w-4 text-emerald-500" />;
      case 'fleet':
        return <Truck className="h-4 w-4 text-blue-500" />;
      case 'approval':
      case 'success':
        return <ShieldCheck className="h-4 w-4 text-purple-500" />;
      default:
        return <Bell className="h-4 w-4 text-slate-500" />;
    }
  };

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all relative focus:outline-none"
        title="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 h-4 w-4 bg-red-500 text-white rounded-full text-[9px] font-black flex items-center justify-center ring-2 ring-white animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-slate-200 py-3 z-40 transform origin-top-right transition-all animate-scaleIn text-left">
            <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-amber-500" />
                <span className="font-extrabold text-slate-900 text-sm tracking-tight">Notifications</span>
                {unreadCount > 0 && (
                  <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                    {unreadCount} NEW
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button 
                  onClick={handleMarkAllRead}
                  className="text-xs text-amber-600 hover:text-amber-700 font-bold transition-colors"
                >
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-50 custom-scrollbar">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 font-medium">No notifications at this time</div>
              ) : (
                notifications.map((notif) => (
                  <div 
                    key={notif.id} 
                    onClick={() => handleItemClick(notif)}
                    className={`px-5 py-3.5 hover:bg-slate-50/80 cursor-pointer flex items-start gap-3 transition-colors duration-150 ${
                      !notif.read ? 'bg-amber-500/5' : ''
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-slate-100 shrink-0 mt-0.5">
                      {getIcon(notif.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs text-slate-900 leading-snug ${!notif.read ? 'font-black' : 'font-semibold'}`}>
                        {notif.title}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1 leading-relaxed line-clamp-2">
                        {notif.message}
                      </p>
                      <span className="text-[9px] font-bold text-slate-400 mt-1.5 flex items-center gap-1">
                        <Clock className="h-3 w-3 text-slate-300" /> {notif.time}
                      </span>
                    </div>
                    {!notif.read && (
                      <span className="h-2 w-2 bg-amber-500 rounded-full mt-1.5 shrink-0" />
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="px-4 py-2 border-t border-slate-100 flex items-center justify-between text-xs">
              <button 
                onClick={() => setNotifications([])}
                className="text-[11px] font-bold text-slate-400 hover:text-slate-600"
              >
                Clear all
              </button>
              <button 
                onClick={() => setIsOpen(false)}
                className="text-[11px] font-bold text-amber-600 hover:text-amber-700 flex items-center gap-1"
              >
                Close <X className="h-3 w-3" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
