import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import LoginScreen from '@/components/LoginScreen';
import MainMenu from '@/components/MainMenu';
import ProtectedRoute from '@/components/ProtectedRoute';

// Placeholder components for future pages
const GameScreen = () => <div style={{ padding: 40 }}>Game screen (coming soon)</div>;
const ProfileScreen = () => <div style={{ padding: 40 }}>Profile screen (coming soon)</div>;
const NotFound = () => <div style={{ padding: 40 }}>404 - Not Found</div>;

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginScreen />} />
          <Route path="/menu" element={<ProtectedRoute><MainMenu /></ProtectedRoute>} />
          <Route path="/game" element={<ProtectedRoute><GameScreen /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute requireRegistered={true}><ProfileScreen /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
