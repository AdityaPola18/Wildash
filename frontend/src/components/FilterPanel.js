// frontend/src/components/FilterPanel.js
import React, { useState } from 'react';
import { TimeFilter } from './TimeFilter';
import { SpatialFilter } from './SpatialFilter';

export const FilterPanel = ({
  filters,
  onFiltersChange,
  availableAPs,
  apStats,
  onApplyFilters,
  onResetFilters,
  originalTimeRange
}) => {
  const [isExpanded, setIsExpanded] = useState(true);

  const updateTimeRange = (timeRange) => {
    onFiltersChange({ ...filters, timeRange });
  };

  const updateDayType = (dayType) => {
    onFiltersChange({ ...filters, dayType });
  };

  const updateSelectedAPs = (selectedAPs) => {
    onFiltersChange({ ...filters, selectedAPs });
  };

  return (
    <div className="mb-6">
      {/* Header */}
      <div
        className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-t-lg cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <h3 className="text-lg font-medium text-gray-900">Data Filters</h3>
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-500">
            {filters.selectedAPs.size > 0 && `${filters.selectedAPs.size} buildings selected`}
          </span>
          <svg
            className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {/* Filter Content */}
      {isExpanded && (
        <div className="border border-t-0 border-gray-200 rounded-b-lg bg-gray-50 p-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Time Range Filter Module */}
            <TimeFilter
              timeRange={filters.timeRange}
              dayType={filters.dayType}
              onTimeRangeChange={updateTimeRange}
              onDayTypeChange={updateDayType}
              onApply={onApplyFilters}
              onReset={onApplyFilters}
              originalTimeRange={originalTimeRange}
            />

            {/* Building Filter Module */}
            <SpatialFilter
              availableAPs={availableAPs}
              selectedAPs={filters.selectedAPs}
              onSelectedAPsChange={updateSelectedAPs}
              apStats={apStats}
              onApply={onApplyFilters}
              onReset={onApplyFilters}
            />
          </div>
        </div>
      )}
    </div>
  );
};