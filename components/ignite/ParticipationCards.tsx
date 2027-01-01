import { motion } from 'framer-motion';
import { ArrowUpRight, Mic, Ticket } from 'lucide-react';
import { EVENT_INFO } from '../data-ignite/eventData';
import { MagneticWrap } from './MagneticButton';

export function ParticipationCards() {
  return (
    <section
      id="register"
      aria-labelledby="participation-heading"
      className="relative scroll-mt-24 border-b border-[#111216]/8 bg-gradient-to-b from-[#EEF3FF] to-[#FFFFFF] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold tracking-wider text-[#3B66F5] uppercase">
            Registration &amp; Call for Speakers
          </p>
          <h2
            id="participation-heading"
            className="mt-3 font-display text-3xl font-bold tracking-[-0.03em] text-[#111216] sm:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            Join Bhopal 2027 in person or take the stage
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
          {/* Card 1: Register for the Event */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex flex-col justify-between overflow-hidden rounded-[28px] border border-[#111216]/8 bg-gradient-to-br from-[#FFFFFF] via-[#F7F9FF] to-[#E7EEFE] p-5 min-[375px]:p-8 shadow-[0_24px_60px_-24px_rgba(23,37,84,0.12)] sm:p-10"
          >
            <div
              aria-hidden="true"
              className="halftone-dots-fallback pointer-events-none absolute -right-6 -top-6 h-40 w-40 opacity-20"
            />

            <div className="relative">
              <div className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold tracking-wide text-[#3B66F5] shadow-sm">
                <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Attendees</span>
              </div>
              <h3 className="mt-5 font-display text-2xl font-bold tracking-[-0.025em] text-[#111216] sm:text-3xl">
                Register for the Event
              </h3>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#111216]/75 sm:text-base">
                Reserve your in-person seat for IGNITE //localhost – Bhopal 2027
                on Sunday, 17 January 2027 (12:00 PM – 4:00 PM IST) at Sheryians HQ.
              </p>
            </div>

            <div className="relative mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#111216]/8 pt-5">
              <span className="min-w-0 font-mono text-xs text-[#111216]/65 break-all sm:break-normal">
                globalai.community/e/rvsvjehe/register
              </span>
              <MagneticWrap strength={0.16}>
                <a
                  href={EVENT_INFO.urls.register}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#111216] px-6 py-3 text-xs font-bold tracking-wide text-white transition-colors hover:bg-[#3B66F5] whitespace-nowrap"
                >
                  <span>Register Now</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </MagneticWrap>
            </div>
          </motion.div>

          {/* Card 2: Apply as a Speaker */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex flex-col justify-between overflow-hidden rounded-[28px] border border-[#111216]/8 bg-white p-5 min-[375px]:p-8 shadow-[0_24px_60px_-24px_rgba(23,37,84,0.12)] sm:p-10"
          >
            <div
              aria-hidden="true"
              className="halftone-dots-fallback pointer-events-none absolute -bottom-6 -right-6 h-40 w-40 opacity-15"
            />

            <div className="relative">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF3FF] px-3.5 py-1.5 text-xs font-bold tracking-wide text-[#111216]">
                <Mic className="h-3.5 w-3.5 text-[#3B66F5]" aria-hidden="true" />
                <span>Call for Speakers</span>
              </div>
              <h3 className="mt-5 font-display text-2xl font-bold tracking-[-0.025em] text-[#111216] sm:text-3xl">
                Apply as a Speaker
              </h3>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#111216]/75 sm:text-base">
                Submit your speaker proposal via the official Global AI Community
                Call for Speakers portal for the Bhopal edition.
              </p>
            </div>

            <div className="relative mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#111216]/8 pt-5">
              <span className="min-w-0 font-mono text-xs text-[#111216]/65 break-all sm:break-normal">
                globalai.community/e/rvsvjehe/call-for-speakers
              </span>
              <MagneticWrap strength={0.16}>
                <a
                  href={EVENT_INFO.urls.callForSpeakers}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#111216]/15 bg-white px-6 py-3 text-xs font-bold tracking-wide text-[#111216] transition-colors hover:border-[#3B66F5] hover:bg-[#3B66F5] hover:text-white whitespace-nowrap"
                >
                  <span>Apply as Speaker</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </MagneticWrap>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

