import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { propertyAPI, rentalAPI, aiAPI } from '../services/api';
import PropertyCard from '../components/PropertyCard';
import Modal from '../components/Modal';
import ScoreBadge from '../components/ScoreBadge';
import Button from '../components/Button';
import toast from 'react-hot-toast';
import { Search, Building2, Filter, RefreshCw, Trash2, ToggleLeft } from 'lucide-react';

function ApplyModal({ property, onClose, onSuccess }) {
  const [form, setForm] = useState({ income: '', credit_score: '', rental_history_years: '', duration_months: '12' });
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);

  const handlePreview = async () => {
    try {
      const res = await aiAPI.score({ income: +form.income, credit_score: +form.credit_score, rental_history_years: +form.rental_history_years });
      setPreview(res.data);
    } catch {
      toast.error('Could not compute score preview');
    }
  };

  const handleApply = async () => {
    setLoading(true);
    try {
      await rentalAPI.apply({
        property_id: property.id,
        income: +form.income,
        credit_score: +form.credit_score,
        rental_history_years: +form.rental_history_years,
        duration_months: +form.duration_months,
      });
      toast.success('Application submitted!');
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Application failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-light-600">
        <p className="font-semibold text-slate-900">{property.title}</p>
        <p className="text-xs text-slate-500">${property.rent}/mo</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Income (USD)</label>
          <input type="number" className="input-field" value={form.income} onChange={e => setForm({...form, income: e.target.value})} placeholder="5000" />
        </div>
        <div>
          <label className="label">Credit Score</label>
          <input type="number" className="input-field" value={form.credit_score} onChange={e => setForm({...form, credit_score: e.target.value})} placeholder="720" />
        </div>
        <div>
          <label className="label">Rental History (yrs)</label>
          <input type="number" className="input-field" value={form.rental_history_years} onChange={e => setForm({...form, rental_history_years: e.target.value})} placeholder="3" />
        </div>
        <div>
          <label className="label">Lease Duration</label>
          <select className="input-field" value={form.duration_months} onChange={e => setForm({...form, duration_months: e.target.value})}>
            <option value="6">6 months</option>
            <option value="12">12 months</option>
            <option value="24">24 months</option>
          </select>
        </div>
      </div>

      {preview ? (
        <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
          <ScoreBadge score={preview.score} recommendation={preview.recommendation} size="md" />
        </div>
      ) : (
        <Button variant="subtle" className="w-full" onClick={handlePreview}>🔍 Preview AI Score</Button>
      )}

      <div className="flex gap-3 pt-2 border-t border-light-600 mt-2">
        <Button variant="secondary" onClick={onClose} className="flex-1">Cancel</Button>
        <Button variant="primary" onClick={handleApply} loading={loading} className="flex-1">Submit Application</Button>
      </div>
    </div>
  );
}

export default function PropertyList() {
  const { isLandlord } = useAuth();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAvailable, setShowAvailable] = useState(true);
  const [applyTarget, setApplyTarget] = useState(null);

  const fetchProperties = async () => {
    setLoading(true);
    try {
      const res = isLandlord ? await propertyAPI.mine() : await propertyAPI.list(showAvailable);
      setProperties(res.data);
    } catch {
      toast.error('Failed to load properties');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProperties(); }, [showAvailable, isLandlord]);

  const filtered = properties.filter(p => p.title.toLowerCase().includes(search.toLowerCase()) || p.location.toLowerCase().includes(search.toLowerCase()));

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this property?')) return;
    try { await propertyAPI.delete(id); toast.success('Deleted'); fetchProperties(); } 
    catch { toast.error('Delete failed'); }
  };

  const handleToggle = async (id) => {
    try { await propertyAPI.toggleAvailability(id); toast.success('Updated'); fetchProperties(); } 
    catch { toast.error('Update failed'); }
  };

  return (
    <div className="max-w-7xl mx-auto page-enter space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">{isLandlord ? 'My Properties' : 'Browse Properties'}</h1>
          <p className="text-slate-500 mt-1">{isLandlord ? 'Manage your listings' : 'Find your next home'}</p>
        </div>
        <Button variant="ghost" size="xs" icon={RefreshCw} loading={loading} onClick={fetchProperties}>Refresh</Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" placeholder="Search properties..." value={search} onChange={e => setSearch(e.target.value)} className="input-field pl-10" />
        </div>
        {!isLandlord && (
          <Button variant={showAvailable ? 'primary' : 'secondary'} onClick={() => setShowAvailable(s => !s)} icon={Filter}>
            {showAvailable ? 'Available Only' : 'All Properties'}
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="spinner" /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-slate-500">
          <Building2 size={48} className="mx-auto mb-4 opacity-20" />
          <p className="text-lg font-bold text-slate-900">No properties found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((p, i) => (
            <div key={p.id} className={`animate-stagger-${(i % 4) + 1}`}>
              <PropertyCard
                property={p}
                actions={
                  isLandlord ? (
                    <>
                      <Button variant="secondary" size="xs" onClick={() => handleToggle(p.id)} className="flex-1">
                        {p.is_available ? 'Mark Occupied' : 'Mark Available'}
                      </Button>
                      <Button variant="danger" size="xs" onClick={() => handleDelete(p.id)} icon={Trash2}>Delete</Button>
                    </>
                  ) : p.is_available ? (
                    <Button variant="primary" size="sm" onClick={() => setApplyTarget(p)} className="w-full">Apply for Rental</Button>
                  ) : null
                }
              />
            </div>
          ))}
        </div>
      )}

      <Modal open={!!applyTarget} onClose={() => setApplyTarget(null)} title="Apply for Rental">
        {applyTarget && <ApplyModal property={applyTarget} onClose={() => setApplyTarget(null)} onSuccess={fetchProperties} />}
      </Modal>
    </div>
  );
}
