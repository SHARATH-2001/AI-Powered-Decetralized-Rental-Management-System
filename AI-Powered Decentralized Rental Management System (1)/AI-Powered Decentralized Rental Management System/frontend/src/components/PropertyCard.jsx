import React from 'react';
import { MapPin, Bed, DollarSign, Calendar, Image as ImageIcon, Zap } from 'lucide-react';

export default function PropertyCard({ property, actions }) {
  const { title, location, rent, bedrooms, is_available, created_at } = property;

  return (
    <div className="glass-card bg-white/90 flex flex-col group hover:-translate-y-2 transition-all duration-500">
      
      {/* ─── Image Header Placeholder ── */}
      <div className="relative h-48 bg-light-600 border-b border-light-600 overflow-hidden">
        {/* Animated gradient background */}
        <div className="absolute inset-0 bg-app-gradient opacity-60 group-hover:scale-110 transition-transform duration-700" />
        
        {/* Floating icon animation */}
        <div className="absolute inset-0 flex items-center justify-center opacity-20 text-slate-500">
          <ImageIcon size={64} className="group-hover:opacity-30 transition-opacity" />
        </div>
        
        {/* Availability Badge Overlay */}
        <div className="absolute top-4 right-4">
          <div className={`inline-flex items-center gap-1.5 text-[11px] uppercase tracking-widest font-bold px-3.5 py-1.5 rounded-full shadow-sm bg-white/90 backdrop-blur-md border border-white
                           ${is_available ? 'text-emerald-600' : 'text-slate-500'}`}>
            <div className={`w-1.5 h-1.5 rounded-full ${is_available ? 'bg-emerald-500' : 'bg-slate-400'}`} />
            {is_available ? 'Available' : 'Occupied'}
          </div>
        </div>
      </div>

      {/* ─── Content ── */}
      <div className="p-6 flex-1 flex flex-col gap-4">
        <div>
          <h3 className="font-extrabold text-slate-900 text-lg tracking-tight truncate group-hover:text-primary-600 transition-colors duration-300">
            {title}
          </h3>
          <div className="flex items-center gap-1.5 mt-2 text-slate-500 text-xs font-medium">
            <MapPin size={14} className="text-primary-500 shrink-0" />
            <span className="truncate">{location}</span>
          </div>
        </div>

        {/* ─── Stats Grid ── */}
        <div className="grid grid-cols-2 gap-4 py-4 border-y border-light-600">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center text-primary-600 border border-primary-100">
              <DollarSign size={16} />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Rent</p>
              <p className="text-base font-extrabold text-slate-900">${rent.toLocaleString()}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-50 flex items-center justify-center text-accent-600 border border-accent-100">
              <Bed size={16} />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Beds</p>
              <p className="text-base font-extrabold text-slate-900">{bedrooms}</p>
            </div>
          </div>
        </div>

        {/* ─── Footer with Date and Quality Indicator ── */}
        <div className="mt-auto flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-slate-400 text-xs font-medium">
            <Calendar size={13} />
            {new Date(created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary-50 border border-primary-100">
            <Zap size={10} className="text-primary-600" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-primary-600">Premium</span>
          </div>
        </div>

        {/* ─── Actions ── */}
        {actions && (
          <div className="pt-4 border-t border-light-600 flex gap-2">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
