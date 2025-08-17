// src/components/visualizations/MapView.js
import React, { useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

export const MapView = ({ data }) => {
  const { markers, center, bounds } = useMemo(() => {
    if (!data || data.length === 0) {
      return {
        markers: [],
        center: [35.2271, -80.8431], // Charlotte, NC
        bounds: null,
      };
    }

    const markers = [];
    const coordinates = [];

    data.forEach(item => {
      if (item.ap_coordinate) {
        const [lat, lng] = item.ap_coordinate.split(',').map(Number);
        if (!isNaN(lat) && !isNaN(lng)) {
          markers.push({
            id: item.ap_id,
            position: [lat, lng],
            name: item.ap_id,
            type: item.location_geo_type,
            feature: item.location_feature,
          });
          coordinates.push([lat, lng]);
        }
      }
    });

    let center = [35.2271, -80.8431];
    let bounds = null;

    if (coordinates.length > 0) {
      const lats = coordinates.map(c => c[0]);
      const lngs = coordinates.map(c => c[1]);
      center = [
        (Math.min(...lats) + Math.max(...lats)) / 2,
        (Math.min(...lngs) + Math.max(...lngs)) / 2,
      ];
      bounds = [[Math.min(...lats), Math.min(...lngs)], [Math.max(...lats), Math.max(...lngs)]];
    }

    return { markers, center, bounds };
  }, [data]);

  return (
    <div className="h-full w-full rounded-lg overflow-hidden">
      <MapContainer
        center={center}
        zoom={13}
        bounds={bounds}
        className="h-full w-full"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        {markers.map(marker => (
          <Marker key={marker.id} position={marker.position}>
            <Popup>
              <div className="text-sm">
                <p className="font-semibold">{marker.name}</p>
                <p>Type: {marker.type}</p>
                <p>Feature: {marker.feature}</p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};
