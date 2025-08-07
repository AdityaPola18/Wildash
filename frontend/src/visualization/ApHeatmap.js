import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

const ApHeatmap = ({ data }) => {
  const d3Container = useRef(null);
  const [timeRange, setTimeRange] = React.useState('day');

  // Create the D3 visualization
  useEffect(() => {
    if (data && data.length > 0 && d3Container.current) {
      const svg = d3.select(d3Container.current);
      svg.selectAll("*").remove(); // Clear previous rendering

      const width = 800;
      const height = 600;

      // Create a building floor plan outline (simplified rectangle for demo)
      svg.append("rect")
        .attr("x", 100)
        .attr("y", 50)
        .attr("width", 600)
        .attr("height", 450)
        .attr("fill", "none")
        .attr("stroke", "#ccc")
        .attr("stroke-width", 2);

      // Add some "rooms" to make it look like a floor plan
      const rooms = [
        { x: 100, y: 50, width: 200, height: 150 },
        { x: 300, y: 50, width: 200, height: 150 },
        { x: 500, y: 50, width: 200, height: 150 },
        { x: 100, y: 200, width: 150, height: 150 },
        { x: 250, y: 200, width: 150, height: 150 },
        { x: 400, y: 200, width: 150, height: 150 },
        { x: 550, y: 200, width: 150, height: 150 },
        { x: 100, y: 350, width: 200, height: 150 },
        { x: 300, y: 350, width: 200, height: 150 },
        { x: 500, y: 350, width: 200, height: 150 }
      ];

      // Draw room outlines
      rooms.forEach(room => {
        svg.append("rect")
          .attr("x", room.x)
          .attr("y", room.y)
          .attr("width", room.width)
          .attr("height", room.height)
          .attr("fill", "none")
          .attr("stroke", "#ddd")
          .attr("stroke-width", 1);
      });

      // Assign synthetic positions for each AP (in a real app, you'd have actual coordinates)
      const apPositions = {};
      const uniqueAPs = [...new Set(data.map(item => item.name || item.ap_id))];

      // Create a grid layout for the APs within the floor plan
      const gridSize = Math.ceil(Math.sqrt(uniqueAPs.length));
      const cellWidth = 600 / gridSize;
      const cellHeight = 450 / gridSize;

      uniqueAPs.forEach((ap, i) => {
        const row = Math.floor(i / gridSize);
        const col = i % gridSize;

        apPositions[ap] = {
          x: 100 + (col * cellWidth) + (cellWidth / 2),
          y: 50 + (row * cellHeight) + (cellHeight / 2)
        };
      });

      // Calculate the maximum count to normalize the heat intensity
      const maxCount = Math.max(...data.map(ap => ap.value || ap.count || ap.total || ap.uniqueDevices || 0), 1);

      // Function to get circle color based on count
      const getCircleColor = (count) => {
        const intensity = count / maxCount;
        if (intensity > 0.75) return "#d73027"; // Red
        if (intensity > 0.5) return "#fc8d59";  // Orange
        if (intensity > 0.25) return "#fee090"; // Yellow
        return "#e0f3f8";                       // Light blue
      };

      // Draw the access points as circles
      const circles = svg.selectAll(".ap-circle")
        .data(data)
        .enter()
        .append("g")
        .attr("class", "ap-circle");

      // Add heatmap effect with gradient circles
      circles.append("circle")
        .attr("cx", d => {
          const ap = d.name || d.ap_id;
          return apPositions[ap] ? apPositions[ap].x : width / 2;
        })
        .attr("cy", d => {
          const ap = d.name || d.ap_id;
          return apPositions[ap] ? apPositions[ap].y : height / 2;
        })
        .attr("r", d => 30 + ((d.value || d.count || d.total || d.uniqueDevices || 0) / maxCount) * 50)
        .attr("fill", d => getCircleColor(d.value || d.count || d.total || d.uniqueDevices || 0))
        .attr("opacity", 0.5);

      // Add the AP markers
      circles.append("circle")
        .attr("cx", d => {
          const ap = d.name || d.ap_id;
          return apPositions[ap] ? apPositions[ap].x : width / 2;
        })
        .attr("cy", d => {
          const ap = d.name || d.ap_id;
          return apPositions[ap] ? apPositions[ap].y : height / 2;
        })
        .attr("r", 8)
        .attr("fill", "#333")
        .attr("stroke", "#fff")
        .attr("stroke-width", 2);

      // Add AP labels
      circles.append("text")
        .attr("x", d => {
          const ap = d.name || d.ap_id;
          return apPositions[ap] ? apPositions[ap].x : width / 2;
        })
        .attr("y", d => {
          const ap = d.name || d.ap_id;
          return apPositions[ap] ? apPositions[ap].y + 25 : height / 2 + 25;
        })
        .attr("text-anchor", "middle")
        .attr("font-size", 10)
        .text(d => (d.name || d.ap_id).split('.').slice(-2).join('.'));

      // Add activity count labels
      circles.append("text")
        .attr("x", d => {
          const ap = d.name || d.ap_id;
          return apPositions[ap] ? apPositions[ap].x : width / 2;
        })
        .attr("y", d => {
          const ap = d.name || d.ap_id;
          return apPositions[ap] ? apPositions[ap].y + 40 : height / 2 + 40;
        })
        .attr("text-anchor", "middle")
        .attr("font-size", 10)
        .attr("font-weight", "bold")
        .text(d => `${d.value || d.count || d.total || d.uniqueDevices || 0} events`);

      // Add legend
      const legend = svg.append("g")
        .attr("transform", "translate(620, 50)");

      const legendItems = [
        { label: "High Activity", color: "#d73027" },
        { label: "Medium-High", color: "#fc8d59" },
        { label: "Medium-Low", color: "#fee090" },
        { label: "Low Activity", color: "#e0f3f8" }
      ];

      legendItems.forEach((item, i) => {
        legend.append("circle")
          .attr("cx", 10)
          .attr("cy", i * 25 + 10)
          .attr("r", 8)
          .attr("fill", item.color);

        legend.append("text")
          .attr("x", 25)
          .attr("y", i * 25 + 14)
          .attr("font-size", 12)
          .text(item.label);
      });
    }
  }, [data]);

  const handleTimeRangeChange = (event) => {
    setTimeRange(event.target.value);
    // In a real application, you would refetch data based on the time range
  };

  return (
    <div className="flex flex-col w-full">
      <div className="p-4 bg-white rounded-lg shadow mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Access Point Activity Heatmap</h2>

          <div>
            <select
              value={timeRange}
              onChange={handleTimeRangeChange}
              className="py-2 px-4 border rounded"
            >
              <option value="day">Last 24 Hours</option>
              <option value="week">Last Week</option>
              <option value="month">Last Month</option>
            </select>
          </div>
        </div>

        <div className="h-96 border rounded overflow-hidden bg-gray-50">
          {data && data.length > 0 ? (
            <svg
              ref={d3Container}
              style={{ width: "100%", height: "100%" }}
              viewBox="0 0 800 600"
              preserveAspectRatio="xMidYMid meet"
            />
          ) : (
            <div className="flex justify-center items-center h-full">
              <p>No access point data available for visualization</p>
            </div>
          )}
        </div>

        <div className="mt-4 text-sm text-gray-600">
          <p>This visualization shows WiFi activity levels across access points.</p>
          <p>Larger and more intensely colored circles indicate higher activity (connections + disconnections).</p>
          <p>The layout represents an approximate floor plan of the building.</p>
        </div>
      </div>
    </div>
  );
};

export default ApHeatmap;