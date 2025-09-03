// frontend/src/components/TimeFilter.js
import React, { useState, useEffect } from 'react';
import { Button } from './Button';

export const TimeFilter = ({ 
  timeRange, 
  dayType, 
  onTimeRangeChange, 
  onDayTypeChange, 
  onApply, 
  onReset,
  originalTimeRange 
}) => {
  const [localTimeRange, setLocalTimeRange] = useState(timeRange);
  const [localDayType, setLocalDayType] = useState(dayType);

  // Update local state when props change
  useEffect(() => {
    setLocalTimeRange(timeRange);
    setLocalDayType(dayType);
  }, [timeRange, dayType]);

  const dayTypeOptions = [
    { value: 'all', label: 'All Days' },
    { value: 'weekdays', label: 'Weekdays' },
    { value: 'weekends', label: 'Weekends' }
  ];

  const handleApply = () => {
    onTimeRangeChange(localTimeRange);
    onDayTypeChange(localDayType);
    onApply();
  };

  const handleReset = () => {
    const resetTimeRange = originalTimeRange || { start: '', end: '' };
    const resetDayType = 'all';
    
    setLocalTimeRange(resetTimeRange);
    setLocalDayType(resetDayType);
    onTimeRangeChange(resetTimeRange);
    onDayTypeChange(resetDayType);
    onReset();
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="space-y-4">
        <h4 className="font-medium text-gray-700">Time Range Filter</h4>

        {/* Date Range */}
        <div className="space-y-3">
          <label className="text-sm font-medium text-gray-600">Time Range:</label>
          <div className="flex flex-col space-y-2">
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-600 min-w-[3rem]">From:</label>
              <input
                type="datetime-local"
                step="1"
                value={localTimeRange.start}
                onChange={(e) => setLocalTimeRange({ ...localTimeRange, start: e.target.value })}
                className="flex-1 px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-600 min-w-[3rem]">To:</label>
              <input
                type="datetime-local"
                step="1"
                value={localTimeRange.end}
                onChange={(e) => setLocalTimeRange({ ...localTimeRange, end: e.target.value })}
                className="flex-1 px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <p className="text-xs text-gray-500">
            All times are displayed in the timezone set during data upload
          </p>
        </div>

        {/* Day Type Filter */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-600">Days:</label>
          <div className="flex bg-gray-100 rounded-md p-1">
            {dayTypeOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setLocalDayType(option.value)}
                className={`px-3 py-1 text-sm rounded transition-colors ${
                  localDayType === option.value
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-2 pt-2 border-t border-gray-200">
          <Button variant="outline" onClick={handleReset}>
            Reset
          </Button>
          <Button onClick={handleApply}>
            Apply
          </Button>
        </div>
      </div>
    </div>
  );
};