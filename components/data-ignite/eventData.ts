export const EVENT_INFO = {
  brandTitle: 'IGNITE //localhost',
  edition: 'Bhopal 2027',
  fullTitle: 'IGNITE //localhost – Bhopal 2027',
  locationShort: 'Bhopal, India',
  date: 'Sunday, 17 January 2027',
  time: '12:00 PM – 4:00 PM IST',
  venue: 'Sheryians HQ',
  address:
    'First Floor, No. 10, 62, Service Road, Indrapuri C Sector, Bhopal, Madhya Pradesh 462022, India.',
  format: 'In-person',
  eligibility:
    'Open to developers, AI practitioners, students, and community builders. Advance registration through the official Global AI Community event page is required for entry.',
  organiser: 'Knowvy Technologies',
  association: 'Global AI Community',
  globalPartner: 'Microsoft',
  urls: {
    register: 'https://globalai.community/e/rvsvjehe/register',
    callForSpeakers: 'https://globalai.community/e/rvsvjehe/call-for-speakers',
    eventPage: 'https://globalai.community/e/rvsvjehe',
    knowvyLinktree: 'https://linktr.ee/knowvy',
    googleMaps:
      'https://www.google.com/maps/dir/?api=1&destination=23.4839759,77.3928507',
  },
} as const;

export const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Details', href: '#details' },
  { label: 'Partners', href: '#partners' },
  { label: 'ID Card', href: '#digital-card' },
  { label: 'Register', href: '#register' },
  { label: 'Contact', href: '#contact' },
] as const;

export interface SocialLink {
  platform: 'Instagram' | 'LinkedIn' | 'X' | 'YouTube' | 'Discord';
  handle: string;
  url: string;
}

export const GLOBAL_AI_SOCIALS: readonly SocialLink[] = [
  {
    platform: 'Instagram',
    handle: '@globalaicommunity',
    url: 'https://www.instagram.com/globalaicommunity/',
  },
  {
    platform: 'LinkedIn',
    handle: 'Global AI Community',
    url: 'https://www.linkedin.com/company/global-ai-community',
  },
  {
    platform: 'X',
    handle: '@GlobAICommunity',
    url: 'https://x.com/GlobAICommunity',
  },
  {
    platform: 'YouTube',
    handle: '@globalaicommunity',
    url: 'https://www.youtube.com/globalaicommunity',
  },
  {
    platform: 'Discord',
    handle: 'gaic.io/discord',
    url: 'https://gaic.io/discord',
  },
];

export const KNOWVY_SOCIALS: readonly SocialLink[] = [
  {
    platform: 'Instagram',
    handle: '@knowvy.technologies',
    url: 'https://instagram.com/knowvy.technologies',
  },
  {
    platform: 'LinkedIn',
    handle: 'Knowvy Technologies',
    url: 'https://linkedin.com/company/knowvy',
  },
  {
    platform: 'X',
    handle: '@knowvytech',
    url: 'https://x.com/knowvytech',
  },
];

export interface EventPartnerItem {
  id: 'global-ai' | 'knowvy' | 'visualforge' | 'sheryians';
  name: string;
  category: string;
  url: string;
  logoSrc: string;
  logoAlt: string;
  surface: 'light' | 'dark';
  symbolCrop?: boolean;
}

export const EVENT_PARTNERS: readonly EventPartnerItem[] = [
  {
    id: 'global-ai',
    name: 'Global AI Community',
    category: 'Made Possible By',
    url: EVENT_INFO.urls.eventPage,
    logoSrc: '/assets/global-ai-community-logo.svg',
    logoAlt: 'Global AI Community official logo',
    surface: 'light',
  },
  {
    id: 'knowvy',
    name: 'Knowvy Technologies',
    category: 'Community Partner',
    url: 'https://linkedin.com/company/knowvy',
    logoSrc: '/assets/kn-logo.png',
    logoAlt: 'Knowvy Technologies official logo',
    surface: 'light',
  },
  {
    id: 'visualforge',
    name: 'VisualForge Studio',
    category: 'Media Partner',
    url: 'https://www.linkedin.com/company/visualforgestd/',
    logoSrc: '/assets/aistudio/VFS_b0885373.png',
    logoAlt: 'VisualForge Studio official VF symbol',
    surface: 'light',
    symbolCrop: true,
  },
  {
    id: 'sheryians',
    name: 'Sheryians Coding School',
    category: 'Venue Partner',
    url: EVENT_INFO.urls.googleMaps,
    logoSrc: '/assets/aistudio/image_4c7a9746.png',
    logoAlt: 'Sheryians Coding School official logo',
    surface: 'dark',
  },
];


