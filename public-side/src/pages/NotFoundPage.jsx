import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';

export const NotFoundPage = () => {
  useEffect(() => {
    document.title = 'Page Not Found | AP Furniture';
  }, []);

  return (
    <main className="min-h-[70vh] flex items-center justify-center bg-[#FAF9F6] py-16 px-4">
      <div className="max-w-md w-full text-center bg-white p-8 sm:p-12 rounded-3xl border border-gray-200/80 shadow-soft">
        <span className="font-serif text-7xl font-bold text-primary">404</span>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-brandText mt-4">
          Space Not Found
        </h1>
        <p className="text-sm text-brandText-muted mt-2 leading-relaxed">
          The page or piece you are searching for might have been relocated or is currently resting in our archives.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to="/" className="w-full sm:w-auto btn-primary py-3 px-6 text-xs flex items-center justify-center gap-2">
            <Home className="w-4 h-4" />
            <span>Return Home</span>
          </Link>
          <Link to="/shop" className="w-full sm:w-auto btn-outline py-3 px-6 text-xs flex items-center justify-center gap-2">
            <ArrowLeft className="w-4 h-4" />
            <span>Shop Furniture</span>
          </Link>
        </div>
      </div>
    </main>
  );
};
