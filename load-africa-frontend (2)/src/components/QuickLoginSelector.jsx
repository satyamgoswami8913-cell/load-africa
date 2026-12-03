import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { UserCheck, Truck, Briefcase, ShieldAlert, BarChart3, Zap } from 'lucide-react';

export default function QuickLoginSelector({ setEmail, setPassword, setSecretKey, stayOnPage = false, setDashboard }) {
  const navigate = useNavigate();
  const location = useLocation();

  const panels = [
    {
      role: 'Customer',
      path: '/customer/login',
      dashboard: '/customer/dashboard',
      email: 'democustomer@gmail.com',
      password: '123456',
      icon: UserCheck,
      color: 'text-blue-600',
      bg: 'bg-blue-50/70 hover:bg-blue-100/90',
      border: 'border-blue-100 hover:border-blue-300',
      subtitle: 'Shipper'
    },
    {
      role: 'Driver',
      path: '/driver/login',
      dashboard: '/driver/dashboard',
      email: 'demodriver@gmail.com',
      password: '123456',
      icon: Truck,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50/70 hover:bg-emerald-100/90',
      border: 'border-emerald-100 hover:border-emerald-300',
      subtitle: 'Transporter'
    },
    {
      role: 'Fleet',
      path: '/fleet/login',
      dashboard: '/fleet-portal/dashboard',
      email: 'demofleet@gmail.com',
      password: '123456',
      icon: Briefcase,
      color: 'text-amber-600',
      bg: 'bg-amber-50/70 hover:bg-amber-100/90',
      border: 'border-amber-100 hover:border-amber-300',
      subtitle: 'Fleet Owner'
    },
    {
      role: 'Admin',
      path: '/admin/login',
      dashboard: '/admin-portal/dashboard',
      email: 'demoadmin@gmail.com',
      password: '123456',
      icon: ShieldAlert,
      color: 'text-indigo-600',
      bg: 'bg-indigo-50/70 hover:bg-indigo-100/90',
      border: 'border-indigo-100 hover:border-indigo-300',
      subtitle: 'Administrator'
    },
    {
      role: 'Broker',
      path: '/broker/login',
      dashboard: '/broker/dashboard',
      email: 'demobroker@gmail.com',
      password: '123456',
      icon: BarChart3,
      color: 'text-cyan-600',
      bg: 'bg-cyan-50/70 hover:bg-cyan-100/90',
      border: 'border-cyan-100 hover:border-cyan-300',
      subtitle: 'Freight Broker'
    },
    {
      role: 'Plant',
      path: '/plant/login',
      dashboard: '/plant-portal/dashboard',
      email: 'demoplant@gmail.com',
      password: '123456',
      icon: Zap,
      color: 'text-rose-600',
      bg: 'bg-rose-50/70 hover:bg-rose-100/90',
      border: 'border-rose-100 hover:border-rose-300',
      subtitle: 'Plant Owner'
    }
  ];

  const handleClick = (panel) => {
    if (stayOnPage || (location && location.pathname === panel.path)) {
      setEmail(panel.email);
      setPassword(panel.password);
      if (panel.role === 'Admin' && setSecretKey) {
        setSecretKey('AFRICA_ADMIN_2026');
      }
      if (setDashboard) setDashboard(panel.dashboard);
    } else {
      navigate(panel.path, { 
        state: { 
          email: panel.email, 
          password: panel.password,
          secretKey: panel.role === 'Admin' ? 'AFRICA_ADMIN_2026' : undefined
        } 
      });
    }
  };

  return (
    <div className="w-full">
      <div className="grid grid-cols-2 gap-2">
        {panels.map((panel) => {
          const Icon = panel.icon;
          return (
            <button
              key={panel.role}
              type="button"
              onClick={() => handleClick(panel)}
              className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all duration-200 cursor-pointer shadow-xs group ${panel.bg} ${panel.border}`}
            >
              <div className="p-1.5 rounded-lg bg-white shadow-xs group-hover:scale-110 transition-transform shrink-0">
                <Icon className={`h-4 w-4 ${panel.color}`} />
              </div>
              <div className="min-w-0 flex-1">
                <span className="block text-[11px] font-black uppercase tracking-tight text-slate-800 truncate">
                  {panel.role} Panel
                </span>
                <span className="block text-[9px] text-slate-500 font-extrabold uppercase tracking-wider truncate">
                  {panel.subtitle}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
