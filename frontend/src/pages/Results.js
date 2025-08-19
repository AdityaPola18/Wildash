// frontend/src/pages/Results.js
import React from 'react';
// Import NavLink for tab navigation, Outlet for rendering child routes,
// and useSearchParams hook to read URL query parameters.
import { NavLink, Outlet, useSearchParams } from 'react-router-dom';

const Results = () => {
  // --- NEW CODE ---
  // useSearchParams is a React Router hook that provides access to the URL's query string.
  const [searchParams] = useSearchParams();
  // We extract the 'session_id' from the URL. e.g., /results?session_id=...
  const sessionId = searchParams.get('session_id');

  const tabs = [
    { name: 'Overview', path: 'overview' },
    { name: 'Temporal', path: 'temporal' },
    { name: 'Spatial', path: 'spatial' },
    { name: 'Network', path: 'network' },
  ];

  // If no session_id is found in the URL, it means the user accessed this page directly.
  // We display an error to guide them back to the upload page.
  if (!sessionId) {
    return (
      <div className="text-center p-8">
        <h2 className="text-2xl font-bold text-red-600">Session ID Missing</h2>
        <p className="mt-2">No analysis session was specified. Please upload a file to start.</p>
        <NavLink to="/upload" className="text-blue-500 hover:underline mt-4 inline-block">
          Go to Upload Page
        </NavLink>
      </div>
    );
  }

  return (
    <div>
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8" aria-label="Tabs">
          {tabs.map((tab) => (
            <NavLink
              key={tab.name}
              // When switching tabs, we must preserve the session_id in the URL.
              to={`${tab.path}?session_id=${sessionId}`}
              // This function determines the style of the tab based on whether it's active.
              className={({ isActive }) =>
                `whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
                  isActive
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`
              }
            >
              {tab.name}
            </NavLink>
          ))}
        </nav>
      </div>
      <div className="p-4">
        {/* The Outlet component is a placeholder that renders the currently active child route. */}
        {/* We pass the sessionId down to the child components (Temporal, Spatial, etc.) */}
        {/* using the 'context' prop, which they can access with the useOutletContext hook. */}
        <Outlet context={{ sessionId }} />
      </div>
    </div>
  );
};

export default Results;