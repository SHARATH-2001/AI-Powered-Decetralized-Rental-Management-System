import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import { Building2, UserPlus, Lock, User, AtSign, Briefcase } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({ username: '', email: '', password: '', role: 'tenant' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(form);
      toast.success('Account created successfully!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-app-gradient p-4 page-enter">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-accent-600 text-white shadow-lg shadow-accent-500/30 mb-4 animate-scale-in">
            <Building2 size={32} />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight animate-slide-up" style={{ animationDelay: '0.1s' }}>Join ResiRent</h1>
          <p className="text-slate-500 mt-2 animate-slide-up" style={{ animationDelay: '0.2s' }}>Create your account to get started.</p>
        </div>

        <div className="glass-card bg-white/80 p-8 animate-slide-up" style={{ animationDelay: '0.3s' }}>
          <form onSubmit={handleSubmit} className="space-y-4">
            
            <div className="flex bg-light-600 p-1 rounded-xl mb-6">
              <button
                type="button"
                onClick={() => setForm({ ...form, role: 'tenant' })}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-colors ${form.role === 'tenant' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                Tenant
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, role: 'landlord' })}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-colors ${form.role === 'landlord' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                Landlord
              </button>
            </div>

            <div>
              <label className="label">Username</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input type="text" required className="input-field pl-10" placeholder="johndoe" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} />
              </div>
            </div>

            <div>
              <label className="label">Email</label>
              <div className="relative">
                <AtSign className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input type="email" required className="input-field pl-10" placeholder="john@example.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input type="password" required className="input-field pl-10" placeholder="••••••••" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
              </div>
            </div>

            <Button type="submit" variant="primary" className="w-full !mt-6" size="lg" loading={loading} icon={UserPlus}>
              Create Account
            </Button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-primary-600 hover:text-primary-700">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
