// frontend/src/components/FilterPanel.js
import React, { useState } from 'react';
import { TimeFilter } from './TimeFilter';
import { SpatialFilter } from './SpatialFilter';
import { Button } from './Button';

export const FilterPanel = ({
  filters,
  onFiltersChange,
  availableAPs,
  apStats,
  onApplyFilters,
  onResetFilters
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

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
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm mb-6">
      {/* Header */}
      <div
        className="flex items-center justify-between p-4 cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <h3 className="text-lg font-medium text-gray-900">Filters</h3>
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
        <div className="border-t border-gray-200 p-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Time Filter */}
            <TimeFilter
              timeRange={filters.timeRange}
              dayType={filters.dayType}
              onTimeRangeChange={updateTimeRange}
              onDayTypeChange={updateDayType}
            />

            {/* Spatial Filter with AP Stats */}
            <SpatialFilter
              availableAPs={availableAPs}
              selectedAPs={filters.selectedAPs}
              onSelectedAPsChange={updateSelectedAPs}
              apStats={apStats}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-2 mt-4 pt-4 border-t border-gray-200">
            <Button variant="outline" onClick={onResetFilters}>
              Reset
            </Button>
            <Button onClick={onApplyFilters}>
              Apply Filters
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};