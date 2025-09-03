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

  const updateTimezone = (timezone) => {
    onFiltersChange({ ...filters, timezone });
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
          {filters.timezone && filters.timezone !== 'UTC' && (
            <span className="text-sm text-blue-600 bg-blue-50 px-2 py-1 rounded">
              {filters.timezone}
            </span>
          )}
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
          {/* Timezone Selector - Top Level */}
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <h4 className="font-medium text-blue-900">Data Timezone</h4>
                  <p className="text-sm text-blue-700">Select the timezone your data was collected in</p>
                </div>
              </div>
              <div className="min-w-48">
                <select
                  value={filters.timezone || 'EST'}
                  onChange={(e) => updateTimezone(e.target.value)}
                  className="w-full px-3 py-2 border border-blue-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="EST">EST (UTC-5) Eastern Standard</option>
                  <option value="EDT">EDT (UTC-4) Eastern Daylight</option>
                  <option value="CST">CST (UTC-6) Central Standard</option>
                  <option value="CDT">CDT (UTC-5) Central Daylight</option>
                  <option value="PST">PST (UTC-8) Pacific Standard</option>
                  <option value="PDT">PDT (UTC-7) Pacific Daylight</option>
                  <option value="UTC">UTC (UTC+0) Coordinated Universal</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Time Filter */}
            <TimeFilter
              timeRange={filters.timeRange}
              dayType={filters.dayType}
              timezone={filters.timezone || 'EST'}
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