// frontend/src/components/SpatialFilter.js
import React, { useState, useEffect } from 'react';
import { Button } from './Button';

export const SpatialFilter = ({ 
  availableAPs, 
  selectedAPs, 
  onSelectedAPsChange, 
  apStats = {},
  onApply,
  onReset 
}) => {
  const [localSelectedAPs, setLocalSelectedAPs] = useState(selectedAPs);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortMode, setSortMode] = useState('alphabetical');
  const [sortedAPs, setSortedAPs] = useState([]);

  // Update local state when props change
  useEffect(() => {
    setLocalSelectedAPs(selectedAPs);
  }, [selectedAPs]);

  useEffect(() => {
    // Sort APs based on selected mode
    let sorted = [...availableAPs];

    if (sortMode === 'alphabetical') {
      sorted.sort((a, b) => a.localeCompare(b));
    } else if (sortMode === 'alphabetical-desc') {
      sorted.sort((a, b) => b.localeCompare(a));
    } else if (sortMode === 'volume') {
      sorted.sort((a, b) => {
        const volumeA = apStats[a]?.activityCount || 0;
        const volumeB = apStats[b]?.activityCount || 0;
        return volumeB - volumeA; // Descending order
      });
    } else if (sortMode === 'volume-asc') {
      sorted.sort((a, b) => {
        const volumeA = apStats[a]?.activityCount || 0;
        const volumeB = apStats[b]?.activityCount || 0;
        return volumeA - volumeB; // Ascending order
      });
    }

    setSortedAPs(sorted);
  }, [availableAPs, sortMode, apStats]);

  const filteredAPs = sortedAPs.filter(ap =>
    ap.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSelectAll = () => {
    setLocalSelectedAPs(new Set(availableAPs));
  };

  const handleSelectNone = () => {
    setLocalSelectedAPs(new Set());
  };

  const handleAPToggle = (ap) => {
    const newSelected = new Set(localSelectedAPs);
    if (newSelected.has(ap)) {
      newSelected.delete(ap);
    } else {
      newSelected.add(ap);
    }
    setLocalSelectedAPs(newSelected);
  };

  const handleApply = () => {
    onSelectedAPsChange(localSelectedAPs);
    onApply();
  };

  const handleReset = () => {
    const resetSelected = new Set(availableAPs);
    setLocalSelectedAPs(resetSelected);
    onSelectedAPsChange(resetSelected);
    onReset();
  };

  const getAPDisplayName = (ap) => {
    const count = apStats[ap]?.activityCount;
    if (count !== undefined && count !== null) {
      return `(${count}) ${ap}`;
    }
    return ap;
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-medium text-gray-700">Building Filter</h4>
          <span className="text-sm text-gray-500">
            {localSelectedAPs.size} / {availableAPs.length} selected
          </span>
        </div>

        {/* Sort Mode Dropdown */}
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-600">Sort by:</label>
          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="alphabetical">Name (A-Z)</option>
            <option value="alphabetical-desc">Name (Z-A)</option>
            <option value="volume">Activity (High to Low)</option>
            <option value="volume-asc">Activity (Low to High)</option>
          </select>
        </div>

        {/* Search and Quick Controls */}
        <div className="space-y-2">
          <input
            type="text"
            placeholder="Search buildings..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={handleSelectAll}>
              Select All
            </Button>
            <Button size="sm" variant="outline" onClick={handleSelectNone}>
              Select None
            </Button>
          </div>
        </div>

        {/* AP List */}
        <div className="max-h-48 overflow-y-auto border border-gray-200 rounded p-3">
          {filteredAPs.length > 0 ? (
            filteredAPs.map((ap) => (
              <label key={ap} className="flex items-center py-1 cursor-pointer hover:bg-gray-50 rounded px-1">
                <input
                  type="checkbox"
                  checked={localSelectedAPs.has(ap)}
                  onChange={() => handleAPToggle(ap)}
                  className="mr-2 rounded"
                />
                <span className="text-sm text-gray-700">{getAPDisplayName(ap)}</span>
              </label>
            ))
          ) : (
            <p className="text-sm text-gray-500 text-center py-2">No buildings found</p>
          )}
        </div>

        {Object.keys(apStats).length === 0 && (
          <p className="text-xs text-gray-500 italic">
            Activity counts loading...
          </p>
        )}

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