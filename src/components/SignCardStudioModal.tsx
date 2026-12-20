import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Eraser,
  Move,
  PenTool,
  Redo2,
  RotateCw,
  Save,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  X,
  ZoomIn,
} from 'lucide-react';
import type {
  DrawingStroke,
  SignableFontFamily,
  TeamCardNote,
  TeamCardPublic,
} from '../types';
import type { TeamCardNoteInput } from '../services/apiClient';
import {
  drawSingleNoteOnContext,
  INK_SWATCHES,
  renderInteriorPageCanvas,
  SIGNABLE_FONTS,
} from '../utils/teamCardCanvas';

interface SignCardStudioModalProps {
  card: TeamCardPublic;
  existingNotes: TeamCardNote[];
  initialPageIndex: number;
  editingNote: TeamCardNote | null;
  canEditNote: boolean;
  canDeleteNote: boolean;
  onClose: () => void;
  onSave: (payload: TeamCardNoteInput, noteId?: string) => Promise<void>;
  onDelete: (noteId: string) => Promise<void>;
}

interface DraftSnapshot {
  pageIndex: number;
  noteType: 'text' | 'drawing';
  authorName: string;
  textContent: string;
  drawingStrokes: DrawingStroke[];
  fontFamily: SignableFontFamily;
  inkColor: string;
  isMetallic: boolean;
  x: number;
  y: number;
  scale: number;
  rotation: number;
}

function makeInitialSnapshot(
  editingNote: TeamCardNote | null,
  initialPageIndex: number
): DraftSnapshot {
  if (editingNote) {
    return {
      pageIndex: editingNote.pageIndex,
      noteType: editingNote.noteType,
      authorName: editingNote.authorName,
      textContent: editingNote.textContent,
      drawingStrokes: editingNote.drawingStrokes.map((s) => ({
        width: s.width,
        points: s.points.map(([x, y]) => [x, y] as [number, number]),
      })),
      fontFamily: editingNote.fontFamily,
      inkColor: editingNote.inkColor,
      isMetallic: editingNote.isMetallic,
      x: editingNote.x,
      y: editingNote.y,
      scale: editingNote.scale,
      rotation: editingNote.rotation,
    };
  }
  return {
    pageIndex: Math.max(0, initialPageIndex),
    noteType: 'text',
    authorName: '',
    textContent: 'Wishing you joy, celebration, and an unforgettable year ahead!',
    drawingStrokes: [],
    fontFamily: 'Caveat',
    inkColor: INK_SWATCHES[0].color,
    isMetallic: false,
    x: 0.5,
    y: 0.48,
    scale: 1,
    rotation: -2,
  };
}

export const SignCardStudioModal: React.FC<SignCardStudioModalProps> = ({
  card,
  existingNotes,
  initialPageIndex,
  editingNote,
  canEditNote,
  canDeleteNote,
  onClose,
  onSave,
  onDelete,
}) => {
  const [draft, setDraft] = useState<DraftSnapshot>(() =>
    makeInitialSnapshot(editingNote, initialPageIndex)
  );
  const [undoStack, setUndoStack] = useState<DraftSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<DraftSnapshot[]>([]);
  const [brushWidth, setBrushWidth] = useState(5);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const commitDraftChange = useCallback(
    (updater: (prev: DraftSnapshot) => DraftSnapshot, recordHistory = true) => {
      setDraft((prev) => {
        const next = updater(prev);
        if (recordHistory) {
          setUndoStack((u) => [...u.slice(-24), prev]);
          setRedoStack([]);
        }
        return next;
      });
    },
    []
  );

  const handleUndo = () => {
    setUndoStack((u) => {
      if (u.length === 0) return u;
      const previous = u[u.length - 1];
      setRedoStack((r) => [...r, draft]);
      setDraft(previous);
      return u.slice(0, -1);
    });
  };

  const handleRedo = () => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setUndoStack((u) => [...u, draft]);
      setDraft(next);
      return r.slice(0, -1);
    });
  };

  // Freehand Drawing Pad State & Handlers
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<DrawingStroke | null>(null);

  const repaintDrawingPad = useCallback(
    (extraStroke?: DrawingStroke | null) => {
      const canvas = drawCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle ruled paper lines on pad
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.lineWidth = 1;
      for (let y = 36; y < h; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const allStrokes = extraStroke
        ? [...draft.drawingStrokes, extraStroke]
        : draft.drawingStrokes;

      ctx.strokeStyle = draft.inkColor;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (draft.isMetallic) {
        ctx.shadowColor = 'rgba(212, 175, 55, 0.4)';
        ctx.shadowBlur = 4;
      } else {
        ctx.shadowBlur = 0;
      }

      for (const stroke of allStrokes) {
        if (stroke.points.length === 0) continue;
        ctx.lineWidth = stroke.width;
        ctx.beginPath();
        const [x0, y0] = stroke.points[0];
        ctx.moveTo(x0 * w, y0 * h);
        for (let i = 1; i < stroke.points.length; i++) {
          const [px, py] = stroke.points[i];
          ctx.lineTo(px * w, py * h);
        }
        if (stroke.points.length === 1) {
          ctx.lineTo(x0 * w + 0.5, y0 * h + 0.5);
        }
        ctx.stroke();
      }
    },
    [draft.drawingStrokes, draft.inkColor, draft.isMetallic]
  );

  useEffect(() => {
    if (draft.noteType === 'drawing') {
      repaintDrawingPad(activeStrokeRef.current);
    }
  }, [draft.noteType, repaintDrawingPad]);

  const toPadNorm = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    return [Number(x.toFixed(4)), Number(y.toFixed(4))];
  };

  const handlePadPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canEditNote) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toPadNorm(e);
    activeStrokeRef.current = { width: brushWidth, points: [pt] };
    repaintDrawingPad(activeStrokeRef.current);
  };

  const handlePadPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    const pt = toPadNorm(e);
    const pts = activeStrokeRef.current.points;
    const last = pts[pts.length - 1];
    if (!last || Math.hypot(pt[0] - last[0], pt[1] - last[1]) > 0.004) {
      pts.push(pt);
      repaintDrawingPad(activeStrokeRef.current);
    }
  };

  const finishPadStroke = () => {
    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    if (!finished) return;
    commitDraftChange((prev) => ({
      ...prev,
      drawingStrokes: [...prev.drawingStrokes.slice(-59), finished],
    }));
  };

  // Interactive Placement Preview Canvas (Move by dragging)
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingPlacementRef = useRef<{
    startNormX: number;
    startNormY: number;
    origX: number;
    origY: number;
    snapshotBefore: DraftSnapshot;
  } | null>(null);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const otherNotes = existingNotes.filter((n) => n.id !== editingNote?.id);
    renderInteriorPageCanvas(canvas, card, draft.pageIndex, otherNotes);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawSingleNoteOnContext(
      ctx,
      {
        noteType: draft.noteType,
        textContent:
          draft.noteType === 'text'
            ? draft.textContent.trim() || 'Your message will appear here...'
            : '',
        drawingStrokes: draft.drawingStrokes,
        fontFamily: draft.fontFamily,
        inkColor: draft.inkColor,
        isMetallic: draft.isMetallic,
        x: draft.x,
        y: draft.y,
        scale: draft.scale,
        rotation: draft.rotation,
        authorName: draft.authorName.trim() || 'Your Name',
      },
      canvas.width,
      canvas.height,
      { isSelected: true }
    );
  }, [card, draft, existingNotes, editingNote?.id]);

  const handlePlacementPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canEditNote) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    draggingPlacementRef.current = {
      startNormX: nx,
      startNormY: ny,
      origX: draft.x,
      origY: draft.y,
      snapshotBefore: draft,
    };
  };

  const handlePlacementPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = draggingPlacementRef.current;
    if (!drag) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const nextX = Math.min(0.84, Math.max(0.16, drag.origX + (nx - drag.startNormX)));
    const nextY = Math.min(0.84, Math.max(0.16, drag.origY + (ny - drag.startNormY)));
    setDraft((prev) => ({
      ...prev,
      x: Number(nextX.toFixed(3)),
      y: Number(nextY.toFixed(3)),
    }));
  };

  const handlePlacementPointerUp = () => {
    const drag = draggingPlacementRef.current;
    draggingPlacementRef.current = null;
    if (!drag) return;
    if (drag.snapshotBefore.x !== draft.x || drag.snapshotBefore.y !== draft.y) {
      setUndoStack((u) => [...u.slice(-24), drag.snapshotBefore]);
      setRedoStack([]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!draft.authorName.trim()) {
      setErrorMsg('Please enter your name so the recipient knows who signed.');
      return;
    }
    if (draft.noteType === 'text' && !draft.textContent.trim()) {
      setErrorMsg('Please write a greeting note before saving.');
      return;
    }
    if (draft.noteType === 'drawing' && draft.drawingStrokes.length === 0) {
      setErrorMsg('Please draw a signature or doodle on the sketch pad first.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          pageIndex: draft.pageIndex,
          noteType: draft.noteType,
          authorName: draft.authorName.trim(),
          textContent: draft.noteType === 'text' ? draft.textContent.trim() : '',
          drawingStrokes: draft.noteType === 'drawing' ? draft.drawingStrokes : [],
          fontFamily: draft.fontFamily,
          inkColor: draft.inkColor,
          isMetallic: draft.isMetallic,
          x: draft.x,
          y: draft.y,
          scale: draft.scale,
          rotation: draft.rotation,
        },
        editingNote?.id
      );
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save signature');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!editingNote) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      await onDelete(editingNote.id);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete note');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign the team card"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#C9A24D]/35 bg-[#0F1522] text-[#F7F4EC] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-tight text-[#FAF6EC]">
              {editingNote
                ? canEditNote
                  ? `Edit Signature — ${editingNote.authorName}`
                  : `Team Note by ${editingNote.authorName}`
                : 'Sign the Card'}
            </h2>
            <p className="text-xs text-slate-400">
              Type a note or draw freehand, customize font & metallic ink, and drag on the page to place.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {canEditNote && (
              <>
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={undoStack.length === 0}
                  title="Undo"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#172033] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#1F2A42] disabled:opacity-35"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Undo
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={redoStack.length === 0}
                  title="Redo"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#172033] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#1F2A42] disabled:opacity-35"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                  Redo
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close signing studio"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="grid flex-1 gap-6 overflow-y-auto p-5 lg:grid-cols-12">
          {/* Left Column: Controls */}
          <div className="space-y-4 lg:col-span-7">
            {/* Author Name & Page */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  disabled={!canEditNote}
                  value={draft.authorName}
                  onChange={(e) =>
                    commitDraftChange((p) => ({ ...p, authorName: e.target.value }), false)
                  }
                  placeholder="e.g. Maya Patel"
                  className="w-full rounded-xl border border-slate-700 bg-[#0A0F1A] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#C9A24D] focus:outline-none disabled:opacity-60"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Card Page
                </label>
                <select
                  disabled={!canEditNote}
                  value={draft.pageIndex}
                  onChange={(e) =>
                    commitDraftChange((p) => ({ ...p, pageIndex: Number(e.target.value) }))
                  }
                  className="w-full rounded-xl border border-slate-700 bg-[#0A0F1A] px-3.5 py-2 text-sm text-white focus:border-[#C9A24D] focus:outline-none disabled:opacity-60"
                >
                  {Array.from({ length: card.pageCount }, (_, idx) => (
                    <option key={idx} value={idx}>
                      Page {idx + 1} ({idx % 2 === 0 ? 'Left Wing' : 'Right Wing'})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Type vs Draw Mode Tabs */}
            {canEditNote && (
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-[#0A0F1A] p-1">
                <button
                  type="button"
                  onClick={() => commitDraftChange((p) => ({ ...p, noteType: 'text' }))}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    draft.noteType === 'text'
                      ? 'bg-[#C9A24D] text-[#090D16]'
                      : 'text-slate-300 hover:bg-[#151D2E]'
                  }`}
                >
                  <Type className="h-4 w-4" />
                  Type a Note
                </button>
                <button
                  type="button"
                  onClick={() => commitDraftChange((p) => ({ ...p, noteType: 'drawing' }))}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    draft.noteType === 'drawing'
                      ? 'bg-[#C9A24D] text-[#090D16]'
                      : 'text-slate-300 hover:bg-[#151D2E]'
                  }`}
                >
                  <PenTool className="h-4 w-4" />
                  Draw Signature
                </button>
              </div>
            )}

            {/* Text Content or Drawing Pad */}
            {draft.noteType === 'text' ? (
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Personal Message
                </label>
                <textarea
                  rows={3}
                  maxLength={320}
                  disabled={!canEditNote}
                  value={draft.textContent}
                  onChange={(e) =>
                    commitDraftChange((p) => ({ ...p, textContent: e.target.value }), false)
                  }
                  placeholder="Write your heartfelt note for the recipient..."
                  className="w-full rounded-xl border border-slate-700 bg-[#0A0F1A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#C9A24D] focus:outline-none disabled:opacity-60"
                />
              </div>
            ) : (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Freehand Signature & Doodle Pad
                  </span>
                  {canEditNote && (
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
                        Tip
                        <input
                          type="range"
                          min={2}
                          max={12}
                          value={brushWidth}
                          onChange={(e) => setBrushWidth(Number(e.target.value))}
                          className="w-16 accent-[#C9A24D]"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => commitDraftChange((p) => ({ ...p, drawingStrokes: [] }))}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
                      >
                        <Eraser className="h-3 w-3" />
                        Clear
                      </button>
                    </div>
                  )}
                </div>
                <canvas
                  ref={drawCanvasRef}
                  width={560}
                  height={260}
                  onPointerDown={handlePadPointerDown}
                  onPointerMove={handlePadPointerMove}
                  onPointerUp={finishPadStroke}
                  onPointerCancel={finishPadStroke}
                  className="w-full touch-none rounded-xl border border-[#C9A24D]/40 bg-[#FFFDF7] shadow-inner cursor-crosshair"
                />
              </div>
            )}

            {/* Handwriting Fonts */}
            {draft.noteType === 'text' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Handwriting Font
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {SIGNABLE_FONTS.map((f) => {
                    const active = draft.fontFamily === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        disabled={!canEditNote}
                        onClick={() => commitDraftChange((p) => ({ ...p, fontFamily: f.id }))}
                        className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                          active
                            ? 'border-[#C9A24D] bg-[#C9A24D]/15 text-white'
                            : 'border-slate-700 bg-[#0A0F1A] text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <div className="text-lg leading-tight" style={{ fontFamily: `"${f.id}", cursive` }}>
                          {f.sample}
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-400">{f.label}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Ink Palette (Matte + Metallic Foils) */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Ink Colour & Metallic Foils
              </label>
              <div className="flex flex-wrap gap-2">
                {INK_SWATCHES.map((swatch) => {
                  const selected =
                    draft.inkColor.toLowerCase() === swatch.color.toLowerCase() &&
                    draft.isMetallic === swatch.metallic;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      disabled={!canEditNote}
                      onClick={() =>
                        commitDraftChange((p) => ({
                          ...p,
                          inkColor: swatch.color,
                          isMetallic: swatch.metallic,
                        }))
                      }
                      title={swatch.label}
                      className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs transition-all ${
                        selected
                          ? 'border-[#F5C451] bg-[#1E293B] text-white shadow'
                          : 'border-slate-700 bg-[#0A0F1A] text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-white/25"
                        style={{
                          background: swatch.metallic
                            ? `linear-gradient(135deg, ${swatch.color}, ${swatch.highlightColor}, ${swatch.color})`
                            : swatch.color,
                        }}
                      />
                      <span>{swatch.label.replace('Metallic ', '')}</span>
                      {swatch.metallic && <Sparkles className="h-3 w-3 text-[#F5C451]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Resize & Rotate Sliders */}
            <div className="grid gap-3 rounded-xl border border-slate-800 bg-[#0A0F1A] p-3.5 sm:grid-cols-2">
              <label className="block">
                <div className="mb-1 flex items-center justify-between text-xs text-slate-300">
                  <span className="flex items-center gap-1 font-medium">
                    <ZoomIn className="h-3.5 w-3.5 text-[#D4AF37]" />
                    Resize Note
                  </span>
                  <span className="font-mono text-[11px] text-[#F5C451]">
                    {draft.scale.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.8}
                  step={0.05}
                  disabled={!canEditNote}
                  value={draft.scale}
                  onChange={(e) =>
                    commitDraftChange((p) => ({ ...p, scale: Number(e.target.value) }), false)
                  }
                  className="w-full accent-[#C9A24D]"
                />
              </label>

              <label className="block">
                <div className="mb-1 flex items-center justify-between text-xs text-slate-300">
                  <span className="flex items-center gap-1 font-medium">
                    <RotateCw className="h-3.5 w-3.5 text-[#D4AF37]" />
                    Tilt / Rotate
                  </span>
                  <span className="font-mono text-[11px] text-[#F5C451]">{draft.rotation}°</span>
                </div>
                <input
                  type="range"
                  min={-35}
                  max={35}
                  step={1}
                  disabled={!canEditNote}
                  value={draft.rotation}
                  onChange={(e) =>
                    commitDraftChange((p) => ({ ...p, rotation: Number(e.target.value) }), false)
                  }
                  className="w-full accent-[#C9A24D]"
                />
              </label>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-2 text-xs text-rose-200">
                {errorMsg}
              </div>
            )}

            {/* Submit & Delete Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {editingNote && canDeleteNote ? (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteClick}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-2.5 text-xs font-semibold text-rose-200 hover:bg-rose-900/60 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  {deleting ? 'Deleting...' : 'Delete Note'}
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                {canEditNote && (
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#C9A24D] px-5 py-2.5 text-xs font-bold text-[#090D16] hover:bg-[#DFB962] disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? 'Saving...' : editingNote ? 'Save Changes' : 'Add to Card'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Drag-to-Place Page Preview */}
          <div className="flex flex-col lg:col-span-5">
            <div className="mb-1.5 flex items-center justify-between text-xs text-slate-300">
              <span className="flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                <Move className="h-3.5 w-3.5 text-[#D4AF37]" />
                Drag on Page to Position
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                Page {draft.pageIndex + 1} / {card.pageCount}
              </span>
            </div>
            <div className="relative flex flex-1 items-center justify-center rounded-xl border border-[#C9A24D]/30 bg-[#0A0F1A] p-3">
              <canvas
                ref={previewCanvasRef}
                onPointerDown={handlePlacementPointerDown}
                onPointerMove={handlePlacementPointerMove}
                onPointerUp={handlePlacementPointerUp}
                onPointerCancel={handlePlacementPointerUp}
                className={`max-h-[430px] w-auto touch-none rounded-lg shadow-xl ${
                  canEditNote ? 'cursor-move' : 'cursor-default'
                }`}
              />
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
