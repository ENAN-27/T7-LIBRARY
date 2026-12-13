import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import { Bell, BookOpen, CircleHelp, Megaphone, MessageCircle, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import { fetchAllBooksAdmin } from '../../services/bookService';
import { fetchHomepageAdmin, saveHomepageContent } from '../../services/homepageService';
import type { Book } from '../../types';
import type { EntryKind, HomepageContent, HomepageEntry, HomepageEntryFields, HomepageMutation } from '../../types/homepage';

const sections = [
  { slug: 'announcement', name: 'Announcement', icon: Megaphone },
  { slug: 'notices', name: 'Notice Board', icon: Bell, kind: 'notice' },
  { slug: 'featured', name: 'Featured Books', icon: BookOpen },
  { slug: 'offers', name: 'Offers', icon: Tag, kind: 'offer' },
  { slug: 'faq', name: 'FAQ Management', icon: CircleHelp, kind: 'faq' },
  { slug: 'support', name: 'Customer Support', icon: MessageCircle }
] as const;

const input = 'w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm';
const panel = 'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-4 min-w-0';
const primary = 'rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50';
const secondary = 'rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50';
const formDefaults: HomepageEntryFields = {
  title: '', description: '', link: '', bookId: '', displayDate: null, displayOrder: 0, published: false, onHomepage: true
};

const Field = ({ name, children }: { name: string; children: ReactNode }) => (
  <label className="block space-y-1.5">
    <span className="block text-sm font-semibold">{name}</span>
    {children}
  </label>
);

const Toggle = ({ name, checked, change }: { name: string; checked: boolean; change: (value: boolean) => void }) => (
  <label className="inline-flex items-center gap-2 text-sm font-semibold">
    <input type="checkbox" checked={checked} onChange={(event) => change(event.target.checked)} className="h-4 w-4 accent-teal-700" />
    {name}
  </label>
);

type Save = (mutation: HomepageMutation) => Promise<boolean>;

export const AdminHomepagePage = () => {
  const { section } = useParams();
  const active = sections.find((item) => item.slug === section) || sections[0];
  const [content, setContent] = useState<HomepageContent | null>(null);
  const [books, setBooks] = useState<Book[] | null>(null);
  const [booksError, setBooksError] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchHomepageAdmin(controller.signal).then(setContent).catch((failure: Error) => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, [attempt]);

  const needsBooks = active.slug === 'featured' || active.slug === 'offers';
  useEffect(() => {
    if (!needsBooks) return;
    let live = true;
    fetchAllBooksAdmin().then((items) => { if (live) { setBooks(items); setBooksError(false); } })
      .catch(() => { if (live) setBooksError(true); });
    return () => { live = false; };
  }, [needsBooks, attempt]);

  const save: Save = async (mutation) => {
    setBusy(true);
    try {
      setContent(await saveHomepageContent(mutation));
      toast.success('Homepage content updated.');
      return true;
    } catch (failure) {
      toast.error(failure instanceof Error ? failure.message : 'Could not save your changes.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const retry = () => { setError(''); setBooksError(false); setAttempt(attempt + 1); };

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-teal-700 dark:text-teal-300">Storefront studio</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold">Homepage Management</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Manage what readers see without redeploying your store. Unpublished content is private.</p>
      </header>
      <nav aria-label="Homepage management sections" className="flex flex-wrap gap-2">
        {sections.map(({ slug, name, icon: Icon }) => (
          <NavLink key={slug} to={`/admin/homepage/${slug}`} aria-current={active.slug === slug ? 'page' : undefined}
            className={`inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold ${active.slug === slug ? 'bg-teal-700 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'}`}>
            <Icon size={16} aria-hidden="true" /> {name}
          </NavLink>
        ))}
      </nav>
      {error && <div role="alert" className={panel}><p>{error}</p><button type="button" className={secondary} onClick={retry}>Try again</button></div>}
      {!error && !content && <p role="status">Loading homepage content…</p>}
      {needsBooks && booksError && <div role="alert" className={panel}><p>Could not load the book catalogue.</p><button type="button" className={secondary} onClick={retry}>Try again</button></div>}
      {content && <div key={active.slug}>
        {active.slug === 'announcement' && <AnnouncementEditor initial={content.announcement} busy={busy} save={save} />}
        {active.slug === 'support' && <SupportEditor initial={content.support} busy={busy} save={save} />}
        {active.slug === 'featured' && (books ? <FeaturedEditor initial={content.featuredBookIds} books={books} busy={busy || booksError} save={save} />
          : !booksError && <p role="status">Loading published books…</p>)}
        {'kind' in active && <EntriesEditor kind={active.kind} entries={content.entries.filter((entry) => entry.kind === active.kind)} books={books || []} busy={busy} save={save} />}
      </div>}
    </div>
  );
};

function AnnouncementEditor({ initial, busy, save }: { initial: HomepageContent['announcement']; busy: boolean; save: Save }) {
  const [announcement, setAnnouncement] = useState(initial);
  return (
    <form className={panel} onSubmit={(event) => { event.preventDefault(); void save({ action: 'saveAnnouncement', announcement }); }}>
      <h2 className="text-lg font-bold">Announcement Management</h2>
      <fieldset disabled={busy} className="space-y-4">
        <Toggle name="Show announcement bar" checked={announcement.enabled} change={(enabled) => setAnnouncement({ ...announcement, enabled })} />
        <Field name="Announcement text"><textarea className={input} rows={2} required={announcement.enabled} maxLength={300}
          value={announcement.text} onChange={(event) => setAnnouncement({ ...announcement, text: event.target.value })} /></Field>
        <Field name="Link (optional)"><input className={input} placeholder="/books or https://…"
          value={announcement.link} onChange={(event) => setAnnouncement({ ...announcement, link: event.target.value })} /></Field>
        <button className={primary}>{busy ? 'Saving…' : 'Save announcement'}</button>
      </fieldset>
    </form>
  );
}

function SupportEditor({ initial, busy, save }: { initial: HomepageContent['support']; busy: boolean; save: Save }) {
  const [support, setSupport] = useState(initial);
  return (
    <form className={panel} onSubmit={(event) => { event.preventDefault(); void save({ action: 'saveSupport', support }); }}>
      <h2 className="text-lg font-bold">Customer Support Settings</h2>
      <p className="text-sm text-slate-600 dark:text-slate-400">Leave a link blank to hide that channel. The floating support button only appears when at least one channel is configured.</p>
      <fieldset disabled={busy} className="space-y-4">
        <Field name="WhatsApp support link"><input type="url" className={input} placeholder="https://wa.me/…"
          value={support.whatsapp} onChange={(event) => setSupport({ ...support, whatsapp: event.target.value })} /></Field>
        <Field name="Facebook support link"><input type="url" className={input} placeholder="https://www.facebook.com/…"
          value={support.facebook} onChange={(event) => setSupport({ ...support, facebook: event.target.value })} /></Field>
        <button className={primary}>{busy ? 'Saving…' : 'Save support links'}</button>
      </fieldset>
    </form>
  );
}

function FeaturedEditor({ initial, books, busy, save }: { initial: HomepageContent['featuredBookIds']; books: Book[]; busy: boolean; save: Save }) {
  const [manual, setManual] = useState(initial !== null);
  const published = books.filter((book) => book.isPublished);
  const legacy = published.filter((book) => book.isFeatured).map((book) => book.id);
  const [chosen, setChosen] = useState(initial ?? legacy);
  const [search, setSearch] = useState('');
  const selected = chosen.filter((id) => published.some((book) => book.id === id));
  const matching = published.filter((book) => `${book.title} ${book.author}`.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <form className={panel} onSubmit={(event) => { event.preventDefault(); void save({ action: 'saveFeatured', bookIds: manual ? selected : null }); }}>
      <h2 className="text-lg font-bold">Featured Books Management</h2>
      <p className="text-sm text-slate-600 dark:text-slate-400">Choose which published books appear on the homepage. This does not change the book records. Turning off manual selection uses the existing Featured flags in Books &amp; PDFs.</p>
      <fieldset disabled={busy} className="space-y-4">
        <Toggle name="Use manual selection" checked={manual} change={setManual} />
        {manual && <>
          <Field name="Find a book"><input type="search" className={input} value={search} onChange={(event) => setSearch(event.target.value)} /></Field>
          <p className="text-sm text-slate-600 dark:text-slate-400" role="status">{selected.length} selected (up to 48)</p>
          <div className="grid gap-2 max-h-80 overflow-y-auto p-1 sm:grid-cols-2">
            {matching.map((book) => <label className="flex items-start gap-3 min-w-0 rounded-xl border border-slate-200 dark:border-slate-800 p-3" key={book.id}>
              <input aria-label={book.title} type="checkbox" className="mt-1 accent-teal-700" checked={selected.includes(book.id)}
                disabled={selected.length >= 48 && !selected.includes(book.id)}
                onChange={(event) => setChosen(event.target.checked ? [...selected, book.id] : selected.filter((id) => id !== book.id))} />
              <span className="min-w-0 break-words text-sm"><strong className="block">{book.title}</strong>{book.author}</span>
            </label>)}
            {!matching.length && <p className="text-sm text-slate-500">No matching published books.</p>}
          </div>
        </>}
        <button className={primary}>{busy ? 'Saving…' : 'Save featured books'}</button>
      </fieldset>
    </form>
  );
}

const entryNames = { notice: 'notice', offer: 'offer', faq: 'FAQ' };
const entryHeadings = { notice: 'Notice Board Management', offer: 'Offers Management', faq: 'FAQ Management' };

function EntriesEditor({ kind, entries, books, busy, save }: { kind: EntryKind; entries: HomepageEntry[]; books: Book[]; busy: boolean; save: Save }) {
  const [id, setId] = useState<string>();
  const [draft, setDraft] = useState<HomepageEntryFields>(formDefaults);
  const [deleteId, setDeleteId] = useState<string>();
  const name = entryNames[kind];
  const patch = (fields: Partial<HomepageEntryFields>) => setDraft((current) => ({ ...current, ...fields }));
  const reset = () => { setId(undefined); setDraft(formDefaults); };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (await save({ action: 'saveEntry', kind, id, fields: draft })) reset();
  };

  const setPublished = (entry: HomepageEntry) => save({ action: 'saveEntry', id: entry.id, kind, fields: { ...entry, published: !entry.published } });
  const remove = async (entry: HomepageEntry) => {
    if (await save({ action: 'deleteEntry', id: entry.id, kind })) {
      setDeleteId(undefined);
      if (id === entry.id) reset();
    }
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form className={panel} onSubmit={submit}>
        <h2 className="text-lg font-bold">{id ? `Edit ${name}` : `Add ${kind === 'faq' ? 'an FAQ' : `a ${name}`}`}</h2>
        <fieldset disabled={busy} className="space-y-4">
          <Field name={kind === 'faq' ? 'Question' : 'Title'}><input required maxLength={180} className={input} value={draft.title}
            onChange={(event) => patch({ title: event.target.value })} /></Field>
          <Field name={kind === 'faq' ? 'Answer' : 'Description'}><textarea required rows={4} maxLength={4000} className={input} value={draft.description}
            onChange={(event) => patch({ description: event.target.value })} /></Field>
          {kind === 'notice' && <Field name="Notice date"><input type="date" required min="1000-01-01" max="9999-12-31" className={input}
            value={draft.displayDate || ''} onChange={(event) => patch({ displayDate: event.target.value || null })} /></Field>}
          {kind === 'faq' && <>
            <Field name="Display order (lowest first)"><input type="number" min={0} max={9999} step={1} required className={input}
              value={draft.displayOrder} onChange={(event) => patch({ displayOrder: Number(event.target.value) })} /></Field>
            <Toggle name="Show on homepage when published" checked={draft.onHomepage} change={(onHomepage) => patch({ onHomepage })} />
          </>}
          {kind !== 'faq' && <Field name="Link (optional)"><input className={input} placeholder="/books or https://…" value={draft.link}
            onChange={(event) => patch({ link: event.target.value })} /></Field>}
          {kind === 'offer' && <Field name="Related book (optional)"><select className={input} value={draft.bookId}
            onChange={(event) => patch({ bookId: event.target.value })}>
            <option value="">No related book</option>
            {draft.bookId && !books.some((book) => book.id === draft.bookId) && <option value={draft.bookId}>Currently selected book</option>}
            {books.map((book) => <option key={book.id} value={book.id}>{book.title}{book.isPublished ? '' : ' (draft)'}</option>)}
          </select></Field>}
          <div><Toggle name={kind === 'offer' ? 'Active' : 'Published'} checked={draft.published} change={(published) => patch({ published })} /></div>
          <div className="flex flex-wrap gap-2">
            <button className={primary}>{busy ? 'Saving…' : `Save ${name}`}</button>
            {id && <button type="button" onClick={reset} className={secondary}>Cancel edit</button>}
          </div>
        </fieldset>
      </form>
      <section className={panel}>
        <h2 className="text-lg font-bold">{entryHeadings[kind]}</h2>
        {kind === 'offer' && <p className="text-sm text-slate-600 dark:text-slate-400">Banners don’t change book or checkout prices.</p>}
        {!entries.length && <p className="text-sm text-slate-600 dark:text-slate-400">No entries yet.</p>}
        <ul className="space-y-3">
          {entries.map((entry) => <li key={entry.id} className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 p-3">
            <h3 className="break-words font-bold">{entry.title}</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {entry.published ? kind === 'offer' ? 'Active' : 'Published' : kind === 'offer' ? 'Inactive' : 'Draft'}
              {kind === 'faq' && ` · Order ${entry.displayOrder} · ${entry.onHomepage ? 'Homepage and FAQ page' : 'FAQ page only'}`}
              {kind === 'notice' && ` · ${entry.displayDate}`}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} className={secondary} onClick={() => { setId(entry.id); setDraft(entry); setDeleteId(undefined); }}>Edit</button>
              <button type="button" disabled={busy} className={secondary} onClick={() => void setPublished(entry)}>
                {kind === 'offer' ? entry.published ? 'Deactivate' : 'Activate' : entry.published ? 'Unpublish' : 'Publish'}
              </button>
              <button type="button" disabled={busy} className={`${secondary} text-rose-700 dark:text-rose-300`} onClick={() => setDeleteId(entry.id)}>Delete</button>
            </div>
            {deleteId === entry.id && <div className="flex flex-wrap items-center gap-2 text-sm" role="group" aria-label={`Confirm deletion of ${entry.title}`}>
              <span>Delete this {name}?</span>
              <button type="button" disabled={busy} className={`${primary} bg-rose-700 hover:bg-rose-800`} onClick={() => void remove(entry)}>Confirm delete</button>
              <button type="button" disabled={busy} className={secondary} onClick={() => setDeleteId(undefined)}>Cancel</button>
            </div>}
          </li>)}
        </ul>
      </section>
    </div>
  );
}
