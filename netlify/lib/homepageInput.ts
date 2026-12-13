import { entryKinds, type EntryKind, type HomepageEntryFields, type HomepageMutation } from '../../src/types/homepage.ts';

export class HomepageError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

const badRequest = (message: string): never => { throw new HomepageError(400, message); };
const isEntryKind = (value: unknown): value is EntryKind => entryKinds.some((kind) => kind === value);

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return badRequest('Invalid content payload.');
  return value as Record<string, unknown>;
}

function text(value: unknown, label: string, max: number, required = false): string {
  if (typeof value !== 'string') return badRequest(`${label} must be text.`);
  const trimmed = value.trim();
  if (required && !trimmed) return badRequest(`${label} is required.`);
  if (trimmed.length > max || trimmed.includes('\0')) return badRequest(`${label} must be valid text of at most ${max} characters.`);
  return trimmed;
}

function flag(value: unknown, label: string): boolean {
  if (typeof value !== 'boolean') return badRequest(`${label} must be on or off.`);
  return value;
}

function link(value: unknown, label: string, hosts?: readonly string[]): string {
  const input = text(value, label, 2048);
  if (!input) return '';
  const message = `${label} must be ${hosts ? 'an HTTPS link to the selected service' : 'an HTTPS link or a local path beginning with /'}.`;
  if (/[\s\\\u0000-\u001f\u007f]/.test(input)) return badRequest(message);
  if (!hosts && /^\/(?!\/)/.test(input)) return input;
  let url: URL;
  try { url = new URL(input); } catch { return badRequest(message); }
  if (url.protocol !== 'https:' || url.username || url.password || (hosts && (url.port || !hosts.includes(url.hostname)))) return badRequest(message);
  return url.href;
}

function bookId(value: unknown): string {
  const id = text(value, 'Book ID', 500);
  if (id.includes('/') || id === '.' || id === '..') return badRequest('Invalid book ID.');
  return id;
}

function entryId(value: unknown): string {
  if (typeof value !== 'string' || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value)) return badRequest('Invalid content ID.');
  return value;
}

function readEntry(kind: EntryKind, value: unknown): HomepageEntryFields {
  const fields = record(value);
  let displayDate: string | null = null;
  let displayOrder = 0;
  if (kind === 'notice') {
    const date = text(fields.displayDate, 'Date', 10, true);
    const parsed = new Date(`${date}T00:00:00Z`);
    if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
      return badRequest('Choose a valid notice date.');
    }
    displayDate = date;
  }
  if (kind === 'faq') {
    const order = fields.displayOrder;
    if (typeof order !== 'number' || !Number.isInteger(order) || order < 0 || order > 9999) return badRequest('Display order must be a whole number from 0 to 9999.');
    displayOrder = order;
  }
  return {
    title: text(fields.title, kind === 'faq' ? 'Question' : 'Title', 180, true),
    description: text(fields.description, kind === 'faq' ? 'Answer' : 'Description', 4000, true),
    link: kind === 'faq' ? '' : link(fields.link, 'Link'),
    bookId: kind === 'offer' ? bookId(fields.bookId) : '',
    displayDate,
    displayOrder,
    published: flag(fields.published, 'Visibility'),
    onHomepage: kind === 'faq' ? flag(fields.onHomepage, 'Show on homepage') : true
  };
}

export function parseHomepageMutation(value: unknown): HomepageMutation {
  const data = record(value);
  switch (data.action) {
    case 'saveAnnouncement': {
      const announcement = record(data.announcement);
      const enabled = flag(announcement.enabled, 'Announcement');
      return { action: data.action, announcement: {
        enabled, text: text(announcement.text, 'Announcement', 300, enabled), link: link(announcement.link, 'Announcement link')
      } };
    }
    case 'saveSupport': {
      const support = record(data.support);
      return { action: data.action, support: {
        whatsapp: link(support.whatsapp, 'WhatsApp link', ['wa.me', 'api.whatsapp.com', 'chat.whatsapp.com', 'www.whatsapp.com', 'whatsapp.com']),
        facebook: link(support.facebook, 'Facebook link', ['facebook.com', 'www.facebook.com', 'm.facebook.com', 'messenger.com', 'www.messenger.com', 'm.me', 'fb.me'])
      } };
    }
    case 'saveFeatured': {
      if (data.bookIds === null) return { action: data.action, bookIds: null };
      if (!Array.isArray(data.bookIds) || data.bookIds.length > 48) return badRequest('Select up to 48 featured books.');
      return { action: data.action, bookIds: [...new Set(data.bookIds.map(bookId).filter(Boolean))] };
    }
    case 'saveEntry':
      if (!isEntryKind(data.kind)) return badRequest('Unknown content section.');
      return { action: data.action, kind: data.kind, id: data.id === undefined ? undefined : entryId(data.id), fields: readEntry(data.kind, data.fields) };
    case 'deleteEntry':
      if (!isEntryKind(data.kind)) return badRequest('Unknown content section.');
      return { action: data.action, kind: data.kind, id: entryId(data.id) };
    default:
      return badRequest('Unknown content action.');
  }
}
