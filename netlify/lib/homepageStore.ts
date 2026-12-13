import { and, asc, desc, eq } from 'drizzle-orm';
import type { db } from '../../db/index.ts';
import { homepageEntries, homepageSettings } from '../../db/schema.ts';
import { emptyHomepage, type HomepageContent, type HomepageMutation } from '../../src/types/homepage.ts';
import { HomepageError } from './homepageInput.ts';

export function createHomepageStore(database: Pick<typeof db, 'select' | 'insert' | 'update' | 'delete'>) {
  async function read(admin: boolean): Promise<HomepageContent> {
    const [[settings], entries] = await Promise.all([
      database.select().from(homepageSettings).where(eq(homepageSettings.id, 1)),
      database.select().from(homepageEntries)
        .where(admin ? undefined : eq(homepageEntries.published, true))
        .orderBy(asc(homepageEntries.kind), desc(homepageEntries.displayDate), asc(homepageEntries.displayOrder), asc(homepageEntries.title), asc(homepageEntries.id))
    ]);
    const configured = settings?.announcementEnabled != null;
    const announcement = settings && (admin || settings.announcementEnabled)
      ? { text: settings.announcementText, link: settings.announcementLink, enabled: settings.announcementEnabled === true, configured }
      : { ...emptyHomepage.announcement, configured };
    return {
      announcement,
      entries,
      support: settings ? { whatsapp: settings.whatsapp, facebook: settings.facebook } : emptyHomepage.support,
      featuredBookIds: settings?.featuredBookIds ?? null
    };
  }

  async function saveSettings(fields: Partial<Omit<typeof homepageSettings.$inferInsert, 'id'>>) {
    await database.insert(homepageSettings).values({ id: 1, ...fields })
      .onConflictDoUpdate({ target: homepageSettings.id, set: fields });
  }

  async function mutate(mutation: HomepageMutation): Promise<void> {
    switch (mutation.action) {
      case 'saveAnnouncement':
        return saveSettings({ announcementEnabled: mutation.announcement.enabled, announcementText: mutation.announcement.text,
          announcementLink: mutation.announcement.link });
      case 'saveSupport':
        return saveSettings(mutation.support);
      case 'saveFeatured':
        return saveSettings({ featuredBookIds: mutation.bookIds });
      case 'saveEntry': {
        if (!mutation.id) {
          await database.insert(homepageEntries).values({ kind: mutation.kind, ...mutation.fields });
          return;
        }
        const [updated] = await database.update(homepageEntries).set(mutation.fields)
          .where(and(eq(homepageEntries.id, mutation.id), eq(homepageEntries.kind, mutation.kind)))
          .returning({ id: homepageEntries.id });
        if (!updated) throw new HomepageError(404, 'This entry no longer exists.');
        return;
      }
      case 'deleteEntry': {
        const [deleted] = await database.delete(homepageEntries)
          .where(and(eq(homepageEntries.id, mutation.id), eq(homepageEntries.kind, mutation.kind)))
          .returning({ id: homepageEntries.id });
        if (!deleted) throw new HomepageError(404, 'This entry no longer exists.');
      }
    }
  }

  return { read, mutate };
}
