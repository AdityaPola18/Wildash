// frontend/src/components/SpatialFilter.js
import React, { useState } from 'react';
import { Button } from './Button';

export const SpatialFilter = ({ availableAPs, selectedAPs, onSelectedAPsChange }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredAPs = availableAPs.filter(ap =>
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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-medium text-gray-700">Access Points Filter</h4>
        <span className="text-sm text-gray-500">
          {selectedAPs.size} / {availableAPs.length} selected
        </span>
      </div>

      {/* Search and Controls */}
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Search APs..."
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
      <div className="max-h-40 overflow-y-auto border border-gray-200 rounded p-2">
        {filteredAPs.map((ap) => (
          <label key={ap} className="flex items-center py-1 cursor-pointer hover:bg-gray-50">
            <input
              type="checkbox"
              checked={selectedAPs.has(ap)}
              onChange={() => handleAPToggle(ap)}
              className="mr-2 rounded"
            />
            <span className="text-sm text-gray-700">{ap}</span>
          </label>
        ))}
      </div>
    </div>
  );
};