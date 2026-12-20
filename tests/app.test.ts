import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../server/app.ts';
import { cardCustomizationSchema, validateImageFileClient } from '../src/utils/validation.ts';

describe('FestiveLink Full-Stack Integration & Security Suite', () => {
  let baseUrl = '';
  let server: ReturnType<ReturnType<typeof createApp>['app']['listen']>;
  let tmpDir = '';
  let dbInstance: ReturnType<typeof createApp>['db'];
  let adminToken = '';

  let cardSlugA = '';
  let cardIdA = '';
  let cardSlugB = '';
  let cardIdB = '';

  beforeAll(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'festivelink-test-'));
    const { app, db } = createApp({
      dbPath: path.join(tmpDir, 'test.sqlite'),
      uploadsDir: path.join(tmpDir, 'uploads'),
      disableRateLimit: true,
    });
    dbInstance = db;

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    dbInstance.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('1. Rejects unauthorized access to admin endpoints', async () => {
    const res = await fetch(`${baseUrl}/api/admin/dashboard`);
    expect(res.status).toBe(401);

    const createRes = await fetch(`${baseUrl}/api/admin/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(createRes.status).toBe(401);
  });

  it('2. Restricts admin setup & login strictly to owner email and locks repeat setup', async () => {
    // Non-owner email must be rejected
    const nonOwnerSetup = await fetch(`${baseUrl}/api/auth/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'outsider@example.com',
        password: 'StrongHolidayPassword123',
        fullName: 'Outsider',
      }),
    });
    expect(nonOwnerSetup.status).toBe(403);

    // Owner email succeeds
    const setupRes = await fetch(`${baseUrl}/api/auth/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'talhajng264@gmail.com',
        password: 'StrongHolidayPassword123',
        fullName: 'Talha Owner',
      }),
    });
    expect(setupRes.status).toBe(201);
    const setupBody = await setupRes.json();
    expect(setupBody.token).toBeTruthy();

    // Repeat setup must be blocked
    const secondSetup = await fetch(`${baseUrl}/api/auth/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'talhajng264@gmail.com',
        password: 'AnotherPassword123',
      }),
    });
    expect(secondSetup.status).toBe(409);

    // Non-owner login rejected
    const nonOwnerLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'someoneelse@example.com',
        password: 'StrongHolidayPassword123',
      }),
    });
    expect(nonOwnerLogin.status).toBe(403);

    // Wrong password rejected
    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'talhajng264@gmail.com',
        password: 'WrongPassword123',
      }),
    });
    expect(badLogin.status).toBe(401);

    // Valid owner login succeeds
    const goodLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'talhajng264@gmail.com',
        password: 'StrongHolidayPassword123',
      }),
    });
    expect(goodLogin.status).toBe(200);
    const loginBody = await goodLogin.json();
    adminToken = loginBody.token;
    expect(adminToken).toBeTruthy();
  });

  it('3. Creates independent multi-event customer cards with unique IDs and URLs', async () => {
    const orderARes = await fetch(`${baseUrl}/api/admin/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        orderReference: 'FIV-1001',
        marketplaceSource: 'fiverr',
        customerName: 'Alice Client',
        packageSlug: 'standard',
        category: 'birthday',
        themeId: 'confetti-carnival',
        cardTitle: 'Make a Wish',
        recipientName: 'Sophie',
        senderName: 'Alice',
        message: 'Happy Birthday Sophie! Wishing you a radiant year ahead.',
        backgroundStyle: 'starry-night',
        animationStyle: 'confetti-burst',
        musicTrack: 'happy-birthday',
        expirationDays: 90,
      }),
    });
    expect(orderARes.status).toBe(201);
    const bodyA = await orderARes.json();
    cardIdA = bodyA.cardId;
    cardSlugA = bodyA.cardSlug;

    const orderBRes = await fetch(`${baseUrl}/api/admin/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        orderReference: 'UPW-2002',
        marketplaceSource: 'upwork',
        customerName: 'Bob Client',
        packageSlug: 'premium',
        category: 'eid',
        themeId: 'crescent-emerald',
        cardTitle: 'Blessed Eid Greetings',
        recipientName: 'Zayd & Family',
        senderName: 'Bob',
        message: 'Eid Mubarak! May peace and joy fill your home.',
        backgroundStyle: 'velvet-gradient',
        animationStyle: 'lantern-glow',
        musicTrack: 'eid-oud-chimes',
        expirationDays: 90,
      }),
    });
    expect(orderBRes.status).toBe(201);
    const bodyB = await orderBRes.json();
    cardIdB = bodyB.cardId;
    cardSlugB = bodyB.cardSlug;

    expect(cardIdA).not.toBe(cardIdB);
    expect(cardSlugA).not.toBe(cardSlugB);
    expect(bodyA.sharePath).toBe(`/card/${cardSlugA}`);
    expect(bodyB.sharePath).toBe(`/card/${cardSlugB}`);
  });

  it('4. Public URLs isolate customer cards and expose event-specific fields only', async () => {
    const resA = await fetch(`${baseUrl}/api/cards/public/${cardSlugA}`);
    expect(resA.status).toBe(200);
    const dataA = await resA.json();
    expect(dataA.card.recipientName).toBe('Sophie');
    expect(dataA.card.category).toBe('birthday');
    expect(dataA.card.themeId).toBe('confetti-carnival');
    expect(dataA.card.orderReference).toBeUndefined();
    expect(dataA.card.customerName).toBeUndefined();

    const resB = await fetch(`${baseUrl}/api/cards/public/${cardSlugB}`);
    expect(resB.status).toBe(200);
    const dataB = await resB.json();
    expect(dataB.card.recipientName).toBe('Zayd & Family');
    expect(dataB.card.category).toBe('eid');
    expect(dataB.card.themeId).toBe('crescent-emerald');
  });

  it('5. Seeds 50+ themes per festival (300+ total), Urdu RTL, 3D, couple frames, and Wedding bulk generation', async () => {
    const themesRes = await fetch(`${baseUrl}/api/themes`);
    expect(themesRes.status).toBe(200);
    const themesBody = await themesRes.json();
    expect(themesBody.themes.length).toBeGreaterThanOrEqual(300);

    for (const cat of ['christmas', 'birthday', 'wedding', 'anniversary', 'valentine', 'eid']) {
      const catCount = themesBody.themes.filter((t: { category: string }) => t.category === cat).length;
      expect(catCount).toBeGreaterThanOrEqual(50);
    }

    const events = [
      {
        category: 'wedding',
        themeId: 'shadi-urdu-mughal',
        animationStyle: '3d-ribbons',
        musicTrack: 'bridal-chimes',
        layoutStyle: 'royal-crest',
        fontStyle: 'urdu-nastaliq',
        card3DStyle: 'envelope-open',
        language: 'ur',
        photoMode: 'couple',
        photoFrame: 'interlocking-circles',
      },
      {
        category: 'anniversary',
        themeId: 'eternal-ruby',
        animationStyle: 'golden-embers',
        musicTrack: 'romantic-serenade',
        layoutStyle: 'editorial-split',
        fontStyle: 'editorial-serif',
        card3DStyle: 'book-fold',
        language: 'en',
        photoMode: 'single',
        photoFrame: 'floral-wreath',
      },
      {
        category: 'valentine',
        themeId: 'crimson-velvet',
        animationStyle: 'fireworks-sparkle',
        musicTrack: 'romantic-serenade',
        layoutStyle: 'botanical-border',
        fontStyle: 'handwritten-note',
        card3DStyle: 'floating-3d',
        language: 'en',
        photoMode: 'single',
        photoFrame: 'heart-cameo',
      },
    ] as const;

    for (const evt of events) {
      const res = await fetch(`${baseUrl}/api/cards/public`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...evt,
          cardTitle: 'Special Day',
          recipientName: 'Nadia',
          senderName: 'Omar',
          message: 'Sending heartfelt wishes on this wonderful celebration.',
          backgroundStyle: 'velvet-gradient',
        }),
      });
      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.card.category).toBe(evt.category);
      expect(data.card.themeId).toBe(evt.themeId);
      expect(data.card.layoutStyle).toBe(evt.layoutStyle);
      expect(data.card.fontStyle).toBe(evt.fontStyle);
      expect(data.card.card3DStyle).toBe(evt.card3DStyle);
      expect(data.card.language).toBe(evt.language);
      expect(data.card.photoMode).toBe(evt.photoMode);
      expect(data.card.photoFrame).toBe(evt.photoFrame);

      const lookup = await fetch(`${baseUrl}/api/cards/public/${data.card.slug}`);
      expect(lookup.status).toBe(200);
      const fetched = await lookup.json();
      expect(fetched.card.card3DStyle).toBe(evt.card3DStyle);
      expect(fetched.card.photoFrame).toBe(evt.photoFrame);
      expect(fetched.card.language).toBe(evt.language);
    }

    // Bulk Wedding Invitation Generation Test
    const bulkGuests = ['Ahmed & Sara Khan', 'Bilal & Ayesha', 'Uncle Tariq & Family'];
    const bulkRes = await fetch(`${baseUrl}/api/cards/public/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'wedding',
        themeId: 'ivory-gold-foil',
        cardTitle: 'Walima Reception',
        senderName: 'Khan & Malik Families',
        message: 'With joy in our hearts, we warmly invite you to bless our wedding dinner.',
        backgroundStyle: 'candlelit-bokeh',
        animationStyle: 'floral-petals',
        musicTrack: 'bridal-chimes',
        layoutStyle: 'royal-crest',
        fontStyle: 'editorial-serif',
        card3DStyle: 'envelope-open',
        language: 'en',
        photoMode: 'couple',
        photoFrame: 'mughal-arch',
        recipients: bulkGuests,
      }),
    });
    expect(bulkRes.status).toBe(201);
    const bulkData = await bulkRes.json();
    expect(bulkData.cards.length).toBe(3);

    const uniqueSlugs = new Set(bulkData.cards.map((c: { slug: string }) => c.slug));
    expect(uniqueSlugs.size).toBe(3);

    // Each bulk guest link resolves independently
    for (let i = 0; i < bulkGuests.length; i++) {
      const guestCardRes = await fetch(`${baseUrl}/api/cards/public/${bulkData.cards[i].slug}`);
      expect(guestCardRes.status).toBe(200);
      const guestCardBody = await guestCardRes.json();
      expect(guestCardBody.card.recipientName).toBe(bulkGuests[i]);
      expect(guestCardBody.card.photoFrame).toBe('mughal-arch');
    }
  });

  it('6. Editing one card does not modify another card', async () => {
    const updateRes = await fetch(`${baseUrl}/api/admin/cards/${cardIdA}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        category: 'birthday',
        themeId: 'midnight-sparkler',
        cardTitle: 'Updated Milestone',
        recipientName: 'Sophie Updated',
        senderName: 'Alice',
        message: 'Updated birthday message for Sophie!',
        backgroundStyle: 'candlelit-bokeh',
        animationStyle: 'golden-embers',
        musicTrack: 'happy-birthday',
      }),
    });
    expect(updateRes.status).toBe(200);

    const checkA = await (await fetch(`${baseUrl}/api/cards/public/${cardSlugA}`)).json();
    const checkB = await (await fetch(`${baseUrl}/api/cards/public/${cardSlugB}`)).json();

    expect(checkA.card.recipientName).toBe('Sophie Updated');
    expect(checkA.card.themeId).toBe('midnight-sparkler');
    expect(checkB.card.recipientName).toBe('Zayd & Family');
    expect(checkB.card.themeId).toBe('crescent-emerald');
  });

  it('7. Deactivated and expired cards are blocked from public access', async () => {
    const deactivate = await fetch(`${baseUrl}/api/admin/cards/${cardIdA}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'inactive' }),
    });
    expect(deactivate.status).toBe(200);

    const inactiveLookup = await fetch(`${baseUrl}/api/cards/public/${cardSlugA}`);
    expect(inactiveLookup.status).toBe(410);

    dbInstance
      .prepare('UPDATE cards SET expires_at = ? WHERE id = ?')
      .run(new Date(Date.now() - 60_000).toISOString(), cardIdB);

    const expiredLookup = await fetch(`${baseUrl}/api/cards/public/${cardSlugB}`);
    expect(expiredLookup.status).toBe(410);
    const expiredBody = await expiredLookup.json();
    expect(expiredBody.code).toBe('EXPIRED');
  });

  it('8. Invalid card IDs return 404 Not Found and deleting a card removes it', async () => {
    const missing = await fetch(`${baseUrl}/api/cards/public/nonexistent123`);
    expect(missing.status).toBe(404);

    const del = await fetch(`${baseUrl}/api/admin/cards/${cardIdA}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(del.status).toBe(200);

    const afterDel = await fetch(`${baseUrl}/api/cards/public/${cardSlugA}`);
    expect(afterDel.status).toBe(404);
  });

  it('9. Rejects invalid form inputs and malicious image uploads', async () => {
    const invalidSchema = cardCustomizationSchema.safeParse({
      themeId: 'classic-christmas',
      cardTitle: 'X',
      recipientName: '',
      senderName: '',
      message: 'Hi',
      backgroundStyle: 'velvet-gradient',
      animationStyle: 'snowfall',
      photoUrl: 'javascript:alert(1)',
    });
    expect(invalidSchema.success).toBe(false);

    const svgUpload = await fetch(`${baseUrl}/api/uploads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mimeType: 'image/svg+xml',
        dataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
      }),
    });
    expect(svgUpload.status).toBe(400);

    const validPngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const validUpload = await fetch(`${baseUrl}/api/uploads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mimeType: 'image/png',
        dataUrl: `data:image/png;base64,${validPngBytes.toString('base64')}`,
      }),
    });
    expect(validUpload.status).toBe(201);
    const uploadData = await validUpload.json();
    expect(uploadData.photoUrl).toMatch(/^\/uploads\/.+\.png$/);

    const fakeSvgFile = new File(['<svg></svg>'], 'evil.svg', { type: 'image/svg+xml' });
    expect(validateImageFileClient(fakeSvgFile).valid).toBe(false);
  });

  it('10. Collaborative 3D Signable Team E-Card supports blank setup, contributor signing, author isolation, and owner moderation', async () => {
    // 1. Create a blank team card (starts with 0 notes)
    const createRes = await fetch(`${baseUrl}/api/team-cards`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'FestiveLink',
      },
      body: JSON.stringify({
        occasion: 'birthday',
        cardTitle: 'Happy Birthday Zara!',
        recipientName: 'Zara Khan',
        hostName: 'Engineering Squad',
        subtitleMessage: 'Sign a page for Zara!',
      }),
    });
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    expect(created.card.occasion).toBe('birthday');
    expect(created.contributorKey).toBeTruthy();
    expect(created.ownerKey).toBeTruthy();

    const slug = created.card.slug as string;
    const ownerKey = created.ownerKey as string;
    const contributorKey = created.contributorKey as string;

    // 2. Plain viewer sees blank sheet (0 notes) and cannot sign
    const viewerRes = await fetch(`${baseUrl}/api/team-cards/${slug}`);
    expect(viewerRes.status).toBe(200);
    const viewerData = await viewerRes.json();
    expect(viewerData.notes.length).toBe(0);
    expect(viewerData.access.canSign).toBe(false);
    expect(viewerData.access.isOwner).toBe(false);

    const blockedSign = await fetch(`${baseUrl}/api/team-cards/${slug}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'FestiveLink',
      },
      body: JSON.stringify({
        pageIndex: 0,
        noteType: 'text',
        authorName: 'Intruder',
        textContent: 'Unauthorized note',
        drawingStrokes: [],
        fontFamily: 'Caveat',
        inkColor: '#1E293B',
        isMetallic: false,
        x: 0.5,
        y: 0.5,
        scale: 1,
        rotation: 0,
      }),
    });
    expect(blockedSign.status).toBe(403);

    // 3. Contributor with contributorKey can view and sign typed + drawn metallic notes
    const contribFetch = await fetch(
      `${baseUrl}/api/team-cards/${slug}?access=${encodeURIComponent(contributorKey)}`
    );
    expect(contribFetch.status).toBe(200);
    const contribFetchBody = await contribFetch.json();
    expect(contribFetchBody.access.canSign).toBe(true);

    const signTextRes = await fetch(`${baseUrl}/api/team-cards/${slug}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'FestiveLink',
        'X-Contributor-Key': contributorKey,
      },
      body: JSON.stringify({
        pageIndex: 0,
        noteType: 'text',
        authorName: 'Maya Patel',
        textContent: 'Happy Birthday Zara! Best lead ever!',
        drawingStrokes: [],
        fontFamily: 'Dancing Script',
        inkColor: '#D4AF37',
        isMetallic: true,
        x: 0.35,
        y: 0.45,
        scale: 1.15,
        rotation: -4,
      }),
    });
    expect(signTextRes.status).toBe(201);
    const signedText = await signTextRes.json();
    expect(signedText.note.isMine).toBe(true);
    expect(signedText.signerToken).toBeTruthy();

    const mayaNoteId = signedText.note.id as string;
    const mayaSignerToken = signedText.signerToken as string;

    // Second contributor draws a freehand metallic sketch
    const signDrawRes = await fetch(`${baseUrl}/api/team-cards/${slug}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'FestiveLink',
        'X-Contributor-Key': contributorKey,
      },
      body: JSON.stringify({
        pageIndex: 1,
        noteType: 'drawing',
        authorName: 'Bilal',
        textContent: '',
        drawingStrokes: [{ width: 5, points: [[0.2, 0.2], [0.8, 0.8]] }],
        fontFamily: 'Caveat',
        inkColor: '#C87D6A',
        isMetallic: true,
        x: 0.55,
        y: 0.52,
        scale: 1,
        rotation: 5,
      }),
    });
    expect(signDrawRes.status).toBe(201);
    const signedDraw = await signDrawRes.json();
    const bilalNoteId = signedDraw.note.id as string;

    // 4. Author can move/edit their own note, but cannot delete Bilal's note
    const mayaEditRes = await fetch(`${baseUrl}/api/team-cards/${slug}/notes/${mayaNoteId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'FestiveLink',
        'X-Contributor-Key': contributorKey,
        'X-Signer-Token': mayaSignerToken,
      },
      body: JSON.stringify({
        pageIndex: 0,
        noteType: 'text',
        authorName: 'Maya Patel',
        textContent: 'Happy Birthday Zara! Best engineering lead ever!',
        drawingStrokes: [],
        fontFamily: 'Satisfy',
        inkColor: '#D4AF37',
        isMetallic: true,
        x: 0.42,
        y: 0.48,
        scale: 1.2,
        rotation: 2,
      }),
    });
    expect(mayaEditRes.status).toBe(200);

    const crossDelete = await fetch(`${baseUrl}/api/team-cards/${slug}/notes/${bilalNoteId}`, {
      method: 'DELETE',
      headers: {
        'X-Requested-With': 'FestiveLink',
        'X-Contributor-Key': contributorKey,
        'X-Signer-Token': mayaSignerToken,
      },
    });
    expect(crossDelete.status).toBe(403);

    // 5. Owner can switch occasion for everyone and delete any note
    const ownerOccasionRes = await fetch(`${baseUrl}/api/team-cards/${slug}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'FestiveLink',
        'X-Owner-Key': ownerKey,
      },
      body: JSON.stringify({ occasion: 'eid', cardTitle: 'Eid Mubarak Team!' }),
    });
    expect(ownerOccasionRes.status).toBe(200);
    const updatedCard = await ownerOccasionRes.json();
    expect(updatedCard.card.occasion).toBe('eid');

    const ownerDeleteBilal = await fetch(`${baseUrl}/api/team-cards/${slug}/notes/${bilalNoteId}`, {
      method: 'DELETE',
      headers: {
        'X-Requested-With': 'FestiveLink',
        'X-Owner-Key': ownerKey,
      },
    });
    expect(ownerDeleteBilal.status).toBe(200);

    const finalViewer = await (await fetch(`${baseUrl}/api/team-cards/${slug}`)).json();
    expect(finalViewer.card.occasion).toBe('eid');
    expect(finalViewer.notes.length).toBe(1);
    expect(finalViewer.notes[0].authorName).toBe('Maya Patel');
  });
});

