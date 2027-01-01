import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Camera as Instagram,
  BriefcaseBusiness as Linkedin,
  MessageSquare,
  PlayCircle as Youtube,
} from 'lucide-react';
import {
  EVENT_INFO,
  GLOBAL_AI_SOCIALS,
  KNOWVY_SOCIALS,
  SocialLink,
} from '../data-ignite/eventData';

function PlatformIcon({ platform }: { platform: SocialLink['platform'] }) {
  switch (platform) {
    case 'Instagram':
      return <Instagram className="h-4 w-4 text-[#3B66F5]" aria-hidden="true" />;
    case 'LinkedIn':
      return <Linkedin className="h-4 w-4 text-[#3B66F5]" aria-hidden="true" />;
    case 'YouTube':
      return <Youtube className="h-4 w-4 text-[#3B66F5]" aria-hidden="true" />;
    case 'Discord':
      return <MessageSquare className="h-4 w-4 text-[#3B66F5]" aria-hidden="true" />;
    case 'X':
      return (
        <span
          aria-hidden="true"
          className="inline-flex h-4 w-4 items-center justify-center font-mono text-xs font-bold text-[#3B66F5]"
        >
          X
        </span>
      );
  }
}

export function SocialAndContact() {
  return (
    <section
      id="contact"
      className="scroll-mt-24 border-b border-[#111216]/8 bg-gradient-to-b from-[#FFFFFF] to-[#EEF3FF] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs font-semibold tracking-wider text-[#3B66F5] uppercase">
              Community &amp; Contact
            </p>
            <h2
              className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-[#111216] sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              Global AI Community &amp; Knowvy Technologies
            </h2>
          </div>

          <a
            href={EVENT_INFO.urls.eventPage}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-full border border-[#111216]/12 bg-white px-5 py-2 text-xs font-bold text-[#111216] shadow-sm transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5] whitespace-nowrap"
          >
            <span>Official Event Hub</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Global AI Community */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-[28px] border border-[#111216]/8 bg-white p-4 min-[375px]:p-6 shadow-[0_24px_60px_-24px_rgba(23,37,84,0.1)] sm:p-8"
          >
            <div className="border-b border-[#111216]/8 pb-4">
              <p className="font-mono text-xs font-semibold tracking-wider text-[#3B66F5] uppercase">
                Global Initiative
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-[#111216]">
                Global AI Community
              </h3>
            </div>

            <ul className="divide-y divide-[#111216]/8">
              {GLOBAL_AI_SOCIALS.map((social) => (
                <li key={social.url}>
                  <a
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex min-h-[50px] items-center justify-between gap-4 py-3 text-sm transition-colors hover:text-[#3B66F5]"
                  >
                    <span className="flex shrink-0 items-center gap-3 font-semibold text-[#111216] group-hover:text-[#3B66F5]">
                      <PlatformIcon platform={social.platform} />
                      <span>{social.platform}</span>
                    </span>
                    <span className="flex min-w-0 items-center gap-2 font-mono text-xs text-[#111216]/70 group-hover:text-[#3B66F5]">
                      <span className="truncate">{social.handle}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Knowvy Technologies */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col justify-between rounded-[28px] border border-[#111216]/8 bg-white p-4 min-[375px]:p-6 shadow-[0_24px_60px_-24px_rgba(23,37,84,0.1)] sm:p-8"
          >
            <div>
              <div className="border-b border-[#111216]/8 pb-4">
                <p className="font-mono text-xs font-semibold tracking-wider text-[#3B66F5] uppercase">
                  Local Organiser · Bhopal
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-[#111216]">
                  Knowvy Technologies
                </h3>
              </div>

              <ul className="divide-y divide-[#111216]/8">
                {KNOWVY_SOCIALS.map((social) => (
                  <li key={social.url}>
                    <a
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex min-h-[50px] items-center justify-between gap-4 py-3 text-sm transition-colors hover:text-[#3B66F5]"
                    >
                      <span className="flex shrink-0 items-center gap-3 font-semibold text-[#111216] group-hover:text-[#3B66F5]">
                        <PlatformIcon platform={social.platform} />
                        <span>{social.platform}</span>
                      </span>
                      <span className="flex min-w-0 items-center gap-2 font-mono text-xs text-[#111216]/70 group-hover:text-[#3B66F5]">
                        <span className="truncate">{social.handle}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <p className="mt-6 rounded-2xl bg-[#F4F7FF] px-4 py-3 text-xs leading-relaxed text-[#111216]/75">
              For official registration updates and speaker portal access, visit{' '}
              <a
                href={EVENT_INFO.urls.eventPage}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#3B66F5] underline underline-offset-4 hover:text-[#111216]"
              >
                globalai.community/e/rvsvjehe
              </a>
              .
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
