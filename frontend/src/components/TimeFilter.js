// frontend/src/components/TimeFilter.js
import React from 'react';
import { Button } from './Button';

export const TimeFilter = ({ timeRange, dayType, onTimeRangeChange, onDayTypeChange }) => {
  const dayTypeOptions = [
    { value: 'all', label: 'All Days' },
    { value: 'weekdays', label: 'Weekdays' },
    { value: 'weekends', label: 'Weekends' }
  ];

  return (
    <div className="space-y-4">
      <h4 className="font-medium text-gray-700">Time Filter</h4>

      {/* Date Range */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm text-gray-600">From:</label>
        <input
          type="datetime-local"
          value={timeRange.start}
          onChange={(e) => onTimeRangeChange({ ...timeRange, start: e.target.value })}
          className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
        <label className="text-sm text-gray-600">To:</label>
        <input
          type="datetime-local"
          value={timeRange.end}
          onChange={(e) => onTimeRangeChange({ ...timeRange, end: e.target.value })}
          className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
      </div>

      {/* Day Type Filter */}
      <div className="flex items-center gap-4">
        <label className="text-sm text-gray-600">Days:</label>
        <div className="flex bg-gray-100 rounded-md p-1">
          {dayTypeOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => onDayTypeChange(option.value)}
              className={`px-3 py-1 text-sm rounded transition-colors ${
                dayType === option.value
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};