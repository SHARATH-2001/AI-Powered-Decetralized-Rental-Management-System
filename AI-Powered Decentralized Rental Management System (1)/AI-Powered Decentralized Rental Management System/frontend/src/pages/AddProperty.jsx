import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { propertyAPI } from '../services/api';
import Button from '../components/Button';
import toast from 'react-hot-toast';
import { Building2, MapPin, DollarSign, Bed, FileText, ArrowRight } from 'lucide-react';

export default function AddProperty() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', location: '', description: '', rent: '', bedrooms: '1' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await propertyAPI.create({
        title: form.title, location: form.location, description: form.description, rent: +form.rent, bedrooms: +form.bedrooms
      });
      toast.success('Property listed successfully!');
      navigate('/properties');
    } catch {
      toast.error('Failed to create property');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto page-enter space-y-6">
      <div>
        <h1 className="page-title">Add Property</h1>
        <p className="text-slate-500 mt-1">Create a new rental listing</p>
      </div>

      <div className="glass-card p-8 bg-white/90">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="animate-stagger-1">
            <label className="label">Title</label>
            <div className="relative">
              <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input required type="text" className="input-field pl-10" value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="e.g. Modern Apartment" />
            </div>
          </div>

          <div className="animate-stagger-2">
            <label className="label">Location</label>
            <div className="relative">
              <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input required type="text" className="input-field pl-10" value={form.location} onChange={e => setForm({...form, location: e.target.value})} placeholder="New York, NY" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 animate-stagger-3">
            <div>
              <label className="label">Monthly Rent (USD)</label>
              <div className="relative">
                <DollarSign size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input required type="number" className="input-field pl-10" value={form.rent} onChange={e => setForm({...form, rent: e.target.value})} placeholder="2500" />
              </div>
            </div>
            <div>
              <label className="label">Bedrooms</label>
              <div className="relative">
                <Bed size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <select className="input-field pl-10" value={form.bedrooms} onChange={e => setForm({...form, bedrooms: e.target.value})}>
                  {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n} beds</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="animate-stagger-4">
            <label className="label">Description (optional)</label>
            <div className="relative">
              <FileText size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
              <textarea rows={4} className="input-field pl-10 resize-none" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
            </div>
          </div>

          <div className="flex gap-3 pt-2 animate-stagger-4">
            <Button variant="secondary" onClick={() => navigate('/properties')} className="flex-1">Cancel</Button>
            <Button variant="primary" type="submit" loading={loading} icon={ArrowRight} iconPosition="right" className="flex-1">List Property</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
