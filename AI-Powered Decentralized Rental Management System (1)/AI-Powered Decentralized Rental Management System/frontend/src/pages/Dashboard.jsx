import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { propertyAPI, rentalAPI } from '../services/api';
import Button from '../components/Button';
import ScoreBadge from '../components/ScoreBadge';
import { Building2, Users, FileText, Activity, ArrowRight, Wallet, TrendingUp } from 'lucide-react';

export default function Dashboard() {
  const { user, isLandlord } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ properties: 0, pending: 0, active: 0, applications: [] });

  useEffect(() => {
    async function loadData() {
      try {
        if (isLandlord) {
          const pRes = await propertyAPI.mine();
          const rRes = await rentalAPI.incomingRequests();
          const applications = rRes.data;
          setStats({
            properties: pRes.data.length,
            pending: applications.filter(a => a.status === 'pending').length,
            active: applications.filter(a => a.status === 'active').length,
            applications: applications.slice(0, 5) // top 5 recent
          });
        } else {
          const rRes = await rentalAPI.myApplications();
          const apps = rRes.data;
          setStats({
            properties: 0,
            pending: apps.filter(a => a.status === 'pending').length,
            active: apps.filter(a => a.status === 'active').length,
            applications: apps.slice(0, 5)
          });
        }
      } catch (err) {
        console.error("Failed to load dashboard stats", err);
      }
    }
    loadData();
  }, [isLandlord]);

  return (
    <div className="max-w-6xl mx-auto space-y-6 page-enter">
      
      {/* Welcome Banner */}
      <div className="glass-card p-8 bg-white/60">
        <div className="max-w-2xl relative z-10">
          <h1 className="text-3xl font-extrabold text-slate-900 mb-2">
            Good morning, {user?.username} 👋
          </h1>
          <p className="text-slate-500">
            {isLandlord ? "Here's what's happening with your properties today." : "Here's the status of your rental applications."}
          </p>
          <div className="mt-6 flex gap-3">
            {isLandlord ? (
              <>
                <Button variant="primary" icon={Building2} onClick={() => navigate('/add-property')}>Add Property</Button>
                <Button variant="secondary" onClick={() => navigate('/properties')}>View Listings</Button>
              </>
            ) : (
              <Button variant="primary" icon={Building2} onClick={() => navigate('/properties')}>Browse Properties</Button>
            )}
          </div>
        </div>
        <div className="absolute right-0 bottom-0 w-64 h-64 bg-primary-200 rounded-full blur-3xl opacity-30 -mr-20 -mb-20 pointer-events-none"></div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-stagger-1">
        {isLandlord && (
          <StatCard title="Total Listings" value={stats.properties} icon={Building2} />
        )}
        <StatCard title="Pending Applications" value={stats.pending} icon={FileText} alert={stats.pending > 0} />
        <StatCard title="Active Leases" value={stats.active} icon={Activity} />
        {!isLandlord && (
          <StatCard title="Total Applications" value={stats.applications.length} icon={FileText} />
        )}
      </div>

      {/* Recent Applications Table */}
      <div className="glass-card p-6 bg-white/80 animate-stagger-2">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">Recent Applications</h2>
          <button onClick={() => navigate('/rentals')} className="text-sm font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1">
            View All <ArrowRight size={14} />
          </button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-600 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="pb-3 pr-4">Property ID</th>
                {isLandlord && <th className="pb-3 px-4">Tenant ID</th>}
                <th className="pb-3 px-4">AI Score</th>
                <th className="pb-3 px-4">Status</th>
                <th className="pb-3 pl-4">Action</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {stats.applications.length === 0 ? (
                <tr>
                  <td colSpan={isLandlord ? 5 : 4} className="py-8 text-center text-slate-500">
                    No recent applications found.
                  </td>
                </tr>
              ) : (
                stats.applications.map((app) => (
                  <tr key={app.id} className="border-b border-light-600/50 hover:bg-light-800/50 transition-colors">
                    <td className="py-3 pr-4 font-medium text-slate-900">#{app.property_id}</td>
                    {isLandlord && <td className="py-3 px-4 text-slate-500">Tenant #{app.tenant_id}</td>}
                    <td className="py-3 px-4">
                      <ScoreBadge score={app.ai_score} recommendation={app.ai_recommendation} size="sm" />
                    </td>
                    <td className="py-3 px-4">
                      <span className={`badge badge-${app.status}`}>{app.status}</span>
                    </td>
                    <td className="py-3 pl-4">
                      <button onClick={() => navigate('/rentals')} className="text-primary-600 hover:text-primary-800 font-semibold text-xs">
                        {isLandlord && app.status === 'pending' ? 'Review' : 'View'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}

function StatCard({ title, value, icon: Icon, alert }) {
  return (
    <div className="glass-card p-6 bg-white/80 flex flex-col justify-between hover:-translate-y-1 transition-transform">
      <div className="flex justify-between items-start mb-4">
        <div className="w-12 h-12 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center border border-primary-100">
          <Icon size={20} />
        </div>
      </div>
      <div>
        <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight">{value}</h3>
        <p className={`text-sm font-semibold mt-1 ${alert ? 'text-amber-600' : 'text-slate-500'}`}>{title}</p>
      </div>
    </div>
  );
}
