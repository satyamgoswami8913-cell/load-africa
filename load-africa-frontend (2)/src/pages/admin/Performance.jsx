import React, { useState, useEffect } from 'react';
import { Activity, Clock, BarChart3, TrendingUp, AlertCircle, Calendar, HelpCircle, ToggleLeft } from 'lucide-react';
import { adminService } from '../../services/adminService';

export default function Performance() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    try {
      // Future: use adminService.getPerformanceMetrics()
      const token = sessionStorage.getItem('token') || localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'}/admin/performance-metrics`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const res = await response.json();
      if (res.success) {
        setMetrics(res.data);
      }
    } catch (error) {
      console.error('Error fetching performance metrics', error);
    } finally {
      setLoading(false);
    }
  };

  const formatMetric = (val, suffix = '') => {
    if (val === undefined || val === null || val === 'N/A' || val === '--' || val === '') return `0 ${suffix}`.trim();
    return `${val} ${suffix}`.trim();
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-fadeIn pb-12">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Performance & Metrics</h1>
        <p className="text-sm font-semibold text-slate-500">Live operational data, DOT tracking, and availability</p>
      </div>

      <section>
        <h2 className="text-sm font-black text-slate-400 uppercase tracking-wider mb-4">Trip Execution Metrics</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'DOT (On Time)', value: formatMetric(metrics?.avgDot, '%'), icon: Activity },
            { label: 'Arrive Time', value: formatMetric(metrics?.avgArriveTime, 'mins'), icon: Clock },
            { label: 'Collection Time', value: formatMetric(metrics?.avgCollectionTime, 'mins'), icon: Clock },
            { label: 'Depart Time', value: formatMetric(metrics?.avgDepartTime, 'mins'), icon: Clock },
            { label: 'Dest Arrive Time', value: formatMetric(metrics?.avgDestArriveTime, 'mins'), icon: Clock },
            { label: 'Weight of Load', value: formatMetric(metrics?.totalWeight, 'kg'), icon: TrendingUp },
          ].map((stat, idx) => (
            <div key={idx} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 text-center">
              <div className={`p-2.5 rounded-xl inline-flex mb-3 bg-slate-50`}>
                <stat.icon className={`h-5 w-5 text-slate-500`} />
              </div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">{stat.label}</p>
              <p className="text-xl font-black text-slate-900 tracking-tight">{loading ? '-' : stat.value}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-sm font-black text-slate-400 uppercase tracking-wider mb-4">Transporter Availability Metrics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
             <div className="p-3 rounded-xl inline-flex mb-4 bg-emerald-50">
               <ToggleLeft className="h-6 w-6 text-emerald-500" />
             </div>
             <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Current Availability</p>
             <p className="text-2xl font-black text-slate-900 tracking-tight">{loading ? '-' : (metrics?.currentAvailability || '0 Available')}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
             <div className="p-3 rounded-xl inline-flex mb-4 bg-blue-50">
               <Calendar className="h-6 w-6 text-blue-500" />
             </div>
             <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Availability History</p>
             <p className="text-2xl font-black text-slate-900 tracking-tight">{loading ? '-' : (metrics?.availabilityHistory || '0 Records')}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
             <div className="p-3 rounded-xl inline-flex mb-4 bg-rose-50">
               <HelpCircle className="h-6 w-6 text-rose-500" />
             </div>
             <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Reason (Status FALSE)</p>
             <p className="text-lg font-black text-slate-900 tracking-tight leading-tight">{loading ? '-' : (metrics?.falseTriggerReason || 'No offline triggers recorded')}</p>
          </div>
        </div>
      </section>

      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 text-center mt-6 min-h-[300px] flex flex-col justify-center items-center">
        <BarChart3 className="h-12 w-12 text-slate-300 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-slate-900">Advanced Analytics Hub</h3>
        <p className="text-slate-500 text-sm mt-2 max-w-lg mx-auto mb-6">
          System is currently accumulating driver and fleet-wise performance metrics. DOT, efficiency graphs, and status change triggers will render once enough TripPerformance models are populated.
        </p>
        <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl inline-block text-amber-800 text-sm">
          <p className="font-bold flex items-center gap-2"><AlertCircle className="w-4 h-4" /> Data Collection Phase</p>
        </div>
      </div>
    </div>
  );
}
