export type CardRole = 'attendee' | 'speaker' | 'volunteer';

export type BadgeTemplateId = 'studio-white' | 'halftone-blue' | 'frost-lavender';

export interface BadgeTemplateMeta {
  id: BadgeTemplateId;
  label: string;
  subtitle: string;
}

export const BADGE_TEMPLATES: readonly BadgeTemplateMeta[] = [
  {
    id: 'studio-white',
    label: 'Studio White',
    subtitle: 'Crisp physical conference badge',
  },
  {
    id: 'halftone-blue',
    label: 'Halftone Blue',
    subtitle: 'Dotted electric ridge frame',
  },
  {
    id: 'frost-lavender',
    label: 'Frost Aura',
    subtitle: 'Atmospheric light-blue sheen',
  },
];

export interface CardFormInput {
  name: string;
  role: CardRole;
  badgeTemplate?: BadgeTemplateId;
  linkedinUrl: string;
  instagramHandle: string;
  photoDataUrl: string;
  photoName?: string;
}

export interface CardValidationErrors {
  name?: string;
  photo?: string;
  linkedinUrl?: string;
  instagramHandle?: string;
}

export interface RoleMetadata {
  id: CardRole;
  label: string;
  bannerLabel: string;
  designation: string;
}

export const ALLOWED_PHOTO_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const ALLOWED_PHOTO_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const;

export const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const CARD_ROLES: readonly RoleMetadata[] = [
  {
    id: 'attendee',
    label: 'Attendee',
    bannerLabel: 'ATTENDEE',
    designation: 'Community Attendee',
  },
  {
    id: 'speaker',
    label: 'Speaker',
    bannerLabel: 'SPEAKER',
    designation: 'Event Speaker',
  },
  {
    id: 'volunteer',
    label: 'Volunteer',
    bannerLabel: 'VOLUNTEER',
    designation: 'Event Volunteer',
  },
];

export function formatInstagramHandle(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const withoutUrl = trimmed
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/\/.*$/, '')
    .replace(/^@+/, '');
  return withoutUrl ? `@${withoutUrl}` : '';
}

export function normalizeLinkedInDisplay(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const stripped = trimmed
    .replace(/^https?:\/\/(www\.)?/i, '')
    .replace(/\/+$/, '');
  return stripped;
}

export function validatePhotoFile(file: {
  type: string;
  size: number;
  name?: string;
}): string | null {
  const normalizedType = file.type.toLowerCase();
  const normalizedName = (file.name ?? '').toLowerCase();

  const hasValidMime = ALLOWED_PHOTO_MIME_TYPES.includes(
    normalizedType as (typeof ALLOWED_PHOTO_MIME_TYPES)[number],
  );
  const hasValidExt = ALLOWED_PHOTO_EXTENSIONS.some((ext) =>
    normalizedName.endsWith(ext),
  );

  if (!hasValidMime && !(normalizedType === '' && hasValidExt)) {
    return 'Please upload a valid JPG, PNG, or WEBP image file.';
  }

  if (file.size <= 0) {
    return 'The selected image file appears to be empty.';
  }

  if (file.size > MAX_PHOTO_SIZE_BYTES) {
    return 'Profile photo must be 5 MB or smaller.';
  }

  return null;
}

const PHOTO_DATA_URL_REGEX =
  /^data:image\/(jpeg|jpg|png|webp);base64,[a-z0-9+/=]+$/i;

export function validatePhotoDataUrl(dataUrl: string): string | null {
  const trimmed = dataUrl.trim();
  if (!trimmed || !PHOTO_DATA_URL_REGEX.test(trimmed)) {
    return 'Invalid portrait image encoding. Please choose a valid JPG, PNG, or WEBP file.';
  }
  return null;
}

export function validateCardInput(
  input: CardFormInput,
  options: { requirePhoto?: boolean } = { requirePhoto: true },
): CardValidationErrors {
  const errors: CardValidationErrors = {};
  const trimmedName = input.name.trim();

  if (!trimmedName) {
    errors.name = 'Please enter your full name.';
  } else if (trimmedName.length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  } else if (trimmedName.length > 48) {
    errors.name = 'Name must be 48 characters or fewer.';
  }

  if (options.requirePhoto && !input.photoDataUrl.trim()) {
    errors.photo = 'Please upload your profile photo (JPG, PNG, or WEBP).';
  }

  const trimmedLinkedin = input.linkedinUrl.trim();
  if (trimmedLinkedin) {
    const candidate = /^https?:\/\//i.test(trimmedLinkedin)
      ? trimmedLinkedin
      : `https://${trimmedLinkedin}`;
    try {
      const parsed = new URL(candidate);
      if (!parsed.hostname.toLowerCase().includes('linkedin.com')) {
        errors.linkedinUrl = 'Enter a valid LinkedIn profile URL (linkedin.com/...).';
      }
    } catch {
      errors.linkedinUrl = 'Enter a valid LinkedIn profile URL.';
    }
  }

  const trimmedIg = input.instagramHandle.trim();
  if (trimmedIg) {
    const clean = formatInstagramHandle(trimmedIg).replace(/^@/, '');
    if (!/^[a-zA-Z0-9._]{1,30}$/.test(clean)) {
      errors.instagramHandle =
        'Instagram username can only contain letters, numbers, periods, and underscores (max 30 chars).';
    }
  }

  return errors;
}

export function buildCardDownloadFilename(name: string, role: CardRole): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const safeSlug = slug || 'participant';
  return `ignite-localhost-bhopal-2027-${role}-${safeSlug}.png`;
}

export function buildSharePayload(
  name: string,
  role: CardRole,
  eventUrl: string,
): { title: string; text: string; url: string } {
  const roleMeta = CARD_ROLES.find((r) => r.id === role) ?? CARD_ROLES[0];
  const displayName = name.trim() || 'Community Member';
  return {
    title: 'IGNITE //localhost – Bhopal 2027',
    text: `${displayName} · ${roleMeta.label} at IGNITE //localhost – Bhopal 2027 (Sunday, 17 January 2027 · Sheryians HQ). Organised by Knowvy Technologies in association with Global AI Community.`,
    url: eventUrl,
  };
}
