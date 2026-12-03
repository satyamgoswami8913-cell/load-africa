import React, { useState, useEffect } from 'react';
import { 
  Calculator, Save, RefreshCcw, CheckCircle2, AlertCircle, 
  DollarSign, Percent, Truck, ArrowRight, ShieldCheck, Tag
} from 'lucide-react';
import { settingService } from '../../services/settingService';
import VehicleCategoryManager from '../../components/admin/VehicleCategoryManager';

export default function VehiclePricing() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState(null);

  const [settings, setSettings] = useState({
    RATE_LIGHT_DUTY: '12.00',
    RATE_MEDIUM_DUTY: '18.00',
    RATE_HEAVY_DUTY: '30.00',
    RATE_REFRIGERATED: '25.00',
    RATE_WEIGHT_PER_TON: '1.50',
    RATE_FUEL_SURCHARGE_PCT: '10.00',
    RATE_TOLL_PER_100KM: '50.00',
    RATE_VAT_PCT: '15.00'
  });

  // Live Calculator Simulator State
  const [simKm, setSimKm] = useState('150');
  const [simWeightTons, setSimWeightTons] = useState('2.5');
  const [simVehicleType, setSimVehicleType] = useState('RATE_MEDIUM_DUTY');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await settingService.getSettings();
      if (res && res.data) {
        setSettings(prev => ({ ...prev, ...res.data }));
      }
    } catch (err) {
      console.error('Error fetching pricing settings:', err);
      // Keep defaults gracefully
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await settingService.updateSettings(settings);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 4000);
    } catch (err) {
      console.error('Error saving pricing settings:', err);
      setError(err.response?.data?.message || err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  // Pricing Calculation Simulation
  const baseRatePerKm = parseFloat(settings[simVehicleType]) || 18.00;
  const distanceKm = parseFloat(simKm) || 0;
  const weightTons = parseFloat(simWeightTons) || 0;
  const weightRate = parseFloat(settings.RATE_WEIGHT_PER_TON) || 1.50;
  const fuelPct = parseFloat(settings.RATE_FUEL_SURCHARGE_PCT) || 10.00;
  const tollPer100Km = parseFloat(settings.RATE_TOLL_PER_100KM) || 50.00;
  const vatPct = parseFloat(settings.RATE_VAT_PCT) || 15.00;

  const simDistanceFare = distanceKm * baseRatePerKm;
  const simWeightFare = weightTons * weightRate * distanceKm * 0.1;
  const simFuelSurcharge = (simDistanceFare * fuelPct) / 100;
  const simTollFare = (distanceKm / 100) * tollPer100Km;
  const simSubtotal = simDistanceFare + simWeightFare + simFuelSurcharge + simTollFare;
  const simVat = (simSubtotal * vatPct) / 100;
  const simTotal = simSubtotal + simVat;

  return (
    <div className="p-6 sm:p-8 space-y-8 max-w-7xl mx-auto text-left">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 bg-amber-500/10 text-amber-600 rounded-lg">
              <Tag className="h-5 w-5" />
            </span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Vehicle Pricing Rates</h1>
          </div>
          <p className="text-sm text-slate-500 font-medium">
            Configure vehicle categories, per-kilometer distance rates (ZAR/km), and freight surcharges used by the automated quote engine.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadSettings}
            disabled={loading}
            className="px-4 py-2.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-2"
          >
            <RefreshCcw className={`h-4 w-4 ${loading ? 'animate-spin text-amber-500' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md shadow-amber-500/20 flex items-center gap-2 active:scale-95 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save All Rates'}</span>
          </button>
        </div>
      </div>

      {/* Alerts */}
      {showSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 animate-fadeIn text-emerald-900 text-sm font-semibold shadow-xs">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <span>Vehicle pricing rates and surcharge matrix saved successfully! All quote calculations will use updated rates.</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-red-900 text-sm font-semibold shadow-xs">
          <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ── Section 1: Dynamic Vehicle Categories Table ── */}
      <div className="space-y-3">
        <VehicleCategoryManager />
      </div>

      {/* ── Section 2: Distance Rate Matrix & Simulator ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Cols: Distance Rates & Surcharges */}
        <div className="lg:col-span-2 space-y-6">
          
          <div className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-200 shadow-xs space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl border border-amber-100">
                <Calculator className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900 tracking-tight">Standard Distance Rate Matrix</h2>
                <p className="text-xs text-slate-500 font-medium">Per-kilometer base fares used as default rate tiers across South Africa.</p>
              </div>
            </div>

            {/* Per KM Base Rates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1.5 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                <label className="block text-xs font-black text-slate-800 uppercase tracking-wide">Light Duty / Bakkie</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">R</span>
                  <input 
                    type="number"
                    step="0.50"
                    min="1"
                    value={settings.RATE_LIGHT_DUTY}
                    onChange={(e) => handleChange('RATE_LIGHT_DUTY', e.target.value)}
                    className="w-full px-3 py-2 pl-8 bg-white border border-slate-300 rounded-lg text-sm font-black focus:outline-none focus:border-amber-500"
                  />
                  <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">/ km</span>
                </div>
                <span className="text-[10px] text-slate-400 font-semibold block">Capacity: up to 2,000 kg</span>
              </div>

              <div className="space-y-1.5 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                <label className="block text-xs font-black text-slate-800 uppercase tracking-wide">Medium Duty (4-Ton / 8-Ton)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">R</span>
                  <input 
                    type="number"
                    step="0.50"
                    min="1"
                    value={settings.RATE_MEDIUM_DUTY}
                    onChange={(e) => handleChange('RATE_MEDIUM_DUTY', e.target.value)}
                    className="w-full px-3 py-2 pl-8 bg-white border border-slate-300 rounded-lg text-sm font-black focus:outline-none focus:border-amber-500"
                  />
                  <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">/ km</span>
                </div>
                <span className="text-[10px] text-slate-400 font-semibold block">Capacity: up to 8,000 kg</span>
              </div>

              <div className="space-y-1.5 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                <label className="block text-xs font-black text-slate-800 uppercase tracking-wide">Heavy Duty (14-Ton / 34-Ton)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">R</span>
                  <input 
                    type="number"
                    step="0.50"
                    min="1"
                    value={settings.RATE_HEAVY_DUTY}
                    onChange={(e) => handleChange('RATE_HEAVY_DUTY', e.target.value)}
                    className="w-full px-3 py-2 pl-8 bg-white border border-slate-300 rounded-lg text-sm font-black focus:outline-none focus:border-amber-500"
                  />
                  <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">/ km</span>
                </div>
                <span className="text-[10px] text-slate-400 font-semibold block">Capacity: up to 34,000 kg</span>
              </div>

              <div className="space-y-1.5 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                <label className="block text-xs font-black text-slate-800 uppercase tracking-wide">Refrigerated Coldroom</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">R</span>
                  <input 
                    type="number"
                    step="0.50"
                    min="1"
                    value={settings.RATE_REFRIGERATED}
                    onChange={(e) => handleChange('RATE_REFRIGERATED', e.target.value)}
                    className="w-full px-3 py-2 pl-8 bg-white border border-slate-300 rounded-lg text-sm font-black focus:outline-none focus:border-amber-500"
                  />
                  <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">/ km</span>
                </div>
                <span className="text-[10px] text-slate-400 font-semibold block">Temperature-controlled freight</span>
              </div>
            </div>

            {/* Surcharges and Taxes */}
            <div className="border-t border-slate-200 pt-6 space-y-4">
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">Freight Surcharges & Tax Allocations</h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                  <label className="block text-xs font-black text-slate-700">Fuel Surcharge</label>
                  <div className="relative">
                    <input 
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      value={settings.RATE_FUEL_SURCHARGE_PCT}
                      onChange={(e) => handleChange('RATE_FUEL_SURCHARGE_PCT', e.target.value)}
                      className="w-full px-3 py-2 pr-8 bg-white border border-slate-300 rounded-lg text-sm font-black focus:outline-none focus:border-amber-500"
                    />
                    <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">%</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-semibold block">On distance fare</span>
                </div>

                <div className="space-y-1.5 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                  <label className="block text-xs font-black text-slate-700">Toll / 100 KM</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">R</span>
                    <input 
                      type="number"
                      step="5.00"
                      min="0"
                      value={settings.RATE_TOLL_PER_100KM}
                      onChange={(e) => handleChange('RATE_TOLL_PER_100KM', e.target.value)}
                      className="w-full px-3 py-2 pl-8 bg-white border border-slate-300 rounded-lg text-sm font-black focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 font-semibold block">SANRAL toll gate rate</span>
                </div>

                <div className="space-y-1.5 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                  <label className="block text-xs font-black text-slate-700">VAT Rate</label>
                  <div className="relative">
                    <input 
                      type="number"
                      step="0.5"
                      min="0"
                      max="30"
                      value={settings.RATE_VAT_PCT}
                      onChange={(e) => handleChange('RATE_VAT_PCT', e.target.value)}
                      className="w-full px-3 py-2 pr-8 bg-white border border-slate-300 rounded-lg text-sm font-black focus:outline-none focus:border-amber-500"
                    />
                    <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">%</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-semibold block">SARS Standard 15%</span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Right 1 Col: Live Calculation Preview Simulator */}
        <div className="space-y-6">
          <div className="bg-slate-900 text-white p-6 sm:p-7 rounded-2xl border border-slate-800 shadow-xl space-y-5">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-800">
              <span className="p-1.5 bg-amber-500/20 text-amber-400 rounded-lg">
                <Calculator className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-white">Live Rate Simulator</h3>
                <p className="text-[11px] text-slate-400 font-medium">Verify automated quote outputs</p>
              </div>
            </div>

            {/* Inputs */}
            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Select Vehicle Category</label>
                <select
                  value={simVehicleType}
                  onChange={(e) => setSimVehicleType(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white font-semibold focus:outline-none focus:border-amber-500"
                >
                  <option value="RATE_LIGHT_DUTY">Light Duty (Bakkie) — R{settings.RATE_LIGHT_DUTY}/km</option>
                  <option value="RATE_MEDIUM_DUTY">Medium Duty (4T / 8T) — R{settings.RATE_MEDIUM_DUTY}/km</option>
                  <option value="RATE_HEAVY_DUTY">Heavy Duty (14T / 34T) — R{settings.RATE_HEAVY_DUTY}/km</option>
                  <option value="RATE_REFRIGERATED">Refrigerated Coldroom — R{settings.RATE_REFRIGERATED}/km</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Distance (KM)</label>
                  <input 
                    type="number" 
                    value={simKm} 
                    onChange={(e) => setSimKm(e.target.value)} 
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white font-bold text-center focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Cargo Weight (Tons)</label>
                  <input 
                    type="number" 
                    value={simWeightTons} 
                    onChange={(e) => setSimWeightTons(e.target.value)} 
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white font-bold text-center focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            </div>

            {/* Live Calculation Output Breakdown */}
            <div className="pt-3 border-t border-slate-800 space-y-2 text-xs font-semibold">
              <div className="flex justify-between text-slate-300">
                <span>Base Distance Fare ({distanceKm} km × R{baseRatePerKm}):</span>
                <span className="font-mono">R {simDistanceFare.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Fuel Surcharge ({fuelPct}%):</span>
                <span className="font-mono">R {simFuelSurcharge.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Toll Gates Estimation:</span>
                <span className="font-mono">R {simTollFare.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>VAT ({vatPct}%):</span>
                <span className="font-mono">R {simVat.toFixed(2)}</span>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-sm font-black">
                <span className="text-white">Estimated Total:</span>
                <span className="font-mono text-base text-amber-400">R {simTotal.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300/90 font-medium">
              ⚡ Quotes calculated on the homepage and customer portal automatically apply these configured rates.
            </div>

          </div>
        </div>

      </div>

    </div>
  );
}
