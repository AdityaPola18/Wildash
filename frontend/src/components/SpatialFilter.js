// frontend/src/components/SpatialFilter.js
import React, { useState, useEffect } from 'react';
import { Button } from './Button';

export const SpatialFilter = ({ availableAPs, selectedAPs, onSelectedAPsChange, apStats = {} }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortMode, setSortMode] = useState('alphabetical');
  const [sortedAPs, setSortedAPs] = useState([]);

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
    onSelectedAPsChange(new Set(availableAPs));
  };

  const handleSelectNone = () => {
    onSelectedAPsChange(new Set());
  };

  const handleAPToggle = (ap) => {
    const newSelected = new Set(selectedAPs);
    if (newSelected.has(ap)) {
      newSelected.delete(ap);
    } else {
      newSelected.add(ap);
    }
    onSelectedAPsChange(newSelected);
  };

  const getAPDisplayName = (ap) => {
    const count = apStats[ap]?.activityCount;
    if (count !== undefined && count !== null) {
      return `(${count}) ${ap}`;
    }
    return ap;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-medium text-gray-700">Building Filter</h4>
        <span className="text-sm text-gray-500">
          {selectedAPs.size} / {availableAPs.length} selected
        </span>
      </div>

      {/* Sort Mode Dropdown */}
      <div className="flex items-center gap-2">
        <label className="text-sm text-gray-600">Sort by:</label>
        <select
          value={sortMode}
          onChange={(e) => setSortMode(e.target.value)}
          className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
        >
          <option value="alphabetical">Name (A-Z)</option>
          <option value="alphabetical-desc">Name (Z-A)</option>
          <option value="volume">Activity (High to Low)</option>
          <option value="volume-asc">Activity (Low to High)</option>
        </select>
      </div>

      {/* Search and Controls */}
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Search buildings..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
        <Button size="sm" variant="outline" onClick={handleSelectAll}>
          All
        </Button>
        <Button size="sm" variant="outline" onClick={handleSelectNone}>
          None
        </Button>
      </div>

      {/* AP List */}
      <div className="max-h-48 overflow-y-auto border border-gray-200 rounded p-2">
        {filteredAPs.length > 0 ? (
          filteredAPs.map((ap) => (
            <label key={ap} className="flex items-center py-1 cursor-pointer hover:bg-gray-50">
              <input
                type="checkbox"
                checked={selectedAPs.has(ap)}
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
    </div>
  );
};