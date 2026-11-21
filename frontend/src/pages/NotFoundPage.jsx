import React from 'react';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      <h1 className="text-6xl font-resort font-bold text-ocean-900 mb-2">404</h1>
      <p className="text-xl font-medium text-driftwood-600 mb-4">Page Not Found</p>
      <p className="text-sm text-driftwood-400 max-w-md mb-6">
        The requested page does not exist or has been moved.
      </p>
      <Link
        to="/dashboard"
        className="inline-flex items-center px-4 py-2.5 bg-ocean-600 text-white rounded-lg text-sm font-medium hover:bg-ocean-700 transition-colors shadow-sm"
      >
        <Home className="w-4 h-4 mr-2" />
        Return to Dashboard
      </Link>
    </div>
  );
}

