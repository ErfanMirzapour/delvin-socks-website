import { ensureSchema } from "./db";
import { defaultSiteContent, isContentKey, type SiteContent } from "./site-content";

const prefix = "site_content:";

export async function getSiteContent(): Promise<SiteContent> {
  const db = await ensureSchema();
  const { results } = await db.prepare("SELECT key, value FROM settings WHERE key GLOB ?")
    .bind(`${prefix}*`).all<{ key: string; value: string }>();
  const content = { ...defaultSiteContent };
  for (const row of results) {
    const key = row.key.slice(prefix.length);
    if (isContentKey(key)) content[key] = row.value;
  }
  return content;
}

export async function saveSiteContent(changes: Partial<SiteContent>) {
  const db = await ensureSchema();
  await db.batch(Object.entries(changes).map(([key, value]) =>
    db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
      .bind(prefix + key, value),
  ));
}
