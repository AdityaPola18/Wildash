import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button, Card } from '../components';

export const Home = () => {
  const { user } = useAuth();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 sm:text-5xl md:text-6xl">
          Welcome to <span className="text-primary-600">WiLDash</span>
        </h1>
        <p className="mt-3 max-w-md mx-auto text-base text-gray-500 sm:text-lg md:mt-5 md:text-xl md:max-w-3xl">
          Simplifying spatial and temporal data insights from WiFi access point logs
        </p>

        <div className="mt-5 max-w-md mx-auto sm:flex sm:justify-center md:mt-8">
          {user ? (
            <div className="rounded-md shadow">
              <Link to="/upload">
                <Button size="lg" className="w-full">
                  Upload Data
                </Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="rounded-md shadow">
                <Link to="/login">
                  <Button size="lg" variant="outline" className="w-full">
                    Sign In
                  </Button>
                </Link>
              </div>
              <div className="mt-3 rounded-md shadow sm:mt-0 sm:ml-3">
                <Link to="/register">
                  <Button size="lg" className="w-full">
                    Get Started
                  </Button>
                </Link>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="mt-24">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          <Card>
            <div className="flex items-center justify-center h-12 w-12 rounded-md bg-primary-500 text-white">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>
            <h3 className="mt-4 text-lg font-medium text-gray-900">Easy Upload</h3>
            <p className="mt-2 text-base text-gray-500">
              Upload CSV, ZIP, or LOG files containing WiFi access point data with automatic format detection.
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-center h-12 w-12 rounded-md bg-primary-500 text-white">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <h3 className="mt-4 text-lg font-medium text-gray-900">Smart Analysis</h3>
            <p className="mt-2 text-base text-gray-500">
              Automatic processing to extract meaningful patterns about device movements and network usage.
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-center h-12 w-12 rounded-md bg-primary-500 text-white">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h3 className="mt-4 text-lg font-medium text-gray-900">Interactive Maps</h3>
            <p className="mt-2 text-base text-gray-500">
              Visualize access point locations and activity patterns on interactive maps with real-time data.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
};