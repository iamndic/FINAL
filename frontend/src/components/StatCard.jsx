// src/components/StatCard.jsx
import React from 'react';

export default function StatCard({
  icon,
  label,
  value,
  change,
  trend = 'up', // up, down, neutral
  className = '',
}) {
  const trendColor = trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-600' : 'text-gray-600';
  const trendBg = trend === 'up' ? 'bg-green-100' : trend === 'down' ? 'bg-red-100' : 'bg-gray-100';

  return (
    <div className={`bg-white rounded-xl border border-gray-200 p-6 shadow-soft hover:shadow-medium transition-all ${className}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-600 text-sm font-medium">{label}</p>
          <div className="mt-2">
            <p className="text-3xl font-bold text-gray-900">{value}</p>
            {change && (
              <p className={`text-xs font-semibold mt-1 ${trendColor}`}>
                {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→'} {change}
              </p>
            )}
          </div>
        </div>
        <div className={`w-12 h-12 rounded-lg ${trendBg} flex items-center justify-center text-xl`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
