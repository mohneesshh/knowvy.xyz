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
          <div className="text-center leading-tight">
            <p className="font-display text-[13px] min-[375px]:text-[15px] font-extrabold tracking-tight text-[#111216]">
              Microsoft Ignite{' '}
              <span className="font-mono font-bold text-[#3B66F5]">{'//localhost'}</span>{' '}
              Bhopal
            </p>
            <p className="mt-0.5 font-mono text-[10px] font-bold tracking-[0.22em] text-[#3B66F5] uppercase">
              2027
            </p>
          </div>
        </div>

        {/* Participant Portrait Photo */}
        <div className="relative flex justify-center px-5 pb-5 pt-2">
          <div
            className={`relative h-36 w-36 overflow-hidden rounded-2xl border-2 bg-[#F3F6FF] sm:h-40 sm:w-40 ${badgeTemplate === 'halftone-blue'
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
            className={`font-display text-2xl font-extrabold uppercase tracking-tight leading-tight break-words ${isPlaceholderName ? 'text-[#94A3B8]' : 'text-[#111216]'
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
            <div className="flex min-w-0 flex-1 flex-col gap-0.5 font-mono text-[9px] min-[375px]:text-[9.5px] leading-[1.35] text-[#475569]">
              <p className="whitespace-nowrap font-bold text-[#111216]">
                IN-PERSON · BHOPAL, INDIA
              </p>
              <p className="whitespace-nowrap">linktr.ee/knowvy</p>
            </div>
            <a
              href={EVENT_INFO.urls.knowvyLinktree}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Knowvy Technologies Linktree QR code"
              className="shrink-0 rounded-xl border border-[#DCE5FE] bg-white p-1"
            >
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="QR code linking to linktr.ee/knowvy"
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
        <div className="relative mx-4 mb-3 flex items-center justify-between gap-2.5 rounded-2xl bg-[#111216] px-3.5 py-3.5 text-white sm:gap-3 sm:p-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1 leading-[1.3]">
            <p className="whitespace-nowrap font-mono text-[8.5px] min-[375px]:text-[9px] font-bold tracking-wider text-[#A5B8FC] uppercase">
              Sunday · 17 January 2027
            </p>
            <p className="whitespace-nowrap font-display text-[12.5px] min-[375px]:text-[13.5px] font-extrabold tabular-nums">
              12:00 PM – 4:00 PM IST
            </p>
            <p className="whitespace-nowrap text-[10.5px] min-[375px]:text-[11px] font-semibold text-[#DCE5FE]">
              Sheryians HQ, Bhopal
            </p>
          </div>

          <div className="shrink-0 rounded-xl bg-[#3B66F5] px-2.5 py-2 text-center text-white sm:px-3">
            <span className="block font-display text-lg font-extrabold leading-none">
              17
            </span>
            <span className="mt-1 block whitespace-nowrap font-mono text-[8px] font-bold leading-none uppercase">
              JAN 2027
            </span>
          </div>
        </div>

        {/* Bottom Partner Logos Strip */}
        <div className="relative flex items-center justify-center gap-2 min-[375px]:gap-3 border-t border-[#E6ECFC] bg-[#F7F9FF] px-3 py-3 sm:px-4">
          <img
            src="/assets/kn-logo.png"
            alt="Knowvy Technologies"
            className="h-5 min-[375px]:h-6 w-auto shrink-0 object-contain"
          />
          <span className="h-4 min-[375px]:h-5 w-px shrink-0 bg-[#CBD5E1]" aria-hidden="true" />
          <img
            src="/assets/global-ai-community-logo.svg"
            alt="Global AI Community"
            className="h-[18px] min-[375px]:h-[22px] w-auto shrink-0 object-contain"
          />
          <span className="h-4 min-[375px]:h-5 w-px shrink-0 bg-[#CBD5E1]" aria-hidden="true" />
          <img
            src="/assets/sheryians-logo-dark.png"
            alt="Sheryians Coding School"
            className="h-[18px] min-[375px]:h-[22px] w-auto shrink-0 object-contain"
          />
        </div>
      </div>
    );
  },
);



