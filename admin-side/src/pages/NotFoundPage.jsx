import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';

export const NotFoundPage = () => {
  useEffect(() => {
    document.title = 'Page Not Found | AP Furniture Admin';
  }, []);

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#252525] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-gray-200/80 shadow-card text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EAE4D8]/70 text-[#244B3C] flex items-center justify-center">
          <AlertCircle className="w-7 h-7" />
        </div>
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#B99A62] block">
          404 • Route Not Found
        </span>
        <h1 className="font-serif text-3xl font-bold text-[#244B3C]">
          Admin Page Not Found
        </h1>
        <p className="text-sm text-[#626262]">
          The requested admin route does not exist. Return to the dashboard or sign in to continue.
        </p>
        <div className="pt-2">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#244B3C] hover:bg-[#19352A] text-white text-xs font-semibold transition-colors shadow-soft"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Go to Dashboard</span>
          </Link>
        </div>
      </div>
    </main>
  );
};
