import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Eye,
  KeyRound,
  Layers,
  PenTool,
  PlusCircle,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { OccasionCategorySlug, TeamCardNote, TeamCardPublic } from '../types';
import { useAuth } from '../hooks/useAuth';
import {
  claimTeamCardOwner,
  createTeamCard,
  createTeamCardNote,
  deleteTeamCardNote,
  fetchTeamCard,
  type TeamCardNoteInput,
  updateTeamCardNote,
  updateTeamCardSettings,
} from '../services/apiClient';
import { TEAM_OCCASION_DESIGNS } from '../utils/teamCardCanvas';
import { TeamCard3DStage } from '../components/TeamCard3DStage';
import { SignCardStudioModal } from '../components/SignCardStudioModal';

interface TeamCardPageProps {
  slugParam: string; // 'new', 'demo-team-birthday', or custom slug
  accessKeyParam?: string | null;
  onNavigate: (path: string) => void;
}

type PreviewRole = 'owner' | 'signer' | 'viewer';

const OCCASION_OPTIONS = Object.values(TEAM_OCCASION_DESIGNS);

export const TeamCardPage: React.FC<TeamCardPageProps> = ({
  slugParam,
  accessKeyParam,
  onNavigate,
}) => {
  const { token: adminToken } = useAuth();
  const isNewMode = slugParam === 'new';
  const activeSlug = isNewMode ? '' : slugParam || 'demo-team-birthday';

  const [loading, setLoading] = useState(!isNewMode);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [card, setCard] = useState<TeamCardPublic | null>(null);
  const [notes, setNotes] = useState<TeamCardNote[]>([]);

  // Server-confirmed permissions + in-memory credentials (never persisted in Web Storage)
  const [serverIsOwner, setServerIsOwner] = useState(false);
  const [serverCanSign, setServerCanSign] = useState(false);
  const [ownerKey, setOwnerKey] = useState<string | null>(null);
  const [contributorKey, setContributorKey] = useState<string | null>(accessKeyParam || null);
  const [signerToken, setSignerToken] = useState<string | null>(null);

  // Stage interaction state
  const [isCardOpen, setIsCardOpen] = useState(false);
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [previewRole, setPreviewRole] = useState<PreviewRole>('owner');
  const [signModalState, setSignModalState] = useState<{
    open: boolean;
    pageIndex: number;
    editingNote: TeamCardNote | null;
  }>({ open: false, pageIndex: 0, editingNote: null });

  // Owner & Share panels
  const [showShareModal, setShowShareModal] = useState(false);
  const [showOwnerDrawer, setShowOwnerDrawer] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Blank Team Card Setup form state
  const [newOccasion, setNewOccasion] = useState<OccasionCategorySlug>('birthday');
  const [newTitle, setNewTitle] = useState('Happy Birthday!');
  const [newRecipient, setNewRecipient] = useState('Alex Rivera');
  const [newHost, setNewHost] = useState('Product & Design Team');
  const [newSubtitle, setNewSubtitle] = useState(
    'Click any page to write a note or draw a doodle together.'
  );
  const [creatingBlank, setCreatingBlank] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Owner settings edit form
  const [editOccasion, setEditOccasion] = useState<OccasionCategorySlug>('birthday');
  const [editTitle, setEditTitle] = useState('');
  const [editRecipient, setEditRecipient] = useState('');
  const [editSubtitle, setEditSubtitle] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  // Claim owner form (when opening from another device)
  const [claimKeyInput, setClaimKeyInput] = useState('');
  const [claimingOwner, setClaimingOwner] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const loadBundle = useCallback(async () => {
    if (!activeSlug) return;
    setLoading(true);
    setLoadError(null);
    try {
      const effectiveAccess = accessKeyParam || contributorKey;
      const res = await fetchTeamCard(activeSlug, {
        accessKey: effectiveAccess,
        adminToken,
        ownerKey,
        signerToken,
      });
      setCard(res.card);
      setNotes(res.notes);
      setServerIsOwner(res.access.isOwner);
      setServerCanSign(res.access.canSign);
      if (res.contributorKey) {
        setContributorKey(res.contributorKey);
      }
      setEditOccasion(res.card.occasion);
      setEditTitle(res.card.cardTitle);
      setEditRecipient(res.card.recipientName);
      setEditSubtitle(res.card.subtitleMessage);

      // Default preview role cleanly
      setPreviewRole(res.access.isOwner ? 'owner' : res.access.canSign ? 'signer' : 'viewer');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load team card.');
    } finally {
      setLoading(false);
    }
  }, [activeSlug, accessKeyParam, contributorKey, adminToken, ownerKey, signerToken]);

  useEffect(() => {
    if (!isNewMode) {
      loadBundle();
    } else {
      setLoading(false);
    }
  }, [isNewMode, loadBundle]);

  // Effective role respects owner's live preview switcher while never escalating server rights
  const effectiveIsOwner = serverIsOwner && previewRole === 'owner';
  const effectiveCanSign =
    serverIsOwner
      ? previewRole === 'owner' || previewRole === 'signer'
      : serverCanSign;

  const handleCopyText = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      showToast('Copy failed — please select and copy the link manually.');
    }
  };

  const handleCreateBlankCard = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setCreatingBlank(true);
    try {
      const created = await createTeamCard({
        occasion: newOccasion,
        cardTitle: newTitle.trim(),
        recipientName: newRecipient.trim(),
        hostName: newHost.trim(),
        subtitleMessage: newSubtitle.trim(),
      });
      setOwnerKey(created.ownerKey);
      setContributorKey(created.contributorKey);
      setServerIsOwner(true);
      setServerCanSign(true);
      setPreviewRole('owner');
      setCard(created.card);
      setNotes([]);
      setIsCardOpen(false);
      setSpreadIndex(0);
      setShowShareModal(true);
      onNavigate(`/team-card/${created.card.slug}`);
      showToast('Blank team card created! Share the Contributor link with your team.');
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create blank card.');
    } finally {
      setCreatingBlank(false);
    }
  };

  const handleSaveNote = async (payload: TeamCardNoteInput, noteId?: string) => {
    if (!card) return;
    if (noteId) {
      const res = await updateTeamCardNote(card.slug, noteId, payload, {
        adminToken,
        ownerKey,
        contributorKey: accessKeyParam || contributorKey,
        signerToken,
      });
      setNotes((prev) => prev.map((n) => (n.id === noteId ? res.note : n)));
      showToast('Signature updated & saved.');
    } else {
      const res = await createTeamCardNote(card.slug, payload, {
        adminToken,
        ownerKey,
        contributorKey: accessKeyParam || contributorKey,
        signerToken,
      });
      if (res.signerToken) {
        setSignerToken(res.signerToken);
      }
      setNotes((prev) => [...prev, res.note]);
      setIsCardOpen(true);
      setSpreadIndex(Math.floor(res.note.pageIndex / 2));
      showToast('Note added to the card!');
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!card) return;
    await deleteTeamCardNote(card.slug, noteId, {
      adminToken,
      ownerKey,
      contributorKey: accessKeyParam || contributorKey,
      signerToken,
    });
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
    showToast('Note deleted from card.');
  };

  const handleSaveOwnerSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!card) return;
    setSavingSettings(true);
    try {
      const res = await updateTeamCardSettings(
        card.slug,
        {
          occasion: editOccasion,
          cardTitle: editTitle.trim(),
          recipientName: editRecipient.trim(),
          subtitleMessage: editSubtitle.trim(),
        },
        { adminToken, ownerKey }
      );
      setCard(res.card);
      setShowOwnerDrawer(false);
      showToast('Card occasion & details updated for everyone.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save card settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleClaimOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!card || !claimKeyInput.trim()) return;
    setClaimingOwner(true);
    setClaimError(null);
    try {
      const res = await claimTeamCardOwner(card.slug, claimKeyInput.trim(), adminToken);
      setOwnerKey(claimKeyInput.trim());
      setContributorKey(res.contributorKey);
      setServerIsOwner(true);
      setServerCanSign(true);
      setPreviewRole('owner');
      setClaimKeyInput('');
      await loadBundle();
      showToast('Owner controls unlocked!');
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : 'Invalid owner secret key.');
    } finally {
      setClaimingOwner(false);
    }
  };

  const viewerUrl = useMemo(() => {
    if (!card || typeof window === 'undefined') return '';
    return `${window.location.origin}/team-card/${card.slug}`;
  }, [card]);

  const contributorUrl = useMemo(() => {
    if (!card || !contributorKey || typeof window === 'undefined') return '';
    return `${window.location.origin}/team-card/${card.slug}?access=${encodeURIComponent(contributorKey)}`;
  }, [card, contributorKey]);

  const design = card
    ? TEAM_OCCASION_DESIGNS[card.occasion] || TEAM_OCCASION_DESIGNS.birthday
    : TEAM_OCCASION_DESIGNS[newOccasion];

  // Blank Setup Page (/team-card/new)
  if (isNewMode) {
    return (
      <div className="min-h-screen bg-[#07090F] text-[#F7F4EC]">
        <header className="border-b border-[#C9A24D]/20 bg-[#0B0F1A] px-6 py-4">
          <div className="mx-auto flex max-w-4xl items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate('/team-card/demo-team-birthday')}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4 text-[#D4AF37]" />
              Back to Live 3D Demo
            </button>
            <span className="font-display text-lg font-semibold text-[#FAF6EC]">FestiveLink</span>
          </div>
        </header>

        <main className="mx-auto max-w-3xl px-6 py-12">
          <div className="rounded-3xl border border-[#C9A24D]/30 bg-[#0F1522] p-6 sm:p-10 shadow-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#F5C451]">
              <Sparkles className="h-4 w-4" />
              Team Keepsake Setup
            </div>
            <h1 className="font-display mt-2 text-3xl font-semibold tracking-tight text-white">
              Start a Blank Signable 3D Team Card
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Your copy begins with a crisp 6-page blank sheet and a custom 3D pop-up centerpiece.
              Share the Contributor invite link so colleagues can draw, sign, and arrange notes together.
            </p>

            <form onSubmit={handleCreateBlankCard} className="mt-7 space-y-6">
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  1. Pick an Occasion Design (3D Pop-Up & Cover)
                </label>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {OCCASION_OPTIONS.map((opt) => {
                    const selected = newOccasion === opt.occasion;
                    return (
                      <button
                        key={opt.occasion}
                        type="button"
                        onClick={() => {
                          setNewOccasion(opt.occasion);
                          setNewTitle(
                            opt.occasion === 'birthday'
                              ? 'Happy Birthday!'
                              : opt.occasion === 'christmas'
                              ? 'Merry Christmas!'
                              : opt.occasion === 'wedding'
                              ? 'Congratulations!'
                              : opt.occasion === 'eid'
                              ? 'Eid Mubarak!'
                              : `${opt.label} Wishes!`
                          );
                        }}
                        className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
                          selected
                            ? 'border-[#F5C451] bg-[#C9A24D]/15 text-white'
                            : 'border-slate-700/80 bg-[#090D16] text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <span className="text-2xl">{opt.emoji}</span>
                        <span className="mt-1.5 text-xs font-semibold">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Card Cover Headline
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#090D16] px-4 py-2.5 text-sm text-white focus:border-[#C9A24D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Recipient Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={newRecipient}
                    onChange={(e) => setNewRecipient(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#090D16] px-4 py-2.5 text-sm text-white focus:border-[#C9A24D] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Team / Organization Name (Host)
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={newHost}
                  onChange={(e) => setNewHost(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#090D16] px-4 py-2.5 text-sm text-white focus:border-[#C9A24D] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Opening Prompt on Page 1 (Optional)
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={newSubtitle}
                  onChange={(e) => setNewSubtitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#090D16] px-4 py-2.5 text-sm text-white focus:border-[#C9A24D] focus:outline-none"
                />
              </div>

              {createError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-4 py-2.5 text-xs text-rose-200">
                  {createError}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <p className="text-xs text-slate-400">
                  Starts with 0 notes · 6 signable pages · Instant Contributor &amp; Viewer links
                </p>
                <button
                  type="submit"
                  disabled={creatingBlank}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C9A24D] px-6 py-3 text-sm font-bold text-[#090D16] shadow-lg hover:bg-[#DFB962] disabled:opacity-50"
                >
                  <PlusCircle className="h-4 w-4" />
                  {creatingBlank ? 'Creating Blank Card...' : 'Create Blank Team Card'}
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#07090F] text-[#F7F4EC]">
      {/* Theatre Top Navigation & Access Bar */}
      <header className="z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#C9A24D]/20 bg-[#0B0F1A] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#121926] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#1B2436]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#D4AF37]" />
            Home
          </button>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-base">{design.emoji}</span>
              <h1 className="font-display text-base font-semibold tracking-tight text-[#FAF6EC] sm:text-lg">
                {card ? card.cardTitle : 'Signable 3D E-Card'}
              </h1>
              {card?.isDemo && (
                <span className="rounded-md border border-[#C9A24D]/40 bg-[#C9A24D]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#F5C451]">
                  Interactive Demo
                </span>
              )}
            </div>
            {card && (
              <p className="text-[11px] text-slate-400">
                For <span className="text-slate-200">{card.recipientName}</span> · {notes.length}{' '}
                {notes.length === 1 ? 'signature' : 'signatures'}
              </p>
            )}
          </div>
        </div>

        {/* Right Controls: Preview Switcher, Owner Settings, Share & Start Blank Copy */}
        <div className="flex flex-wrap items-center gap-2">
          {serverIsOwner && (
            <div
              className="flex items-center rounded-xl border border-slate-700 bg-[#090D16] p-0.5"
              title="Preview card experience as Owner, Signer, or Viewer"
            >
              {(['owner', 'signer', 'viewer'] as PreviewRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setPreviewRole(role)}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors ${
                    previewRole === role
                      ? 'bg-[#C9A24D] text-[#090D16]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {role === 'owner' && <Crown className="h-3 w-3" />}
                  {role === 'signer' && <PenTool className="h-3 w-3" />}
                  {role === 'viewer' && <Eye className="h-3 w-3" />}
                  {role}
                </button>
              ))}
            </div>
          )}

          {effectiveIsOwner && (
            <button
              type="button"
              onClick={() => setShowOwnerDrawer(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C9A24D]/40 bg-[#151D2E] px-3 py-1.5 text-xs font-semibold text-[#F5C451] hover:bg-[#1E2940]"
            >
              <Settings className="h-3.5 w-3.5" />
              Manage &amp; Occasion
            </button>
          )}

          {card && (
            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#121926] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-[#1B2436]"
            >
              <Share2 className="h-3.5 w-3.5 text-[#D4AF37]" />
              Share &amp; Access
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('/team-card/new')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C9A24D] px-3.5 py-1.5 text-xs font-bold text-[#090D16] hover:bg-[#DFB962]"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            New Blank Card
          </button>
        </div>
      </header>

      {/* Main Theatre Stage */}
      <main className="relative flex-1">
        {loading && (
          <div className="flex h-[75vh] flex-col items-center justify-center text-slate-300">
            <Sparkles className="mb-3 h-7 w-7 animate-spin text-[#D4AF37]" />
            <p className="text-sm font-medium">Loading team keepsake...</p>
          </div>
        )}

        {!loading && loadError && (
          <div className="mx-auto mt-16 max-w-md rounded-2xl border border-rose-500/30 bg-[#121722] p-6 text-center">
            <p className="font-display text-lg font-semibold text-white">Team Card Not Found</p>
            <p className="mt-2 text-xs text-slate-300">{loadError}</p>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/team-card/demo-team-birthday')}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                Open Demo Card
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/team-card/new')}
                className="rounded-xl bg-[#C9A24D] px-4 py-2 text-xs font-bold text-[#090D16]"
              >
                Create Blank Copy
              </button>
            </div>
          </div>
        )}

        {!loading && card && (
          <TeamCard3DStage
            card={card}
            notes={notes}
            isCardOpen={isCardOpen}
            onToggleOpen={setIsCardOpen}
            spreadIndex={spreadIndex}
            onSpreadChange={setSpreadIndex}
            canSign={effectiveCanSign}
            isOwnerView={effectiveIsOwner}
            selectedNoteId={signModalState.editingNote?.id ?? null}
            onOpenSignModal={(defaultPage = 0) =>
              setSignModalState({ open: true, pageIndex: defaultPage, editingNote: null })
            }
            onSelectNote={(note) => {
              if (!effectiveCanSign && !effectiveIsOwner) {
                showToast(`Note signed by ${note.authorName}`);
                return;
              }
              setSignModalState({
                open: true,
                pageIndex: note.pageIndex,
                editingNote: note,
              });
            }}
          />
        )}
      </main>

      {/* Sign / Edit Note Studio Modal */}
      {signModalState.open && card && (
        <SignCardStudioModal
          card={card}
          existingNotes={notes}
          initialPageIndex={signModalState.pageIndex}
          editingNote={signModalState.editingNote}
          canEditNote={
            !signModalState.editingNote ||
            effectiveIsOwner ||
            signModalState.editingNote.isMine ||
            (card.isDemo && effectiveCanSign)
          }
          canDeleteNote={
            Boolean(signModalState.editingNote) &&
            (effectiveIsOwner ||
              Boolean(signModalState.editingNote?.isMine) ||
              (card.isDemo && effectiveCanSign))
          }
          onClose={() => setSignModalState((s) => ({ ...s, open: false, editingNote: null }))}
          onSave={handleSaveNote}
          onDelete={handleDeleteNote}
        />
      )}

      {/* Owner Manage Occasion & Moderate Notes Modal */}
      {showOwnerDrawer && card && effectiveIsOwner && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#C9A24D]/35 bg-[#0F1522] text-[#F7F4EC] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-[#F5C451]" />
                <h2 className="font-display text-lg font-semibold">
                  Owner Settings &amp; Moderation
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowOwnerDrawer(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 overflow-y-auto p-5">
              {/* Occasion & Card Details */}
              <form onSubmit={handleSaveOwnerSettings} className="space-y-4">
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Occasion Design &amp; 3D Pop-Up Sculpture
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {OCCASION_OPTIONS.map((opt) => (
                      <button
                        key={opt.occasion}
                        type="button"
                        onClick={() => setEditOccasion(opt.occasion)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                          editOccasion === opt.occasion
                            ? 'border-[#F5C451] bg-[#C9A24D]/15 text-white'
                            : 'border-slate-700 bg-[#090D16] text-slate-300'
                        }`}
                      >
                        <span>{opt.emoji}</span>
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      Cover Title
                    </label>
                    <input
                      type="text"
                      required
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-[#090D16] px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      Recipient Name
                    </label>
                    <input
                      type="text"
                      required
                      value={editRecipient}
                      onChange={(e) => setEditRecipient(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-[#090D16] px-3 py-2 text-sm text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Page 1 Welcome Line
                  </label>
                  <input
                    type="text"
                    value={editSubtitle}
                    onChange={(e) => setEditSubtitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#090D16] px-3 py-2 text-sm text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C9A24D] px-4 py-2 text-xs font-bold text-[#090D16] hover:bg-[#DFB962]"
                >
                  <Check className="h-4 w-4" />
                  {savingSettings ? 'Updating...' : 'Apply Occasion & Details'}
                </button>
              </form>

              {/* Team Notes Directory with Owner Delete */}
              <div className="border-t border-slate-800 pt-5">
                <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  <Layers className="h-3.5 w-3.5 text-[#D4AF37]" />
                  All Signed Notes ({notes.length})
                </h3>
                {notes.length === 0 ? (
                  <p className="rounded-xl border border-slate-800 bg-[#090D16] p-4 text-xs text-slate-400">
                    No notes signed yet. Share your Contributor invite link so teammates can sign!
                  </p>
                ) : (
                  <div className="space-y-2">
                    {notes.map((n) => (
                      <div
                        key={n.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#090D16] px-3.5 py-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setIsCardOpen(true);
                            setSpreadIndex(Math.floor(n.pageIndex / 2));
                            setShowOwnerDrawer(false);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-[#F5C451]">
                              {n.authorName}
                            </span>
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                              Page {n.pageIndex + 1} · {n.noteType}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-slate-400">
                            {n.noteType === 'drawing' ? 'Freehand signature / sketch' : n.textContent}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteNote(n.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-950/40 px-2.5 py-1.5 text-[11px] font-semibold text-rose-200 hover:bg-rose-900/50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Share Links, Access Status & Setup Modal */}
      {showShareModal && card && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#C9A24D]/35 bg-[#0F1522] p-6 text-[#F7F4EC] shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold">
                  Share &amp; Team Access
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Use the Contributor link for colleagues to sign, or the Viewer link for the recipient.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {/* Access Badge */}
              <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#090D16] px-3.5 py-2.5 text-xs">
                <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
                <span>
                  Current access:{' '}
                  <strong className="text-[#F5C451]">
                    {serverIsOwner
                      ? 'Owner (Full Management & Contributor)'
                      : serverCanSign
                      ? 'Contributor (View & Sign Notes)'
                      : 'Viewer (Read-Only Recipient)'}
                  </strong>
                </span>
              </div>

              {/* Contributor Invite Link */}
              {contributorUrl && (
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                    <Users className="h-3.5 w-3.5 text-[#D4AF37]" />
                    Contributor Link (Colleagues can view &amp; sign)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={contributorUrl}
                      className="flex-1 rounded-xl border border-slate-700 bg-[#090D16] px-3 py-2 font-mono text-[11px] text-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyText('contributor', contributorUrl)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#C9A24D] px-3.5 py-2 text-xs font-bold text-[#090D16]"
                    >
                      {copiedField === 'contributor' ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedField === 'contributor' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              )}

              {/* Recipient Viewer Link */}
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                  <Eye className="h-3.5 w-3.5 text-[#D4AF37]" />
                  Recipient Viewer Link (Clean keepsake view without signing tools)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={viewerUrl}
                    className="flex-1 rounded-xl border border-slate-700 bg-[#090D16] px-3 py-2 font-mono text-[11px] text-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopyText('viewer', viewerUrl)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#172033] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E2940]"
                  >
                    {copiedField === 'viewer' ? (
                      <Check className="h-3.5 w-3.5 text-[#F5C451]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedField === 'viewer' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              {/* Owner Secret Key Display (when created in this session) */}
              {ownerKey && (
                <div className="rounded-xl border border-[#C9A24D]/40 bg-[#C9A24D]/10 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-[#F5C451]">
                      <KeyRound className="h-3.5 w-3.5" />
                      Your Owner Secret Key (Save privately)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText('owner', ownerKey)}
                      className="text-[11px] font-semibold text-[#F5C451] underline"
                    >
                      {copiedField === 'owner' ? 'Copied!' : 'Copy Key'}
                    </button>
                  </div>
                  <p className="mt-1 font-mono text-xs text-white break-all">{ownerKey}</p>
                </div>
              )}

              {/* Claim Owner Key form if opening on a new device */}
              {!serverIsOwner && !card.isDemo && (
                <form
                  onSubmit={handleClaimOwner}
                  className="border-t border-slate-800 pt-4 space-y-2"
                >
                  <label className="block text-xs font-semibold text-slate-300">
                    Are you the card creator on a new device? Enter Owner Key:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={claimKeyInput}
                      onChange={(e) => setClaimKeyInput(e.target.value)}
                      placeholder="Paste owner secret key..."
                      className="flex-1 rounded-xl border border-slate-700 bg-[#090D16] px-3 py-2 text-xs text-white"
                    />
                    <button
                      type="submit"
                      disabled={claimingOwner}
                      className="rounded-xl border border-[#C9A24D]/50 bg-[#1B2436] px-3.5 py-2 text-xs font-semibold text-[#F5C451]"
                    >
                      {claimingOwner ? 'Verifying...' : 'Unlock'}
                    </button>
                  </div>
                  {claimError && <p className="text-[11px] text-rose-300">{claimError}</p>}
                </form>
              )}

              {/* Start your own blank sheet */}
              <div className="border-t border-slate-800 pt-4 flex items-center justify-between gap-3">
                <p className="text-xs text-slate-400">
                  Want a fresh blank team card for your own group?
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShowShareModal(false);
                    onNavigate('/team-card/new');
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#C9A24D] px-3.5 py-2 text-xs font-bold text-[#090D16]"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  Start Blank Copy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Non-intrusive Toast Feedback */}
      {toastMsg && (
        <div
          role="status"
          className="fixed top-16 right-4 z-50 rounded-xl border border-[#C9A24D]/50 bg-[#0F1522] px-4 py-2.5 text-xs font-medium text-[#FAF6EC] shadow-2xl"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
};
