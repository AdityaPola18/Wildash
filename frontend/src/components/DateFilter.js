// frontend/src/components/DateFilter.js
import React from 'react';
import { Button } from './Button';
import { cn } from '../utils/helpers';

export const DateFilter = ({
  startDate,
  endDate,
  dayFilter,
  onStartDateChange,
  onEndDateChange,
  onDayFilterChange,
  onApply,
  onReset,
  className = ''
}) => {
  const dayFilterOptions = [
    { value: 'all', label: 'All Days' },
    { value: 'weekdays', label: 'Weekdays Only' },
    { value: 'weekends', label: 'Weekends Only' }
  ];

  return (
    <div className={cn('bg-white border rounded-lg shadow-sm p-4 mb-6', className)}>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center space-x-2">
          <label className="text-sm font-medium text-gray-700 whitespace-nowrap">
            Date Range:
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => onStartDateChange(e.target.value)}
            className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          <span className="text-gray-500">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => onEndDateChange(e.target.value)}
            className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <div className="flex items-center space-x-2">
          <label className="text-sm font-medium text-gray-700 whitespace-nowrap">
            Days:
          </label>
          <div className="flex bg-gray-100 rounded-md p-1">
            {dayFilterOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => onDayFilterChange(option.value)}
                className={cn(
                  'px-3 py-1 text-sm rounded-md transition-colors',
                  dayFilter === option.value
                    ? 'bg-white text-primary-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center space-x-2 ml-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={onReset}
          >
            Reset
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={onApply}
          >
            Apply Filters
          </Button>
        </div>
      </div>
    </div>
  );
};