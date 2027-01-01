import { forwardRef } from 'react';
import { Camera, BriefcaseBusiness } from 'lucide-react';
import { EVENT_INFO } from '../data-ignite/eventData';
import { BadgeTemplateId } from '../utils-ignite/cardGenerator';

export interface BadgeFlatCardProps {
  name: string;
  isPlaceholderName: boolean;
  bannerLabel: string;
  designation: string;
  badgeTemplate: BadgeTemplateId;
  linkedin: string;
  instagram: string;
  photoDataUrl: string;
  qrDataUrl: string;
}

export const BadgeFlatCard = forwardRef<HTMLDivElement, BadgeFlatCardProps>(
  function BadgeFlatCard(
    {
      name,
      isPlaceholderName,
      bannerLabel,
      designation,
      badgeTemplate,
      linkedin,
      instagram,
      photoDataUrl,
      qrDataUrl,
    },
    ref,
  ) {
    return (
      <div
        ref={ref}
        data-testid="digital-card-preview"
        className="relative w-full max-w-[380px] overflow-hidden rounded-[26px] border border-[#111216]/10 bg-white text-[#111216] shadow-[0_24px_60px_-16px_rgba(23,37,84,0.18)]"
      >
        {/* Optional Template Light-Blue Atmospheric Accents */}
        {badgeTemplate === 'halftone-blue' && (
          <div
            aria-hidden="true"
            className="halftone-dots-fallback pointer-events-none absolute inset-x-0 top-0 h-44 opacity-25"
          />
        )}
        {badgeTemplate === 'frost-lavender' && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-[#C7D6FE]/70 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-12 -right-12 h-56 w-56 rounded-full bg-[#DCE6FE]/80 blur-2xl"
            />
          </>
        )}

        {/* Top Punch Slot + Header Branding */}
        <div className="relative px-5 pb-4 pt-3">
          <div
            aria-hidden="true"
            className="mx-auto mb-3.5 h-2.5 w-14 rounded-full border border-[#CBD5E1] bg-[#E8EEF9]"
          />
          <div className="flex items-center justify-center gap-3">
            <span className="font-display text-lg font-extrabold tracking-tight text-[#111216]">
              IGNITE <span className="font-mono font-bold">//localhost</span>
            </span>
            <span className="h-6 w-[1.5px] bg-[#111216]/20" aria-hidden="true" />
            <div className="leading-none">
              <span className="block font-display text-sm font-bold text-[#3B66F5]">
                Bhopal
              </span>
              <span className="block font-mono text-sm font-extrabold text-[#3B66F5]">
                2027
              </span>
            </div>
          </div>
        </div>

        {/* Participant Portrait Photo */}
        <div className="relative flex justify-center px-5 pb-5 pt-2">
          <div
            className={`relative h-36 w-36 overflow-hidden rounded-2xl border-2 bg-[#F3F6FF] sm:h-40 sm:w-40 ${
              badgeTemplate === 'halftone-blue'
                ? 'border-[#3B66F5]'
                : 'border-[#DCE5FE]'
            }`}
          >
            {photoDataUrl ? (
              <img
                src={photoDataUrl}
                alt={`${name} portrait photograph`}
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center px-2 text-center">
                <Camera className="h-5 w-5 text-[#3B66F5]" aria-hidden="true" />
                <span className="mt-1.5 text-[10px] font-bold text-[#111216]/70 uppercase">
                  Portrait Photo
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Full-Width Electric Blue Role Banner */}
        <div
          className="relative w-full py-2.5 text-center text-white"
          style={{
            background:
              badgeTemplate === 'frost-lavender'
                ? 'linear-gradient(90deg, #2751E2 0%, #3B66F5 55%, #5D84F8 100%)'
                : 'linear-gradient(90deg, #264EDB 0%, #3B66F5 50%, #264EDB 100%)',
          }}
        >
          <span className="font-display text-2xl font-extrabold tracking-wide uppercase sm:text-3xl">
            {bannerLabel}
          </span>
        </div>

        {/* Participant Name, Designation, Socials & Bottom-Right QR */}
        <div className="relative px-5 pb-4 pt-5 text-center">
          <h3
            className={`font-display text-2xl font-extrabold uppercase tracking-tight leading-tight break-words ${
              isPlaceholderName ? 'text-[#94A3B8]' : 'text-[#111216]'
            }`}
          >
            {name}
          </h3>
          <p className="mt-1 font-mono text-[10px] font-bold tracking-wider text-[#3B66F5] uppercase">
            {designation}
          </p>

          {(linkedin || instagram) && (
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] font-semibold text-[#334155]">
              {linkedin && (
                <span className="inline-flex items-center gap-1">
                  <BriefcaseBusiness className="h-3 w-3 text-[#3B66F5]" aria-hidden="true" />
                  <span className="max-w-[140px] truncate">{linkedin}</span>
                </span>
              )}
              {instagram && (
                <span className="inline-flex items-center gap-1">
                  <Camera className="h-3 w-3 text-[#3B66F5]" aria-hidden="true" />
                  <span>{instagram}</span>
                </span>
              )}
            </div>
          )}

          <div className="mt-5 flex items-end justify-between gap-3 text-left">
            <div className="font-mono text-[9.5px] leading-snug text-[#475569]">
              <p className="font-bold text-[#111216]">IN-PERSON · BHOPAL, INDIA</p>
              <p>globalai.community/e/rvsvjehe</p>
            </div>
            <a
              href={EVENT_INFO.urls.eventPage}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Official event page QR code"
              className="shrink-0 rounded-xl border border-[#DCE5FE] bg-white p-1"
            >
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="QR code linking to official Ignite //localhost Bhopal event page"
                  className="block h-14 w-14"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center bg-[#F3F6FF] font-mono text-[9px] text-[#475569]">
                  QR
                </div>
              )}
            </a>
          </div>
        </div>

        {/* Crisp Light-Blue & Ink Event Details Dock */}
        <div className="relative mx-4 mb-3 flex items-center justify-between gap-3 rounded-2xl bg-[#111216] p-4 text-white">
          <div className="min-w-0 leading-snug">
            <p className="font-mono text-[9px] font-bold tracking-wider text-[#A5B8FC] uppercase">
              Sunday · 17 January 2027
            </p>
            <p className="mt-0.5 font-display text-sm font-extrabold tabular-nums">
              12:00 PM – 4:00 PM IST
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-[#DCE5FE]">
              Sheryians HQ · Indrapuri, Bhopal
            </p>
          </div>

          <div className="shrink-0 rounded-xl bg-[#3B66F5] px-3 py-2 text-center text-white">
            <span className="block font-display text-lg font-extrabold leading-none">
              17
            </span>
            <span className="mt-0.5 block font-mono text-[8px] font-bold uppercase">
              JAN 2027
            </span>
          </div>
        </div>

        {/* Bottom Attribution Strip */}
        <div className="relative border-t border-[#E6ECFC] bg-[#F7F9FF] px-4 py-2.5 text-center text-[9.5px] font-bold text-[#111216]">
          Knowvy Technologies · Global AI Community · Partner: Microsoft
        </div>
      </div>
    );
  },
);



