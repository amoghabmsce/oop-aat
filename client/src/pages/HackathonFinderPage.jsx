import React from 'react';
import { Navigate } from 'react-router-dom';

/**
 * Legacy hackathon route redirect to Find Teammates.
 */
export default function HackathonFinderPage() {
  return <Navigate to="/find-teammates" replace />;
}
