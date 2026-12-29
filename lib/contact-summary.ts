import type { StatsResponse } from "@/server/leads"
export const CONTACT_EVENTS = [
  "pageview",
  "call",
  "whatsapp",
  "lead",
  "lead-submit",
  "instagram",
] as const
export type ContactCounts = Record<(typeof CONTACT_EVENTS)[number], number>
export function emptyContactCounts(): ContactCounts {
  return { pageview: 0, call: 0, whatsapp: 0, lead: 0, "lead-submit": 0, instagram: 0 }
}
export function summarizeContacts(stats: StatsResponse) {
  const total = emptyContactCounts()
  const sourceMap = new Map<string, ContactCounts>()
  const days = stats.days.map(({ day, events }) => {
    const counts = emptyContactCounts()
    for (const row of events) {
      if (row.source.includes("|") || !Number.isFinite(row.count) || row.count <= 0)
        continue
      if (!CONTACT_EVENTS.includes(row.event as keyof ContactCounts)) continue
      const event = row.event as keyof ContactCounts
      counts[event] += row.count
      total[event] += row.count
      const source = sourceMap.get(row.source) ?? emptyContactCounts()
      source[event] += row.count
      sourceMap.set(row.source, source)
    }
    return { day, ...counts }
  })
  const sources = Array.from(sourceMap, ([source, counts]) => ({
    source,
    ...counts,
  })).sort((a, b) => b.call + b.whatsapp + b.lead - (a.call + a.whatsapp + a.lead))
  return { total, days, sources }
}
export function contactSourceLabel(source: string): string {
  const labels: Record<string, string> = {
    direct: "ورود مستقیم",
    internal: "ارجاع داخلی",
    google: "گوگل",
    instagram: "اینستاگرام",
    divar: "دیوار",
    sheypoor: "شیپور",
    whatsapp: "واتساپ",
    telegram: "تلگرام",
    neshan: "نشان",
    balad: "بلد",
  }
  return labels[source] ?? source
}
