import React, { useEffect, useState } from 'react';
import { ArrowLeft, CalendarX2 } from 'lucide-react';
import type { PublicCardView } from '../types';
import { fetchPublicCardBySlug } from '../services/apiClient';
import { getThemeById } from '../templates/allThemes';
import { CelebrationOpeningCeremony } from '../components/CelebrationOpeningCeremony';

interface PublicCardPageProps {
  slug: string;
  onNavigate: (path: string) => void;
}

export const PublicCardPage: React.FC<PublicCardPageProps> = ({ slug, onNavigate }) => {
  const [card, setCard] = useState<PublicCardView | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'expired' | 'not_found'>('loading');

  useEffect(() => {
    let active = true;
    setStatus('loading');

    fetchPublicCardBySlug(slug)
      .then((data) => {
        if (!active) return;
        setCard(data);
        setStatus('ready');
      })
      .catch((err: Error & { status?: number; code?: string }) => {
        if (!active) return;
        if (err.code === 'EXPIRED' || err.code === 'INACTIVE' || err.status === 410) {
          setStatus('expired');
        } else {
          setStatus('not_found');
        }
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B1310] p-6 text-[#F7F4EC]">
        <div className="w-full max-w-xl animate-pulse rounded-2xl border border-white/10 bg-[#111C18] p-10 text-center">
          <div className="mx-auto h-4 w-32 rounded bg-white/10" />
          <div className="mx-auto mt-8 h-28 w-28 rounded-full bg-white/10" />
          <div className="mx-auto mt-6 h-8 w-64 rounded bg-white/10" />
          <div className="mx-auto mt-4 h-16 w-full max-w-md rounded bg-white/10" />
        </div>
      </div>
    );
  }

  if (status === 'expired' || status === 'not_found') {
    const isExpired = status === 'expired';
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B1310] p-6 text-center text-[#F7F4EC]">
        <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#111C18] p-8">
          <CalendarX2 className="mx-auto h-10 w-10 text-[#E8C56E]" />
          <h1 className="font-display mt-4 text-2xl font-semibold">
            {isExpired ? 'This Greeting Card Is No Longer Active' : 'Greeting Card Not Found'}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#BDB7A7]">
            {isExpired
              ? 'This personalized greeting card has expired or been deactivated by its sender.'
              : 'We could not find a greeting card matching this link. Please check the URL or create a new card.'}
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/20 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Home</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/create')}
              className="inline-flex min-h-[44px] items-center rounded-lg bg-[#C9A24D] px-4 py-2 text-xs font-semibold text-[#0B1310] hover:bg-[#D9B664]"
            >
              Create a New Card
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!card) return null;

  const theme = getThemeById(card.themeId);
  const ambientBackdrop = `radial-gradient(circle at 50% 25%, ${theme.palette.accentColor}2A 0%, transparent 58%), radial-gradient(circle at 80% 80%, ${theme.palette.accentText}18 0%, transparent 55%), #070D0B`;

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-between px-4 py-6 sm:px-6 sm:py-10"
      style={{ background: ambientBackdrop }}
    >
      <div className="w-full max-w-2xl">
        <div className="print:hidden mb-4 flex items-center justify-center">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="font-display text-sm font-medium tracking-wide text-[#BDB7A7] transition-colors hover:text-[#E8C56E]"
          >
            FestiveLink
          </button>
        </div>

        <CelebrationOpeningCeremony card={card} />
      </div>

      <footer className="print:hidden mt-8 flex flex-wrap items-center justify-center gap-2 text-center text-xs text-[#8D8778]">
        <span>Crafted with FestiveLink</span>
        <span aria-hidden="true">·</span>
        <span>Valid until {new Date(card.expiresAt).toLocaleDateString()}</span>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => onNavigate('/create')}
          className="underline decoration-white/20 underline-offset-4 transition-colors hover:text-[#F7F4EC]"
        >
          Send a card of your own
        </button>
      </footer>
    </div>
  );
};
