export const entryKinds = ['notice', 'offer', 'faq'] as const;
export type EntryKind = typeof entryKinds[number];

export interface HomepageEntryFields {
  title: string;
  description: string;
  link: string;
  bookId: string;
  displayDate: string | null;
  displayOrder: number;
  published: boolean;
  onHomepage: boolean;
}

export interface HomepageEntry extends HomepageEntryFields {
  id: string;
  kind: EntryKind;
}

export interface AnnouncementSettings {
  text: string;
  link: string;
  enabled: boolean;
  configured?: boolean;
}

export interface SupportSettings {
  whatsapp: string;
  facebook: string;
}

export interface HomepageContent {
  announcement: AnnouncementSettings;
  support: SupportSettings;
  featuredBookIds: string[] | null;
  entries: HomepageEntry[];
}

export type HomepageMutation =
  | { action: 'saveAnnouncement'; announcement: AnnouncementSettings }
  | { action: 'saveSupport'; support: SupportSettings }
  | { action: 'saveFeatured'; bookIds: string[] | null }
  | { action: 'saveEntry'; kind: EntryKind; id?: string; fields: HomepageEntryFields }
  | { action: 'deleteEntry'; kind: EntryKind; id: string };

export const emptyHomepage: HomepageContent = {
  announcement: { text: '', link: '', enabled: false },
  support: { whatsapp: '', facebook: '' },
  featuredBookIds: null,
  entries: []
};
