import type { BulkCardResult, CardLanguage, ThemeConfig } from '../types';
import { getCategoryBySlug } from '../templates/categories';

export function parseGuestListText(raw: string): string[] {
  const lines = raw
    .split(/[\r\n,;]+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const cleaned: string[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const val = lines[i].replace(/^["']|["']$/g, '').trim();
    if (!val) continue;
    if (i === 0 && /^(guest\s*name|recipient\s*name|name)$/i.test(val)) {
      continue;
    }
    const key = val.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      cleaned.push(val.slice(0, 80));
    }
  }
  return cleaned;
}

function escapeCsvCell(val: string): string {
  const safe = val.replace(/"/g, '""');
  return `"${safe}"`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeFileSlug(name: string, index: number): string {
  const ascii = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return `${String(index + 1).padStart(2, '0')}-${ascii || 'guest'}`;
}

export function downloadCsvLinks(
  items: BulkCardResult[],
  origin: string,
  cardTitle: string
): void {
  const header = ['Guest Name', 'Live Card URL', 'WhatsApp Invite Text', 'Card Title'];
  const rows = items.map((item) => {
    const fullUrl = `${origin}${item.sharePath}`;
    const waMessage = `Dear ${item.recipientName}, you are warmly invited! Open your animated invitation: ${fullUrl}`;
    const waLink = `https://wa.me/?text=${encodeURIComponent(waMessage)}`;
    return [item.recipientName, fullUrl, waLink, cardTitle].map(escapeCsvCell).join(',');
  });

  const csvContent = '\uFEFF' + [header.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  triggerBrowserDownload(
    new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }),
    'wedding-guest-links.csv'
  );
}

export function buildStandaloneCardHtml(
  item: BulkCardResult,
  theme: ThemeConfig,
  origin: string,
  language: CardLanguage
): string {
  const cat = getCategoryBySlug(item.card.category);
  const isRtl = language === 'ur' || item.card.fontStyle === 'urdu-nastaliq';
  const headline = (isRtl ? cat.urduHeadlineTemplate : cat.headlineTemplate).replace(
    '{recipient}',
    item.recipientName
  );
  const fullUrl = `${origin}${item.sharePath}`;
  const signature = isRtl
    ? `دعاگو، ${item.card.senderName}`
    : `With love, ${item.card.senderName}`;

  const photoHtml =
    item.card.photoUrl || item.card.secondaryPhotoUrl
      ? `<div class="photos">
          ${item.card.photoUrl ? `<img src="${escapeHtml(item.card.photoUrl.startsWith('/') ? origin + item.card.photoUrl : item.card.photoUrl)}" alt="Wedding Portrait" />` : ''}
          ${item.card.photoMode === 'couple' && item.card.secondaryPhotoUrl ? `<img src="${escapeHtml(item.card.secondaryPhotoUrl.startsWith('/') ? origin + item.card.secondaryPhotoUrl : item.card.secondaryPhotoUrl)}" alt="Couple Portrait" />` : ''}
        </div>`
      : '';

  return `<!doctype html>
<html lang="${isRtl ? 'ur' : 'en'}" dir="${isRtl ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(item.card.cardTitle)} — ${escapeHtml(item.recipientName)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cormorant+Garamond:ital,wght@0,600;1,600&family=Noto+Nastaliq+Urdu:wght@400;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background: ${theme.palette.canvasBg};
      color: ${theme.palette.bodyColor};
      font-family: ${isRtl ? "'Noto Nastaliq Urdu', 'Amiri', serif" : "'Playfair Display', Georgia, serif"};
    }
    .card {
      max-width: 640px;
      width: 100%;
      background: ${theme.palette.cardSurface};
      border: 2px solid ${theme.palette.accentText};
      border-radius: 20px;
      padding: 40px 32px;
      text-align: center;
      box-shadow: 0 24px 60px rgba(0,0,0,0.35);
    }
    .kicker {
      font-size: 12px;
      letter-spacing: ${isRtl ? '0' : '0.2em'};
      text-transform: uppercase;
      color: ${theme.palette.accentText};
      font-weight: 700;
      margin: 0 0 12px;
    }
    h1 {
      color: ${theme.palette.headingColor};
      font-size: 32px;
      line-height: ${isRtl ? '1.8' : '1.2'};
      margin: 14px 0;
    }
    .message {
      font-size: 17px;
      line-height: ${isRtl ? '2' : '1.65'};
      white-space: pre-line;
      margin: 18px auto;
      max-width: 480px;
    }
    .sender {
      color: ${theme.palette.accentText};
      font-size: 20px;
      font-style: ${isRtl ? 'normal' : 'italic'};
      font-weight: 600;
      margin-top: 24px;
    }
    .photos {
      display: flex;
      justify-content: center;
      gap: 12px;
      margin: 18px 0;
      flex-wrap: wrap;
    }
    .photos img {
      width: 140px;
      height: 140px;
      object-fit: cover;
      border-radius: 14px;
      border: 2px solid ${theme.palette.accentText};
    }
    .cta {
      display: inline-block;
      margin-top: 26px;
      padding: 12px 22px;
      border-radius: 10px;
      background: ${theme.palette.accentColor};
      color: #ffffff;
      text-decoration: none;
      font-family: system-ui, sans-serif;
      font-size: 13px;
      font-weight: 600;
    }
    @media print {
      .cta { display: none; }
      body { background: #ffffff; padding: 0; }
      .card { box-shadow: none; }
    }
  </style>
</head>
<body>
  <main class="card">
    <p class="kicker">${escapeHtml(item.card.cardTitle)}</p>
    ${photoHtml}
    <h1>${escapeHtml(headline)}</h1>
    <p class="message">${escapeHtml(item.card.message)}</p>
    <p class="sender">${escapeHtml(signature)}</p>
    <a class="cta" href="${escapeHtml(fullUrl)}" target="_blank" rel="noopener noreferrer">
      ${isRtl ? 'لائیو 3D اینیمیٹڈ کارڈ دیکھیں' : 'Open Interactive 3D Card'}
    </a>
  </main>
</body>
</html>`;
}

// Pure-JS CRC32 & Store-mode ZIP builder (zero external dependencies)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function createZipBlob(files: Array<{ name: string; content: string }>): Blob {
  const encoder = new TextEncoder();
  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const dataBytes = encoder.encode(file.content);
    const crc = crc32(dataBytes);

    // Local file header (30 bytes + filename)
    const localHeader = new ArrayBuffer(30 + nameBytes.length);
    const lv = new DataView(localHeader);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Store (no compression)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    new Uint8Array(localHeader, 30).set(nameBytes);

    const localHeaderBytes = new Uint8Array(localHeader);
    localChunks.push(localHeaderBytes, dataBytes);

    // Central directory header (46 bytes + filename)
    const centralHeader = new ArrayBuffer(46 + nameBytes.length);
    const cv = new DataView(centralHeader);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    new Uint8Array(centralHeader, 46).set(nameBytes);

    centralChunks.push(new Uint8Array(centralHeader));
    offset += localHeaderBytes.length + dataBytes.length;
  }

  const centralSize = centralChunks.reduce((acc, c) => acc + c.length, 0);
  const endRecord = new ArrayBuffer(22);
  const ev = new DataView(endRecord);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [
    ...localChunks.map((u) => new Uint8Array(u)),
    ...centralChunks.map((u) => new Uint8Array(u)),
    new Uint8Array(endRecord),
  ];
  return new Blob(blobParts, { type: 'application/zip' });
}

export function downloadBulkZipPack(
  items: BulkCardResult[],
  theme: ThemeConfig,
  origin: string,
  language: CardLanguage,
  cardTitle: string
): void {
  const files: Array<{ name: string; content: string }> = [];

  const header = ['Guest Name', 'Live Card URL', 'WhatsApp Share Link', 'Card Title'];
  const csvRows = items.map((item) => {
    const fullUrl = `${origin}${item.sharePath}`;
    const waText = `Dear ${item.recipientName}, you are invited! View your animated card: ${fullUrl}`;
    const waLink = `https://wa.me/?text=${encodeURIComponent(waText)}`;
    return [item.recipientName, fullUrl, waLink, cardTitle].map(escapeCsvCell).join(',');
  });
  files.push({
    name: 'wedding-guest-links.csv',
    content: '\uFEFF' + [header.map(escapeCsvCell).join(','), ...csvRows].join('\r\n'),
  });

  items.forEach((item, index) => {
    const fileSlug = sanitizeFileSlug(item.recipientName, index);
    files.push({
      name: `cards/${fileSlug}.html`,
      content: buildStandaloneCardHtml(item, theme, origin, language),
    });
  });

  const zipBlob = createZipBlob(files);
  triggerBrowserDownload(zipBlob, 'wedding-invitations-pack.zip');
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
