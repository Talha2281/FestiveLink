import type {
  OccasionCategorySlug,
  SignableFontFamily,
  TeamCardNote,
  TeamCardPublic,
} from '../types';

export interface InkSwatch {
  id: string;
  label: string;
  color: string;
  metallic: boolean;
  highlightColor?: string;
}

export const INK_SWATCHES: InkSwatch[] = [
  { id: 'midnight', label: 'Midnight Ink', color: '#1E293B', metallic: false },
  { id: 'royal-navy', label: 'Royal Navy', color: '#1E3A8A', metallic: false },
  { id: 'crimson', label: 'Crimson Berry', color: '#9F1239', metallic: false },
  { id: 'emerald', label: 'Forest Emerald', color: '#14532D', metallic: false },
  { id: 'plum', label: 'Velvet Plum', color: '#6B21A8', metallic: false },
  {
    id: 'gold-foil',
    label: 'Metallic Gold',
    color: '#D4AF37',
    metallic: true,
    highlightColor: '#FFF3B0',
  },
  {
    id: 'silver-foil',
    label: 'Metallic Silver',
    color: '#94A3B8',
    metallic: true,
    highlightColor: '#F8FAFC',
  },
  {
    id: 'rose-gold',
    label: 'Metallic Rose Gold',
    color: '#C87D6A',
    metallic: true,
    highlightColor: '#FDE2D8',
  },
  {
    id: 'copper',
    label: 'Metallic Copper',
    color: '#B45309',
    metallic: true,
    highlightColor: '#FCD34D',
  },
];

export const SIGNABLE_FONTS: Array<{
  id: SignableFontFamily;
  label: string;
  sample: string;
}> = [
  { id: 'Caveat', label: 'Caveat Marker', sample: 'Warm Wishes' },
  { id: 'Dancing Script', label: 'Dancing Script', sample: 'Celebration' },
  { id: 'Great Vibes', label: 'Great Vibes', sample: 'Calligraphy' },
  { id: 'Satisfy', label: 'Satisfy Cursive', sample: 'Handwritten' },
  { id: 'Patrick Hand', label: 'Patrick Hand', sample: 'Neat Print' },
  { id: 'Indie Flower', label: 'Indie Flower', sample: 'Playful Pen' },
];

export interface TeamOccasionDesign {
  occasion: OccasionCategorySlug;
  label: string;
  emoji: string;
  coverBg: string;
  coverAccent: string;
  coverFoil: string;
  coverSubtle: string;
  paperBg: string;
  paperTint: string;
  stageRimColor: string;
  sculpturePrimary: string;
  sculptureSecondary: string;
  coverBadge: string;
}

export const TEAM_OCCASION_DESIGNS: Record<OccasionCategorySlug, TeamOccasionDesign> = {
  birthday: {
    occasion: 'birthday',
    label: 'Birthday',
    emoji: '🎂',
    coverBg: '#19223E',
    coverAccent: '#E11D48',
    coverFoil: '#F5C451',
    coverSubtle: '#CBD5E1',
    paperBg: '#FFFDF7',
    paperTint: '#F4ECE1',
    stageRimColor: '#F5C451',
    sculpturePrimary: '#F9A8D4',
    sculptureSecondary: '#F5C451',
    coverBadge: 'BIRTHDAY CELEBRATION',
  },
  christmas: {
    occasion: 'christmas',
    label: 'Christmas',
    emoji: '🎄',
    coverBg: '#0E291F',
    coverAccent: '#A61C28',
    coverFoil: '#E2BE63',
    coverSubtle: '#D6D3C7',
    paperBg: '#FCFBF6',
    paperTint: '#EFE9DB',
    stageRimColor: '#E2BE63',
    sculpturePrimary: '#166534',
    sculptureSecondary: '#C81E2B',
    coverBadge: 'SEASON’S GREETINGS',
  },
  wedding: {
    occasion: 'wedding',
    label: 'Wedding',
    emoji: '💍',
    coverBg: '#27201C',
    coverAccent: '#B78E54',
    coverFoil: '#E8CC88',
    coverSubtle: '#E6DDD0',
    paperBg: '#FFFDF9',
    paperTint: '#F3ECE2',
    stageRimColor: '#E8CC88',
    sculpturePrimary: '#F3E8D2',
    sculptureSecondary: '#D4AF37',
    coverBadge: 'WEDDING BLESSINGS',
  },
  anniversary: {
    occasion: 'anniversary',
    label: 'Anniversary',
    emoji: '❤️',
    coverBg: '#2B0F1A',
    coverAccent: '#BE185D',
    coverFoil: '#F3C97A',
    coverSubtle: '#F3D8E3',
    paperBg: '#FFF9FB',
    paperTint: '#F7E7EE',
    stageRimColor: '#F3C97A',
    sculpturePrimary: '#BE123C',
    sculptureSecondary: '#F3C97A',
    coverBadge: 'MILESTONE ANNIVERSARY',
  },
  valentine: {
    occasion: 'valentine',
    label: "Valentine's",
    emoji: '💝',
    coverBg: '#3A0A1B',
    coverAccent: '#E11D48',
    coverFoil: '#F7B7C9',
    coverSubtle: '#F9D6E0',
    paperBg: '#FFF8FA',
    paperTint: '#FCE7EF',
    stageRimColor: '#F472B6',
    sculpturePrimary: '#E11D48',
    sculptureSecondary: '#FBCFE8',
    coverBadge: 'WITH LOVE & WARMTH',
  },
  eid: {
    occasion: 'eid',
    label: 'Eid Mubarak',
    emoji: '🌙',
    coverBg: '#092B24',
    coverAccent: '#10B981',
    coverFoil: '#E9C46A',
    coverSubtle: '#CBE4DC',
    paperBg: '#FCFCF7',
    paperTint: '#E9F2ED',
    stageRimColor: '#E9C46A',
    sculpturePrimary: '#E9C46A',
    sculptureSecondary: '#0F766E',
    coverBadge: 'EID MUBARAK',
  },
  new_year: {
    occasion: 'new_year',
    label: 'New Year',
    emoji: '🎆',
    coverBg: '#121524',
    coverAccent: '#6366F1',
    coverFoil: '#F5C451',
    coverSubtle: '#D6DAE8',
    paperBg: '#FDFDFB',
    paperTint: '#EDEFF7',
    stageRimColor: '#F5C451',
    sculpturePrimary: '#D4AF37',
    sculptureSecondary: '#4F46E5',
    coverBadge: 'HAPPY NEW YEAR',
  },
  thank_you: {
    occasion: 'thank_you',
    label: 'Thank You',
    emoji: '💐',
    coverBg: '#162724',
    coverAccent: '#0D9488',
    coverFoil: '#E6BD74',
    coverSubtle: '#D2E2DE',
    paperBg: '#FCFDFB',
    paperTint: '#EBF3F0',
    stageRimColor: '#E6BD74',
    sculpturePrimary: '#0F766E',
    sculptureSecondary: '#F59E0B',
    coverBadge: 'WITH GRATITUDE',
  },
};

export const PAGE_WIDTH_PX = 1024;
export const PAGE_HEIGHT_PX = 1360;

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const next = `${current} ${words[i]}`;
      if (ctx.measureText(next).width <= maxWidth) {
        current = next;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function getInkFillStyle(
  ctx: CanvasRenderingContext2D,
  inkColor: string,
  isMetallic: boolean,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): string | CanvasGradient {
  if (!isMetallic) return inkColor;
  const swatch = INK_SWATCHES.find((s) => s.color.toLowerCase() === inkColor.toLowerCase());
  const highlight = swatch?.highlightColor || '#FFF6D1';
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0, inkColor);
  grad.addColorStop(0.35, highlight);
  grad.addColorStop(0.65, inkColor);
  grad.addColorStop(1, highlight);
  return grad;
}

export function drawSingleNoteOnContext(
  ctx: CanvasRenderingContext2D,
  note: Pick<
    TeamCardNote,
    | 'noteType'
    | 'textContent'
    | 'drawingStrokes'
    | 'fontFamily'
    | 'inkColor'
    | 'isMetallic'
    | 'x'
    | 'y'
    | 'scale'
    | 'rotation'
    | 'authorName'
  >,
  width: number,
  height: number,
  options?: { isHovered?: boolean; isSelected?: boolean }
): void {
  const cx = note.x * width;
  const cy = note.y * height;
  const rad = (note.rotation * Math.PI) / 180;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rad);
  ctx.scale(note.scale, note.scale);

  const boxW = width * 0.44;
  const boxH = height * 0.24;

  if (options?.isHovered || options?.isSelected) {
    ctx.save();
    ctx.strokeStyle = options.isSelected ? '#D4AF37' : 'rgba(212, 175, 55, 0.72)';
    ctx.lineWidth = Math.max(2, width * 0.003);
    ctx.setLineDash([8, 6]);
    ctx.fillStyle = options.isSelected
      ? 'rgba(212, 175, 55, 0.11)'
      : 'rgba(212, 175, 55, 0.06)';
    ctx.beginPath();
    ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 16);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (note.isMetallic) {
    ctx.shadowColor = 'rgba(212, 175, 55, 0.35)';
    ctx.shadowBlur = Math.max(4, width * 0.008);
    ctx.shadowOffsetY = 2;
  }

  if (note.noteType === 'drawing') {
    const drawW = width * 0.36;
    const drawH = height * 0.21;
    const fill = getInkFillStyle(
      ctx,
      note.inkColor,
      note.isMetallic,
      -drawW / 2,
      -drawH / 2,
      drawW / 2,
      drawH / 2
    );
    ctx.strokeStyle = fill;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const stroke of note.drawingStrokes) {
      if (stroke.points.length === 0) continue;
      ctx.lineWidth = (stroke.width / 4) * Math.max(3, width * 0.0052);
      ctx.beginPath();
      const [x0, y0] = stroke.points[0];
      ctx.moveTo((x0 - 0.5) * drawW, (y0 - 0.5) * drawH);
      for (let i = 1; i < stroke.points.length; i++) {
        const [px, py] = stroke.points[i];
        ctx.lineTo((px - 0.5) * drawW, (py - 0.5) * drawH);
      }
      if (stroke.points.length === 1) {
        ctx.lineTo((x0 - 0.5) * drawW + 0.5, (y0 - 0.5) * drawH + 0.5);
      }
      ctx.stroke();
    }

    // Subtle author sign-off beneath drawing
    const sigSize = Math.round(width * 0.024);
    ctx.shadowBlur = 0;
    ctx.font = `600 ${sigSize}px "Caveat", cursive`;
    ctx.fillStyle = note.inkColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`— ${note.authorName}`, 0, drawH * 0.44);
  } else {
    const baseFontPx = Math.round(width * 0.038);
    const lineHeight = baseFontPx * 1.24;
    ctx.font = `600 ${baseFontPx}px "${note.fontFamily}", "Caveat", cursive`;
    const maxTextW = width * 0.4;
    const lines = wrapTextLines(ctx, note.textContent, maxTextW).slice(0, 6);
    const totalH = lines.length * lineHeight;

    ctx.fillStyle = getInkFillStyle(
      ctx,
      note.inkColor,
      note.isMetallic,
      -maxTextW / 2,
      -totalH / 2,
      maxTextW / 2,
      totalH / 2
    );
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const startY = -totalH / 2 + lineHeight * 0.4;
    lines.forEach((line, idx) => {
      ctx.fillText(line, 0, startY + idx * lineHeight);
    });

    const sigSize = Math.round(width * 0.025);
    ctx.shadowBlur = 0;
    ctx.font = `700 ${sigSize}px "${note.fontFamily}", "Caveat", cursive`;
    ctx.fillStyle = note.inkColor;
    ctx.globalAlpha = 0.85;
    ctx.fillText(`— ${note.authorName}`, 0, startY + lines.length * lineHeight + sigSize * 0.45);
  }

  ctx.restore();
}

export function renderCoverCanvas(
  canvas: HTMLCanvasElement,
  card: TeamCardPublic
): void {
  canvas.width = PAGE_WIDTH_PX;
  canvas.height = PAGE_HEIGHT_PX;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const design = TEAM_OCCASION_DESIGNS[card.occasion] || TEAM_OCCASION_DESIGNS.birthday;

  // Deep matte cover background with subtle vignette
  const bgGrad = ctx.createLinearGradient(0, 0, PAGE_WIDTH_PX, PAGE_HEIGHT_PX);
  bgGrad.addColorStop(0, design.coverBg);
  bgGrad.addColorStop(0.6, design.coverBg);
  bgGrad.addColorStop(1, '#090B10');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, PAGE_WIDTH_PX, PAGE_HEIGHT_PX);

  // Subtle foil diagonal sheen
  const foilGlow = ctx.createRadialGradient(
    PAGE_WIDTH_PX * 0.5,
    PAGE_HEIGHT_PX * 0.36,
    40,
    PAGE_WIDTH_PX * 0.5,
    PAGE_HEIGHT_PX * 0.36,
    560
  );
  foilGlow.addColorStop(0, `${design.coverAccent}33`);
  foilGlow.addColorStop(1, 'transparent');
  ctx.fillStyle = foilGlow;
  ctx.fillRect(0, 0, PAGE_WIDTH_PX, PAGE_HEIGHT_PX);

  // Double gold foil border
  ctx.strokeStyle = design.coverFoil;
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, PAGE_WIDTH_PX - 96, PAGE_HEIGHT_PX - 96);
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = 0.55;
  ctx.strokeRect(66, 66, PAGE_WIDTH_PX - 132, PAGE_HEIGHT_PX - 132);
  ctx.globalAlpha = 1;

  // Corner ornaments
  const corners = [
    [66, 66, 1, 1],
    [PAGE_WIDTH_PX - 66, 66, -1, 1],
    [66, PAGE_HEIGHT_PX - 66, 1, -1],
    [PAGE_WIDTH_PX - 66, PAGE_HEIGHT_PX - 66, -1, -1],
  ];
  ctx.strokeStyle = design.coverFoil;
  ctx.lineWidth = 3;
  for (const [cx, cy, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + sy * 44);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + sx * 44, cy);
    ctx.stroke();
  }

  // Occasion kicker
  ctx.fillStyle = design.coverFoil;
  ctx.textAlign = 'center';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(design.coverBadge, PAGE_WIDTH_PX / 2, 230);

  // Emblem medallion
  ctx.beginPath();
  ctx.arc(PAGE_WIDTH_PX / 2, 390, 96, 0, Math.PI * 2);
  ctx.fillStyle = `${design.coverAccent}44`;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = design.coverFoil;
  ctx.stroke();

  ctx.font = '86px serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(design.emoji, PAGE_WIDTH_PX / 2, 396);

  // Card Title
  ctx.fillStyle = '#FAF6EC';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '700 68px "Fraunces", Georgia, serif';
  const titleLines = wrapTextLines(ctx, card.cardTitle, PAGE_WIDTH_PX - 210).slice(0, 3);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, PAGE_WIDTH_PX / 2, 620 + idx * 82);
  });

  // Divider rule
  ctx.strokeStyle = design.coverFoil;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAGE_WIDTH_PX / 2 - 90, 860);
  ctx.lineTo(PAGE_WIDTH_PX / 2 + 90, 860);
  ctx.stroke();

  // Recipient & Host
  ctx.fillStyle = design.coverSubtle;
  ctx.font = '500 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`For ${card.recipientName}`, PAGE_WIDTH_PX / 2, 950);

  ctx.fillStyle = design.coverFoil;
  ctx.font = 'italic 30px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`Signed by ${card.hostName}`, PAGE_WIDTH_PX / 2, 1020);

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('TEAM KEEPSAKE CARD', PAGE_WIDTH_PX / 2, PAGE_HEIGHT_PX - 125);
}

export function renderInteriorPageCanvas(
  canvas: HTMLCanvasElement,
  card: TeamCardPublic,
  pageIndex: number,
  notes: TeamCardNote[],
  options?: { hoveredNoteId?: string | null; selectedNoteId?: string | null }
): void {
  canvas.width = PAGE_WIDTH_PX;
  canvas.height = PAGE_HEIGHT_PX;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const design = TEAM_OCCASION_DESIGNS[card.occasion] || TEAM_OCCASION_DESIGNS.birthday;

  // Warm fine cardstock gradient
  const grad = ctx.createLinearGradient(0, 0, PAGE_WIDTH_PX, PAGE_HEIGHT_PX);
  grad.addColorStop(0, design.paperBg);
  grad.addColorStop(1, design.paperTint);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PAGE_WIDTH_PX, PAGE_HEIGHT_PX);

  // Subtle spine shadow depending on Left (even) or Right (odd) page
  const isLeftPage = pageIndex % 2 === 0;
  const spineGrad = isLeftPage
    ? ctx.createLinearGradient(PAGE_WIDTH_PX - 80, 0, PAGE_WIDTH_PX, 0)
    : ctx.createLinearGradient(0, 0, 80, 0);
  if (isLeftPage) {
    spineGrad.addColorStop(0, 'rgba(0,0,0,0)');
    spineGrad.addColorStop(1, 'rgba(15,23,42,0.12)');
    ctx.fillStyle = spineGrad;
    ctx.fillRect(PAGE_WIDTH_PX - 80, 0, 80, PAGE_HEIGHT_PX);
  } else {
    spineGrad.addColorStop(0, 'rgba(15,23,42,0.12)');
    spineGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spineGrad;
    ctx.fillRect(0, 0, 80, PAGE_HEIGHT_PX);
  }

  // Fine editorial inner frame
  ctx.strokeStyle = `${design.coverAccent}30`;
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, PAGE_WIDTH_PX - 72, PAGE_HEIGHT_PX - 72);

  // Page 0 displays subtle opening header at top so first spread feels intentional even on blank sheet
  if (pageIndex === 0) {
    ctx.fillStyle = design.coverAccent;
    ctx.textAlign = 'center';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${design.emoji} ${card.cardTitle.toUpperCase()}`, PAGE_WIDTH_PX / 2, 92);

    if (card.subtitleMessage.trim()) {
      ctx.fillStyle = '#475569';
      ctx.font = 'italic 24px "Cormorant Garamond", Georgia, serif';
      const subLines = wrapTextLines(ctx, card.subtitleMessage, PAGE_WIDTH_PX - 180).slice(0, 2);
      subLines.forEach((line, idx) => {
        ctx.fillText(line, PAGE_WIDTH_PX / 2, 134 + idx * 30);
      });
    }
  } else {
    ctx.fillStyle = 'rgba(100,116,139,0.45)';
    ctx.textAlign = isLeftPage ? 'left' : 'right';
    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `${design.emoji} For ${card.recipientName}`,
      isLeftPage ? 62 : PAGE_WIDTH_PX - 62,
      82
    );
  }

  // Page Notes
  const pageNotes = notes.filter((n) => n.pageIndex === pageIndex);
  if (pageNotes.length === 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(100,116,139,0.28)';
    ctx.textAlign = 'center';
    ctx.font = 'italic 28px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('Space waiting for team signatures', PAGE_WIDTH_PX / 2, PAGE_HEIGHT_PX / 2);
    ctx.restore();
  } else {
    for (const note of pageNotes) {
      drawSingleNoteOnContext(ctx, note, PAGE_WIDTH_PX, PAGE_HEIGHT_PX, {
        isHovered: options?.hoveredNoteId === note.id,
        isSelected: options?.selectedNoteId === note.id,
      });
    }
  }

  // Page footer numeral
  ctx.fillStyle = 'rgba(100,116,139,0.55)';
  ctx.textAlign = 'center';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText(`Page ${pageIndex + 1} of ${card.pageCount}`, PAGE_WIDTH_PX / 2, PAGE_HEIGHT_PX - 56);
}

export function hitTestNotesAtUV(
  notes: TeamCardNote[],
  pageIndex: number,
  u: number,
  vFromTop: number
): TeamCardNote | null {
  const pageNotes = notes.filter((n) => n.pageIndex === pageIndex);
  // Check top-most (last) note first
  for (let i = pageNotes.length - 1; i >= 0; i--) {
    const n = pageNotes[i];
    const dx = u - n.x;
    const dy = vFromTop - n.y;
    const rad = (-n.rotation * Math.PI) / 180;
    const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
    const halfW = 0.22 * n.scale;
    const halfH = 0.12 * n.scale;
    if (Math.abs(rx) <= halfW && Math.abs(ry) <= halfH) {
      return n;
    }
  }
  return null;
}
