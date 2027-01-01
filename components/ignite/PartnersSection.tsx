import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { EVENT_PARTNERS } from '../data-ignite/eventData';
import { VisualForgeSymbol } from './VisualForgeSymbol';

export function PartnersSection() {
  return (
    <section
      id="partners"
      aria-labelledby="partners-heading"
      className="relative scroll-mt-24 overflow-hidden border-b border-[#111216]/8 bg-gradient-to-b from-[#FFFFFF] via-[#F9FAFF] to-[#FFFFFF] py-20 sm:py-28"
    >
      {/* Subtle Three.js-inspired halftone atmosphere */}
      <div
        aria-hidden="true"
        className="halftone-dots-fallback pointer-events-none absolute -right-12 top-10 h-56 w-56 opacity-20"
      />
      <div
        aria-hidden="true"
        className="halftone-dots-fallback pointer-events-none absolute -bottom-10 -left-12 h-56 w-56 opacity-15"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl"
        >
          <p className="font-mono text-xs font-semibold tracking-wider text-[#3B66F5] uppercase">
            Collaborators · Bhopal 2027
          </p>
          <h2
            id="partners-heading"
            className="mt-3 font-display text-3xl font-extrabold tracking-[-0.03em] text-[#111216] sm:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            BUILT TOGETHER.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#111216]/72 sm:text-lg">
            Powered by communities, creative teams and technology partners.
          </p>
        </motion.div>

        {/* Single Unified Equal-Weight Partner Grid: 4 cols desktop, 2 cols mobile */}
        <div className="mt-12 grid grid-cols-2 gap-2.5 min-[375px]:gap-3.5 sm:gap-6 lg:grid-cols-4">
          {EVENT_PARTNERS.map((partner, idx) => (
            <motion.a
              key={partner.id}
              href={partner.url}
              target="_blank"
              rel="noopener noreferrer"
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.35,
                delay: idx * 0.05,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="group flex flex-col justify-between rounded-[20px] min-[375px]:rounded-[24px] border border-[#111216]/10 bg-white p-3.5 min-[375px]:p-4 shadow-[0_18px_45px_-26px_rgba(23,37,84,0.12)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#3B66F5]/40 hover:shadow-[0_24px_55px_-22px_rgba(59,102,245,0.18)] sm:rounded-[28px] sm:p-6"
            >
              {/* Top Row: Partner Category & Subtle External Affordance */}
              <div className="flex items-start justify-between gap-1.5 min-[375px]:gap-2">
                <p className="min-w-0 font-mono text-[9px] min-[375px]:text-[10px] font-bold leading-tight tracking-wider text-[#3B66F5] uppercase sm:text-[11px]">
                  {partner.category}
                </p>
                <span
                  aria-hidden="true"
                  className="inline-flex h-6 w-6 min-[375px]:h-7 min-[375px]:w-7 shrink-0 items-center justify-center rounded-full border border-[#111216]/10 bg-[#FAFBFD] text-[#111216]/70 transition-colors group-hover:border-[#3B66F5] group-hover:text-[#3B66F5] sm:h-8 sm:w-8"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>

              {/* Uniform Logo Container: Identical dimensions across all 4 partners */}
              <div
                className={`my-3.5 min-[375px]:my-5 flex h-20 min-[375px]:h-24 w-full items-center justify-center overflow-hidden rounded-2xl p-3 min-[375px]:p-3.5 transition-transform duration-300 group-hover:scale-[1.02] sm:my-6 sm:h-28 sm:p-5 ${
                  partner.surface === 'dark'
                    ? 'bg-black'
                    : 'border border-[#111216]/8 bg-white'
                }`}
              >
                {partner.symbolCrop ? (
                  <VisualForgeSymbol
                    src={partner.logoSrc}
                    alt={partner.logoAlt}
                    className="h-14 w-14 min-[375px]:h-16 min-[375px]:w-16 sm:h-20 sm:w-20"
                  />
                ) : (
                  <img
                    src={partner.logoSrc}
                    alt={partner.logoAlt}
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain"
                  />
                )}
              </div>

              {/* Partner Organisation Title */}
              <div className="border-t border-[#111216]/8 pt-3 min-[375px]:pt-3.5 sm:pt-4">
                <h3 className="font-display text-xs min-[375px]:text-sm font-bold leading-snug tracking-tight text-[#111216] sm:text-lg">
                  {partner.name}
                </h3>
              </div>
            </motion.a>
          ))}
        </div>
      </div>
    </section>
  );
}
