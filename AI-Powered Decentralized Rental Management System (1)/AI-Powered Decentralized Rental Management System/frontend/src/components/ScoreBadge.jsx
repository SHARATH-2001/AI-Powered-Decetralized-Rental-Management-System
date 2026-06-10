import React from 'react';
import { ShieldCheck, ShieldAlert, Shield } from 'lucide-react';

export default function ScoreBadge({ score, recommendation, size = 'sm' }) {
  let colorClass = '';
  let Icon = Shield;
  let bgClass = '';
  let borderClass = '';

  if (recommendation === 'approve') {
    colorClass = 'text-emerald-700';
    bgClass = 'bg-emerald-50';
    borderClass = 'border-emerald-200';
    Icon = ShieldCheck;
  } else if (recommendation === 'review') {
    colorClass = 'text-amber-700';
    bgClass = 'bg-amber-50';
    borderClass = 'border-amber-200';
    Icon = ShieldAlert;
  } else {
    colorClass = 'text-red-700';
    bgClass = 'bg-red-50';
    borderClass = 'border-red-200';
    Icon = ShieldAlert;
  }

  const sizes = {
    sm: 'px-2 py-1 text-xs gap-1',
    md: 'px-3 py-1.5 text-sm gap-1.5',
    lg: 'px-4 py-2 text-base gap-2',
  };

  const iconSizes = {
    sm: 14,
    md: 16,
    lg: 20,
  };

  return (
    <div className={`inline-flex items-center font-bold border rounded-lg ${bgClass} ${colorClass} ${borderClass} ${sizes[size]}`}>
      <Icon size={iconSizes[size]} />
      <span>{score}</span>
      {size !== 'sm' && <span className="font-medium opacity-80 uppercase tracking-wider text-[0.65em] ml-1">{recommendation}</span>}
    </div>
  );
}
