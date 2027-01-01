import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, CalendarCheck2, Clock, Compass, MapPin, Users } from 'lucide-react';
import { EVENT_INFO } from '../data-ignite/eventData';
import { MagneticWrap } from './MagneticButton';

interface CalendarDay {
  dayNum: number;
  weekday: string;
  isEventDay: boolean;
}

const WEEK_DAYS: readonly CalendarDay[] = [
  { dayNum: 14, weekday: 'Thu', isEventDay: false },
  { dayNum: 15, weekday: 'Fri', isEventDay: false },
  { dayNum: 16, weekday: 'Sat', isEventDay: false },
  { dayNum: 17, weekday: 'Sun', isEventDay: true },
  { dayNum: 18, weekday: 'Mon', isEventDay: false },
  { dayNum: 19, weekday: 'Tue', isEventDay: false },
  { dayNum: 20, weekday: 'Wed', isEventDay: false },
];

export function EventDetails() {
  const [activeTab, setActiveTab] = useState<'schedule' | 'venue'>('schedule');
  const [selectedDay, setSelectedDay] = useState<number>(17);

  return (
    <section
      id="details"
      className="relative scroll-mt-24 border-b border-[#111216]/8 bg-gradient-to-b from-[#EEF3FF] via-[#F7F9FF] to-[#FFFFFF] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left: Clean White Single-Elevation Calendar & Venue Module */}
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-[28px] border border-[#111216]/8 bg-white p-4 min-[375px]:p-6 shadow-[0_24px_60px_-24px_rgba(23,37,84,0.14)] sm:p-7">
              {/* Top Pill Tabs + Maps Compass */}
              <div className="flex items-center justify-between gap-2 min-[375px]:gap-3">
                <div
                  role="tablist"
                  aria-label="Event calendar panel views"
                  className="inline-flex rounded-full bg-[#EEF3FF] p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'schedule'}
                    onClick={() => setActiveTab('schedule')}
                    className={`min-h-[40px] rounded-full px-3 min-[375px]:px-4 py-1.5 text-xs font-bold tracking-wide transition-colors whitespace-nowrap ${
                      activeTab === 'schedule'
                        ? 'bg-[#111216] text-white'
                        : 'text-[#111216]/70 hover:text-[#111216]'
                    }`}
                  >
                    Schedule
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'venue'}
                    onClick={() => setActiveTab('venue')}
                    className={`min-h-[40px] rounded-full px-3 min-[375px]:px-4 py-1.5 text-xs font-bold tracking-wide transition-colors whitespace-nowrap ${
                      activeTab === 'venue'
                        ? 'bg-[#111216] text-white'
                        : 'text-[#111216]/70 hover:text-[#111216]'
                    }`}
                  >
                    Venue &amp; Entry
                  </button>
                </div>

                <a
                  href={EVENT_INFO.urls.googleMaps}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open Sheryians HQ in Google Maps"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#111216]/10 bg-[#F7F9FF] text-[#111216] transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5]"
                >
                  <Compass className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>

              {activeTab === 'schedule' ? (
                <div className="mt-7">
                  {/* Monumental Date Header */}
                  <div className="flex items-baseline justify-between gap-4">
                    <div>
                      <p className="font-mono text-[11px] font-semibold tracking-wider text-[#3B66F5] uppercase">
                        Sunday · Bhopal, India
                      </p>
                      <p className="mt-1 font-display text-4xl font-bold tracking-[-0.03em] text-[#111216] sm:text-5xl">
                        January
                      </p>
                    </div>

                    <AnimatePresence mode="wait">
                      <motion.span
                        key={selectedDay}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="font-display text-5xl font-extrabold tracking-tight text-[#111216] tabular-nums sm:text-6xl"
                      >
                        {selectedDay}
                      </motion.span>
                    </AnimatePresence>
                  </div>

                  {/* 7-Day Interactive Strip */}
                  <div className="mt-6 rounded-2xl bg-[#F4F7FF] p-2 min-[375px]:p-3">
                    <div className="grid grid-cols-7 items-center gap-0.5 min-[375px]:gap-1 text-center">
                      {WEEK_DAYS.map((day) => {
                        const isSelected = selectedDay === day.dayNum;
                        return (
                          <button
                            key={day.dayNum}
                            type="button"
                            onClick={() => setSelectedDay(day.dayNum)}
                            aria-pressed={isSelected}
                            className="group flex min-h-[44px] flex-col items-center justify-center gap-1 py-1 focus-visible:rounded-lg"
                          >
                            <span
                              className={`text-[10px] min-[375px]:text-[11px] font-medium transition-colors ${
                                isSelected
                                  ? 'font-bold text-[#111216]'
                                  : 'text-[#111216]/60 group-hover:text-[#111216]'
                              }`}
                            >
                              {day.weekday}
                            </span>
                            <span
                              className={`flex h-8 w-8 min-[375px]:h-9 min-[375px]:w-9 items-center justify-center rounded-full font-display text-xs min-[375px]:text-sm font-bold tabular-nums transition-all ${
                                isSelected
                                  ? 'bg-[#3B66F5] text-white shadow-[0_8px_18px_-6px_rgba(59,102,245,0.65)]'
                                  : day.isEventDay
                                    ? 'border border-[#3B66F5]/55 bg-white text-[#3B66F5]'
                                    : 'text-[#111216]/80 group-hover:bg-white group-hover:text-[#3B66F5]'
                              }`}
                            >
                              {day.dayNum}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Active Day Readout */}
                  <div className="mt-5 rounded-2xl border border-[#111216]/8 bg-[#FAFBFD] p-4">
                    {selectedDay === 17 ? (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold tracking-wider text-[#3B66F5] uppercase">
                            IGNITE //localhost – Bhopal
                          </span>
                          <span className="rounded-full bg-[#EEF3FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#111216]">
                            In-person
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-semibold text-[#111216]">
                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                            <Clock className="h-4 w-4 text-[#3B66F5]" aria-hidden="true" />
                            12:00 PM – 4:00 PM IST
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-4 w-4 text-[#3B66F5]" aria-hidden="true" />
                            Sheryians HQ
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs font-medium text-[#111216]/80">
                          No sessions on {selectedDay} Jan. Event takes place on Sunday, 17 January 2027.
                        </p>
                        <button
                          type="button"
                          onClick={() => setSelectedDay(17)}
                          className="rounded-full bg-[#3B66F5] px-4 py-1.5 text-[11px] font-bold tracking-wide text-white transition-colors hover:bg-[#111216] whitespace-nowrap"
                        >
                          Jump to 17 Jan
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  <div className="rounded-2xl bg-[#F4F7FF] p-5">
                    <p className="font-mono text-[11px] font-semibold tracking-wider text-[#3B66F5] uppercase">
                      Venue Location · Bhopal, India
                    </p>
                    <p className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#111216]">
                      {EVENT_INFO.venue}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[#111216]/80">
                      {EVENT_INFO.address}
                    </p>
                    <p className="mt-2.5 font-mono text-xs text-[#111216]/65 tabular-nums">
                      23.4839759Â° N, 77.3928507Â° E · In-person
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#111216]/8 bg-[#FAFBFD] p-5">
                    <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#111216] uppercase">
                      <Users className="h-4 w-4 text-[#3B66F5]" aria-hidden="true" />
                      <span>Registration Eligibility</span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#111216]/80">
                      {EVENT_INFO.eligibility}
                    </p>
                  </div>
                </div>
              )}

              {/* Bottom Strip */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#111216]/8 pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111216]/75">
                  <CalendarCheck2 className="h-3.5 w-3.5 text-[#3B66F5]" aria-hidden="true" />
                  <span>2027 · Bhopal Regional Edition</span>
                </span>

                <a
                  href={EVENT_INFO.urls.googleMaps}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1 text-xs font-bold text-[#3B66F5] transition-colors hover:text-[#111216] whitespace-nowrap"
                >
                  <span>Directions</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Right: Editorial Details & Factual Event Overview */}
          <div className="lg:col-span-7">
            <p className="font-mono text-xs font-semibold tracking-wider text-[#3B66F5] uppercase">
              Event Details &amp; Initiative
            </p>
            <h2
              className="mt-3 font-display text-3xl font-bold tracking-[-0.03em] text-[#111216] sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              Sunday, 17 January 2027 in Bhopal.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-[#111216]/80">
              <strong className="font-semibold text-[#111216]">
                IGNITE //localhost – Bhopal 2027
              </strong>{' '}
              is an in-person Global AI Community gathering hosted locally by{' '}
              <strong className="font-semibold text-[#111216]">
                Knowvy Technologies
              </strong>{' '}
              with{' '}
              <strong className="font-semibold text-[#111216]">
                Microsoft
              </strong>{' '}
              as Global Partner.
            </p>

            <div className="mt-8 divide-y divide-[#111216]/10 border-y border-[#111216]/10">
              <div className="flex flex-col justify-between gap-1 py-4 sm:flex-row sm:items-center">
                <span className="font-mono text-xs font-semibold tracking-wider text-[#111216]/60 uppercase">
                  Date &amp; Time
                </span>
                <span className="font-display text-base font-bold text-[#111216] tabular-nums">
                  {EVENT_INFO.date} · {EVENT_INFO.time}
                </span>
              </div>

              <div className="flex flex-col justify-between gap-1 py-4 sm:flex-row sm:items-center">
                <span className="font-mono text-xs font-semibold tracking-wider text-[#111216]/60 uppercase">
                  Venue &amp; Format
                </span>
                <span className="font-display text-base font-bold text-[#111216]">
                  {EVENT_INFO.venue}, Bhopal · {EVENT_INFO.format}
                </span>
              </div>

              <div className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-start">
                <span className="shrink-0 font-mono text-xs font-semibold tracking-wider text-[#111216]/60 uppercase">
                  Address
                </span>
                <span className="max-w-md text-sm font-medium text-[#111216]/80 sm:text-right">
                  {EVENT_INFO.address}
                </span>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <MagneticWrap strength={0.18}>
                <a
                  href={EVENT_INFO.urls.googleMaps}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#111216] px-6 py-3 text-xs font-bold tracking-wide text-white transition-colors hover:bg-[#3B66F5] whitespace-nowrap"
                >
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  <span>Open Google Maps</span>
                </a>
              </MagneticWrap>

              <a
                href={EVENT_INFO.urls.eventPage}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full border border-[#111216]/15 bg-white px-5 py-3 text-xs font-bold tracking-wide text-[#111216] transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5] whitespace-nowrap"
              >
                <span>Official Event Page</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

