import { check, date, integer, pgEnum, pgTable, text, boolean, uuid } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { entryKinds } from '../src/types/homepage.ts';

export const homepageEntryKind = pgEnum('homepage_entry_kind', entryKinds);

export const homepageSettings = pgTable('homepage_settings', {
  id: integer('id').primaryKey().default(1),
  announcementText: text('announcement_text').notNull().default(''),
  announcementLink: text('announcement_link').notNull().default(''),
  announcementEnabled: boolean('announcement_enabled'),
  whatsapp: text('whatsapp').notNull().default(''),
  facebook: text('facebook').notNull().default(''),
  featuredBookIds: text('featured_book_ids').array()
}, (table) => [check('homepage_settings_singleton', sql`${table.id} = 1`)]);

export const homepageEntries = pgTable('homepage_entries', {
  id: uuid('id').primaryKey().defaultRandom(),
  kind: homepageEntryKind('kind').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  link: text('link').notNull().default(''),
  bookId: text('book_id').notNull().default(''),
  displayDate: date('display_date'),
  displayOrder: integer('display_order').notNull().default(0),
  published: boolean('published').notNull().default(false),
  onHomepage: boolean('on_homepage').notNull().default(true)
});
