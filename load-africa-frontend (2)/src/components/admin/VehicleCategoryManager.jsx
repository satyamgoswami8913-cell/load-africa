import React, { useState, useEffect } from 'react';
import { Plus, Edit2, CheckCircle2, XCircle, RefreshCcw, DollarSign, Truck, AlertCircle, Trash2 } from 'lucide-react';
import { authService } from '../../services/authService';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export default function VehicleCategoryManager() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    base_price_per_km: '',
    capacity_tons: '',
    is_active: true,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = authService.getToken();
      const res = await fetch(`${API_BASE_URL}/admin/vehicle-categories`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setCategories(data.data);
      } else {
        setError(data.message || 'Failed to fetch vehicle categories');
      }
    } catch (err) {
      setError(err.message || 'Server error loading categories');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    setEditingCategory(null);
    setFormData({
      name: '',
      description: '',
      base_price_per_km: '',
      capacity_tons: '1.0',
      is_active: true,
    });
    setModalOpen(true);
  };

  const handleOpenEditModal = (cat) => {
    setEditingCategory(cat);
    setFormData({
      name: cat.name || '',
      description: cat.description || '',
      base_price_per_km: cat.base_price_per_km ? String(cat.base_price_per_km) : '',
      capacity_tons: cat.capacity_tons ? String(cat.capacity_tons) : '1.0',
      is_active: cat.is_active !== undefined ? cat.is_active : true,
    });
    setModalOpen(true);
  };

  const handleToggleStatus = async (cat) => {
    try {
      const token = authService.getToken();
      const res = await fetch(`${API_BASE_URL}/admin/vehicle-categories/${cat.id}/status`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(data.message);
        setTimeout(() => setSuccessMsg(''), 3000);
        fetchCategories();
      } else {
        alert(data.message || 'Failed to toggle status');
      }
    } catch (err) {
      alert(err.message || 'Error updating status');
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Are you sure you want to delete "${cat.name}" category? This action cannot be undone.`)) {
      return;
    }
    try {
      const token = authService.getToken();
      const res = await fetch(`${API_BASE_URL}/admin/vehicle-categories/${cat.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(data.message || 'Vehicle category deleted successfully');
        setTimeout(() => setSuccessMsg(''), 3000);
        fetchCategories();
      } else {
        alert(data.message || 'Failed to delete vehicle category');
      }
    } catch (err) {
      alert(err.message || 'Error deleting vehicle category');
    }
  };


  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert('Category Name is required.');
      return;
    }
    const rate = parseFloat(formData.base_price_per_km);
    if (isNaN(rate) || rate < 0) {
      alert('Price per KM must be a valid non-negative number.');
      return;
    }

    setSubmitting(true);
    try {
      const token = authService.getToken();
      const url = editingCategory 
        ? `${API_BASE_URL}/admin/vehicle-categories/${editingCategory.id}` 
        : `${API_BASE_URL}/admin/vehicle-categories`;
      
      const method = editingCategory ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          description: formData.description.trim(),
          base_price_per_km: rate,
          capacity_tons: parseFloat(formData.capacity_tons) || 1.0,
          is_active: formData.is_active
        })
      });

      const data = await res.json();
      if (data.success) {
        setSuccessMsg(data.message);
        setTimeout(() => setSuccessMsg(''), 3000);
        setModalOpen(false);
        fetchCategories();
      } else {
        alert(data.message || 'Failed to save vehicle category');
      }
    } catch (err) {
      alert(err.message || 'Error saving category');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <div>
          <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
            <Truck className="h-5 w-5 text-amber-500" /> Vehicle Categories & KM Rates
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Configure dynamic vehicle categories, distance rates (R/km), and active availability for customer bookings.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchCategories}
            className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
          >
            <RefreshCcw className="h-3.5 w-3.5" /> Refresh
          </button>
          <button
            onClick={handleOpenAddModal}
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 uppercase tracking-wider transition-colors shadow-md shadow-amber-500/20"
          >
            <Plus className="h-4 w-4" /> Add Category
          </button>
        </div>
      </div>

      {/* Success Alert */}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3 text-emerald-800 text-xs font-semibold">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 text-red-800 text-xs font-semibold">
          <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Categories Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs font-semibold">
            Loading vehicle categories from database...
          </div>
        ) : categories.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs font-semibold">
            No vehicle categories configured yet. Click "Add Category" to create one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-400 tracking-wider">
                <tr>
                  <th className="px-6 py-4">Category Name</th>
                  <th className="px-6 py-4">Description</th>
                  <th className="px-6 py-4">Rate Per KM</th>
                  <th className="px-6 py-4">Capacity (Tons)</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-4 font-black text-slate-900">{cat.name}</td>
                    <td className="px-6 py-4 text-slate-500 max-w-xs truncate">{cat.description || '—'}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 font-black">
                        R{Number(cat.base_price_per_km).toFixed(2)} / km
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{cat.capacity_tons || 1.0} T</td>
                    <td className="px-6 py-4">
                      {cat.is_active ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase">
                          <CheckCircle2 className="h-3 w-3" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase">
                          <XCircle className="h-3 w-3" /> Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 whitespace-nowrap min-w-max">
                        <button
                          onClick={() => handleOpenEditModal(cat)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleToggleStatus(cat)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                            cat.is_active
                              ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {cat.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          onClick={() => handleDeleteCategory(cat)}
                          className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1"
                          title="Delete Category"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 text-left space-y-4">
            <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">
              {editingCategory ? 'Edit Vehicle Category' : 'Add Vehicle Category'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Category Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., 4-Ton Truck, Bakkie, Tri-Axle"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 bg-slate-50/50"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Description
                </label>
                <textarea
                  rows="2"
                  placeholder="Brief description of vehicle size and capabilities..."
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 bg-slate-50/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Rate Per KM (R/km) <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="e.g., 18.50"
                    value={formData.base_price_per_km}
                    onChange={(e) => setFormData(prev => ({ ...prev, base_price_per_km: e.target.value }))}
                    className="w-full px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 bg-slate-50/50"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Capacity (Tons)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.1"
                    placeholder="e.g., 4.0"
                    value={formData.capacity_tons}
                    onChange={(e) => setFormData(prev => ({ ...prev, capacity_tons: e.target.value }))}
                    className="w-full px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 bg-slate-50/50"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="is_active_cb"
                  checked={formData.is_active}
                  onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-amber-500 focus:ring-amber-500"
                />
                <label htmlFor="is_active_cb" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Active (Available for customer booking selection)
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 font-bold rounded-xl text-xs hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider transition-colors shadow-md shadow-amber-500/20"
                >
                  {submitting ? 'Saving...' : editingCategory ? 'Update Category' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
