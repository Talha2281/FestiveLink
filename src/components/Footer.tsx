import React, { useState } from 'react';
import { X } from 'lucide-react';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  return (
    <footer className="border-t border-[#C9A24D]/15 bg-[#080E0C] text-[#BDB7A7]">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <span className="font-display text-xl font-semibold text-[#F7F4EC]">FestiveLink</span>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#A59F90]">
              Personalized animated greeting cards crafted for Christmas, Birthdays, Weddings,
              Anniversaries, Valentine’s Day, and Eid Mubarak. Share bespoke moments through one
              memorable link.
            </p>
            <p className="mt-4 text-xs text-[#8C8677]">
              Support & Inquiries: hello@festivelink.studio
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#F7F4EC]">Explore</h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/create')}
                  className="hover:text-[#F7F4EC] transition-colors"
                >
                  Card Generator
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/card/emma-winter-wish')}
                  className="hover:text-[#F7F4EC] transition-colors"
                >
                  Live Sample Card
                </button>
              </li>
              <li>
                <a href="#contact" className="hover:text-[#F7F4EC] transition-colors">
                  Custom Orders
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#F7F4EC]">Legal</h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModal('privacy')}
                  className="hover:text-[#F7F4EC] transition-colors"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModal('terms')}
                  className="hover:text-[#F7F4EC] transition-colors"
                >
                  Terms of Service
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#8C8677] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} FestiveLink Studio. All rights reserved.</p>
          <p>Christmas · Birthday · Wedding · Anniversary · Valentine’s · Eid Mubarak</p>
        </div>
      </div>

      {legalModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={legalModal === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#C9A24D]/25 bg-[#111B17] p-6 text-[#F7F4EC] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h2 className="font-display text-xl font-semibold">
                {legalModal === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
              </h2>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#BDB7A7] hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#CFC9B9]">
              {legalModal === 'privacy' ? (
                <>
                  <p>
                    FestiveLink stores only the greeting details required to display each personalized
                    card (recipient name, sender name, greeting message, selected theme, and optional
                    uploaded photo).
                  </p>
                  <p>
                    Public greeting links reveal only public card fields and never expose customer
                    emails, order references, or internal administrative notes.
                  </p>
                  <p>
                    Uploaded images are restricted to JPEG, PNG, and WebP formats up to 5 MB and are
                    validated before storage.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Each generated FestiveLink card receives an individual shareable URL active until
                    its configured expiration date.
                  </p>
                  <p>
                    Card links may be activated, deactivated, edited, extended, or removed in
                    accordance with customer fulfillment requests.
                  </p>
                  <p>
                    Greeting messages are rendered strictly as plain text with zero executable script
                    support to keep recipients safe.
                  </p>
                </>
              )}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="rounded-lg bg-[#C9A24D] px-4 py-2 text-sm font-semibold text-[#0B1310]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
