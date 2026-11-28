export const site = {
  name: 'Really Style Studio',
  description: 'Barbería, color y cuidado masculino.',
  locale: 'es-BO',
  timeZone: 'America/La_Paz',
  url: process.env.NEXT_PUBLIC_SITE_URL || undefined,
  homeMapsUrl: 'https://maps.app.goo.gl/EnY5hcnfDV9HXpE4A?g_st=aw',
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || undefined,
} as const;

export function getSiteOrigin(): URL | undefined {
  if (!site.url) return undefined;

  try {
    const url = new URL(site.url);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
      return undefined;
    }
    return new URL(url.origin);
  } catch {
    return undefined;
  }
}
