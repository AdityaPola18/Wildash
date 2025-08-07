// src/App.js
import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './authentication/AuthContext';
import Layout from './Layout';
import Home from './home/Home';
import Login from './authentication/Login';
import Register from './authentication/Register';
import Results from './visualization/Results';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/results" element={<Results />} />
          </Routes>
        </Layout>
      </Router>
    </AuthProvider>
  );
}

export default App;