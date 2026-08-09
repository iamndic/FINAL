// src/components/Card.jsx
import React from 'react';

export default function Card({ 
  children, 
  className = '', 
  hoverable = false,
  gradient = false,
  icon = null,
  title = null,
  subtitle = null,
}) {
  const baseClasses = 'bg-white rounded-xl border border-gray-200 overflow-hidden';
  const hoverClasses = hoverable ? 'hover:shadow-lg hover:border-emerald-300 transition-all duration-300 cursor-pointer' : 'shadow-soft';
  const gradientClasses = gradient ? 'bg-gradient-to-br from-emerald-50 to-teal-50' : '';

  return (
    <div className={`${baseClasses} ${hoverClasses} ${gradientClasses} ${className}`}>
      {icon && (
        <div className="p-6 border-b border-gray-100">
          <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center text-xl">
            {icon}
          </div>
        </div>
      )}
      {title && (
        <div className="p-6 border-b border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          {subtitle && <p className="text-sm text-gray-600 mt-1">{subtitle}</p>}
        </div>
      )}
      <div className="p-6">
        {children}
      </div>
    </div>
  );
}
