import { useRef, useState, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, ChevronDown, Megaphone, MessageCircle, Tag, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AnnouncementSettings, HomepageEntry, SupportSettings } from '../../types/homepage';
import type { Book } from '../../types';
import { bookPath } from '../../utils/formatters';

const bodyText = 'whitespace-pre-line break-words text-sm leading-relaxed text-slate-600 dark:text-slate-300';
const action = 'inline-flex w-fit items-center gap-1.5 text-sm font-bold text-blue-700 hover:underline dark:text-cyan-300';

function ContentLink({ to, children, className = action }: { to: string; children: ReactNode; className?: string }) {
  return to.startsWith('/')
    ? <Link to={to} className={className}>{children}</Link>
    : <a href={to} className={className} rel="noopener noreferrer">{children}</a>;
}

export function AnnouncementBar({ announcement }: { announcement: AnnouncementSettings }) {
  if (!announcement.enabled || !announcement.text) return null;
  return (
    <aside aria-label="Announcement" className="border-b border-cyan-300/20 bg-slate-900 text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2.5 px-4 py-2.5 text-center text-sm sm:px-6">
        <Megaphone size={16} aria-hidden="true" className="shrink-0 text-cyan-300" />
        {announcement.link ? <ContentLink to={announcement.link} className="flex min-w-0 items-center gap-1.5 font-semibold hover:underline">
          <span className="min-w-0 break-words">{announcement.text}</span><ArrowUpRight size={15} className="shrink-0" aria-hidden="true" />
        </ContentLink> : <p className="min-w-0 break-words font-semibold">{announcement.text}</p>}
      </div>
    </aside>
  );
}

function Heading({ id, eyebrow, children }: { id: string; eyebrow: string; children: ReactNode }) {
  return <div className="space-y-1">
    <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700 dark:text-cyan-300">{eyebrow}</p>
    <h2 id={id} className="text-2xl sm:text-3xl font-extrabold tracking-tight">{children}</h2>
  </div>;
}

export function OffersSection({ offers, books }: { offers: HomepageEntry[]; books: Book[] }) {
  if (!offers.length) return null;
  const catalogue = new Map(books.map((book) => [book.id, book]));
  return (
    <section aria-labelledby="homepage-offers" className="space-y-5">
      <Heading eyebrow="From the bookstore" id="homepage-offers">Offers &amp; Promotions</Heading>
      <div className="grid gap-4 md:grid-cols-2">
        {offers.map((offer) => {
          const book = catalogue.get(offer.bookId);
          return <article key={offer.id} className="relative overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 p-5 text-white sm:p-7">
            <div aria-hidden="true" className="absolute inset-y-0 right-0 w-2/3 bg-gradient-to-bl from-blue-800/70 via-blue-950/20 to-transparent" />
            <div className="relative space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-300/15 px-2.5 py-1 text-xs font-semibold text-cyan-100"><Tag size={13} /> Store offer</span>
              <h3 className="break-words text-xl font-bold">{offer.title}</h3>
              <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-200">{offer.description}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {offer.link && <ContentLink to={offer.link} className="inline-flex items-center gap-1.5 text-sm font-bold text-cyan-200 hover:underline">Offer details <ArrowUpRight size={14} /></ContentLink>}
                {book && <Link to={bookPath(book.id)} className="inline-flex items-center gap-1.5 text-sm font-bold text-cyan-200 hover:underline">View book <ArrowRight size={14} /><span className="sr-only">: {book.title}</span></Link>}
              </div>
            </div>
          </article>;
        })}
      </div>
    </section>
  );
}

const noticeDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export function NoticeBoard({ notices }: { notices: HomepageEntry[] }) {
  if (!notices.length) return null;
  return (
    <section aria-labelledby="homepage-notices" className="grid gap-5 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-8 lg:grid-cols-[1fr_2fr] lg:gap-10">
      <div className="space-y-2">
        <Heading eyebrow="Store updates" id="homepage-notices">Notice Board</Heading>
        <p className={bodyText}>The latest news from T7 Library.</p>
      </div>
      <ul className="divide-y divide-slate-200 dark:divide-slate-800">
        {notices.map((notice) => <li key={notice.id} className="space-y-2 py-4 first:pt-0 last:pb-0">
          {notice.displayDate && <time dateTime={notice.displayDate} className="text-xs font-semibold text-slate-500 dark:text-slate-400">{noticeDate.format(new Date(notice.displayDate))}</time>}
          <h3 className="break-words text-lg font-bold">{notice.title}</h3>
          <p className={bodyText}>{notice.description}</p>
          {notice.link && <ContentLink to={notice.link}>Read more <ArrowUpRight size={14} /><span className="sr-only">: {notice.title}</span></ContentLink>}
        </li>)}
      </ul>
    </section>
  );
}

export function FaqAccordion({ entries }: { entries: HomepageEntry[] }) {
  return <div className="space-y-2.5">
    {entries.map((entry) => <details key={entry.id} className="group rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 p-4 text-sm font-bold [&::-webkit-details-marker]:hidden sm:text-base">
        <span className="min-w-0 break-words">{entry.title}</span>
        <ChevronDown size={18} className="shrink-0 text-blue-700 motion-safe:transition-transform group-open:rotate-180 dark:text-cyan-300" aria-hidden="true" />
      </summary>
      <p className={`${bodyText} px-4 pb-4`}>{entry.description}</p>
    </details>)}
  </div>;
}

export function HomepageFaq({ entries }: { entries: HomepageEntry[] }) {
  if (!entries.length) return null;
  return <section aria-labelledby="homepage-faq" className="grid gap-5 lg:grid-cols-[1fr_2fr] lg:gap-10">
    <div className="space-y-3">
      <Heading eyebrow="Good to know" id="homepage-faq">Frequently Asked Questions</Heading>
      <Link to="/faq" className={action}>View all FAQs <ArrowRight size={14} /></Link>
    </div>
    <FaqAccordion entries={entries} />
  </section>;
}

export function SupportLinks({ support }: { support: SupportSettings }) {
  return <div className="flex flex-wrap gap-2.5">
    {support.whatsapp && <ContentLink to={support.whatsapp} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800">WhatsApp <ArrowUpRight size={15} /></ContentLink>}
    {support.facebook && <ContentLink to={support.facebook} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800">Facebook <ArrowUpRight size={15} /></ContentLink>}
  </div>;
}

export function HomepageSupport({ support }: { support: SupportSettings }) {
  if (!support.whatsapp && !support.facebook) return null;
  return <section aria-labelledby="homepage-support" className="flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
    <div className="space-y-2">
      <Heading eyebrow="Here to help" id="homepage-support">Customer Support</Heading>
      <p className={bodyText}>Need help with an order or finding the right book? Get in touch.</p>
    </div>
    <SupportLinks support={support} />
  </section>;
}

export function FloatingSupport({ support }: { support: SupportSettings }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  if (!support.whatsapp && !support.facebook) return null;
  return <aside className="fixed bottom-4 right-4 z-30 flex max-w-[calc(100%-2rem)] flex-col items-end gap-2.5 sm:bottom-6 sm:right-6"
    onKeyDown={(event) => { if (event.key === 'Escape' && open) { setOpen(false); trigger.current?.focus(); } }}>
    <button type="button" ref={trigger} aria-expanded={open} aria-controls="floating-support-links" onClick={() => setOpen(!open)}
      className="order-2 inline-flex min-h-12 items-center gap-2 rounded-full bg-blue-700 px-4 text-sm font-bold text-white shadow-lg hover:bg-blue-800">
      {open ? <X size={18} aria-hidden="true" /> : <MessageCircle size={18} aria-hidden="true" />} Support
    </button>
    <div id="floating-support-links" hidden={!open} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-900">
      <p className="mb-3 text-sm font-bold">How can we help?</p>
      <SupportLinks support={support} />
    </div>
  </aside>;
}
