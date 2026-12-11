import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface NotFoundPageProps {
  onNavigate: (path: string) => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ onNavigate }) => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B1310] p-6 text-center text-[#F7F4EC]">
      <p className="font-mono text-xs tracking-widest text-[#E8C56E] uppercase">404</p>
      <h1 className="font-display mt-3 text-3xl font-semibold sm:text-4xl">Page Not Found</h1>
      <p className="mt-3 max-w-md text-sm text-[#BDB7A7]">
        The page or greeting card link you requested does not exist.
      </p>
      <div className="mt-7 flex gap-3">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return Home</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/create')}
          className="inline-flex items-center rounded-lg bg-[#C9A24D] px-4 py-2.5 text-xs font-semibold text-[#0B1310]"
        >
          Create a Card
        </button>
      </div>
    </div>
  );
};
