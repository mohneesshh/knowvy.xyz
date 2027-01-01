import assert from 'node:assert/strict';
import test from 'node:test';
import { EVENT_INFO, EVENT_PARTNERS, NAV_LINKS } from '../data/eventData.ts';
import {
  buildCardDownloadFilename,
  buildSharePayload,
  formatInstagramHandle,
  MAX_PHOTO_SIZE_BYTES,
  normalizeLinkedInDisplay,
  validateCardInput,
  validatePhotoDataUrl,
  validatePhotoFile,
} from './cardGenerator.ts';

test('validatePhotoFile accepts valid JPG/PNG/WEBP under 5MB and rejects bad inputs', () => {
  assert.equal(
    validatePhotoFile({ type: 'image/jpeg', size: 512_000, name: 'portrait.jpg' }),
    null,
  );
  assert.equal(
    validatePhotoFile({ type: 'image/png', size: 128_000, name: 'avatar.png' }),
    null,
  );
  assert.equal(
    validatePhotoFile({ type: '', size: 100_000, name: 'photo.webp' }),
    null,
  );

  assert.ok(validatePhotoFile({ type: 'image/svg+xml', size: 2_000, name: 'xss.svg' }));
  assert.ok(validatePhotoFile({ type: 'image/png', size: 0, name: 'empty.png' }));
  assert.ok(
    validatePhotoFile({
      type: 'image/png',
      size: MAX_PHOTO_SIZE_BYTES + 1,
      name: 'huge.png',
    }),
  );
});

test('validatePhotoDataUrl strictly enforces safe base64 raster data URIs', () => {
  assert.equal(
    validatePhotoDataUrl('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB'),
    null,
  );
  assert.equal(
    validatePhotoDataUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg=='),
    null,
  );
  assert.ok(validatePhotoDataUrl(''));
  assert.ok(validatePhotoDataUrl('javascript:alert(1)'));
  assert.ok(validatePhotoDataUrl('data:image/svg+xml;base64,PHN2Zz4='));
  assert.ok(validatePhotoDataUrl('data:text/html;base64,PHNjcmlwdD4='));
});

test('validateCardInput checks name, optional LinkedIn URL, Instagram handle, and photo requirements', () => {
  const missingAll = validateCardInput({
    name: ' ',
    role: 'attendee',
    linkedinUrl: 'https://evil.example.com/in/user',
    instagramHandle: 'bad handle!',
    photoDataUrl: '',
  });
  assert.ok(missingAll.name);
  assert.ok(missingAll.photo);
  assert.ok(missingAll.linkedinUrl);
  assert.ok(missingAll.instagramHandle);

  const validForShare = validateCardInput(
    {
      name: 'Priya Verma',
      role: 'speaker',
      linkedinUrl: 'https://www.linkedin.com/in/priya-verma',
      instagramHandle: '@priya.dev',
      photoDataUrl: '',
    },
    { requirePhoto: false },
  );
  assert.deepEqual(validForShare, {});
});

test('handle normalization, download filename, and share payload formatting stay deterministic', () => {
  assert.equal(
    formatInstagramHandle('https://www.instagram.com/ignite.bhopal/reels'),
    '@ignite.bhopal',
  );
  assert.equal(
    normalizeLinkedInDisplay('https://www.linkedin.com/in/aarav-sharma/'),
    'linkedin.com/in/aarav-sharma',
  );
  assert.equal(
    buildCardDownloadFilename('Priya Verma!!', 'speaker'),
    'ignite-localhost-bhopal-2027-speaker-priya-verma.png',
  );

  const share = buildSharePayload('Priya Verma', 'speaker', EVENT_INFO.urls.eventPage);
  assert.equal(share.url, 'https://globalai.community/e/rvsvjehe');
  assert.match(share.text, /Priya Verma · Speaker/);
});

test('EVENT_PARTNERS preserves equal four-partner hierarchy and valid navigation anchors', () => {
  assert.equal(EVENT_PARTNERS.length, 4);
  assert.deepEqual(
    EVENT_PARTNERS.map((p) => p.id),
    ['global-ai', 'knowvy', 'visualforge', 'sheryians'],
  );
  for (const partner of EVENT_PARTNERS) {
    assert.ok(partner.logoSrc.startsWith('/assets/'));
    assert.ok(partner.url.startsWith('https://'));
  }
  assert.equal(NAV_LINKS.length, 6);
  for (const link of NAV_LINKS) {
    assert.ok(link.href.startsWith('#'));
  }
});
