// frontend/src/components/TimeFilter.js
import React from 'react';

export const TimeFilter = ({ timeRange, dayType, timezone, onTimeRangeChange, onDayTypeChange }) => {
  const dayTypeOptions = [
    { value: 'all', label: 'All Days' },
    { value: 'weekdays', label: 'Weekdays' },
    { value: 'weekends', label: 'Weekends' }
  ];

  const getTimezoneDisplay = (tz) => {
    const timezoneInfo = {
      'EST': 'EST (UTC-5)',
      'EDT': 'EDT (UTC-4)',
      'CST': 'CST (UTC-6)',
      'CDT': 'CDT (UTC-5)',
      'PST': 'PST (UTC-8)',
      'PDT': 'PDT (UTC-7)',
      'UTC': 'UTC (UTC+0)'
    };
    return timezoneInfo[tz] || 'EST (UTC-5)';
  };

  return (
    <div className="space-y-4">
      <h4 className="font-medium text-gray-700">Time Range</h4>

      {/* Timezone Display Badge */}
      <div className="flex items-center space-x-2 mb-3">
        <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="text-sm font-medium text-blue-700 bg-blue-100 px-3 py-1 rounded-full">
          {getTimezoneDisplay(timezone)}
        </span>
      </div>

      {/* Date Range */}
      <div className="space-y-2">
        <div className="flex flex-col space-y-2">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600 min-w-[3rem]">From:</label>
            <input
              type="datetime-local"
              step="1"
              value={timeRange.start}
              onChange={(e) => onTimeRangeChange({ ...timeRange, start: e.target.value })}
              className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600 min-w-[3rem]">To:</label>
            <input
              type="datetime-local"
              step="1"
              value={timeRange.end}
              onChange={(e) => onTimeRangeChange({ ...timeRange, end: e.target.value })}
              className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
          </div>
        </div>
        <p className="text-xs text-gray-500">
          All times are interpreted in <span className="font-medium text-blue-600">{getTimezoneDisplay(timezone)}</span>
        </p>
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