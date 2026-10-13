import type { KVNamespace } from "./env"
import { LEAD_PREFIX, STAT_PREFIX, STATS_TIME_ZONE, todayKey } from "./leads"
import type { StatsResponse } from "./leads"

/** Calendar days in Tehran, newest first. */
export function statsDayList(days: number, now = new Date()): string[] {
  const midnight = Date.parse(todayKey(now) + "T00:00:00Z")
  return Array.from({ length: days }, (_, index) =>
    new Date(midnight - index * 86_400_000).toISOString().slice(0, 10),
  )
}

/** Query only requested days, following every KV cursor instead of silently stopping at 1,000 keys. */
export async function readContactStats(
  kv: KVNamespace,
  days: number,
  now = new Date(),
): Promise<StatsResponse> {
  const wanted = statsDayList(days, now)
  const buckets: StatsResponse["days"] = []
  for (const day of wanted) {
    const events: StatsResponse["days"][number]["events"] = []
    let cursor: string | undefined
    const cursors = new Set<string>()
    do {
      const prefix = STAT_PREFIX + day + ":"
      const listed = await kv.list({ prefix, limit: 1000, cursor })
      // Bound simultaneous reads, but do not drop remaining pages or sources.
      for (let i = 0; i < listed.keys.length; i += 20) {
        const batch = await Promise.all(
          listed.keys.slice(i, i + 20).map(async (key) => {
            if (!key.name.startsWith(prefix)) return null
            const tail = key.name.slice(prefix.length)
            const split = tail.indexOf(":")
            if (split < 1 || tail.slice(0, split) === "lead") return null
            const source = tail.slice(split + 1)
            // Campaign buckets are mirrors of their source totals, not extra conversions.
            if (!source || source.includes("|")) return null
            const count = Number(await kv.get(key.name))
            if (!Number.isFinite(count) || count <= 0) return null
            return { event: tail.slice(0, split), source, count }
          }),
        )
        for (const event of batch) if (event) events.push(event)
      }
      if (listed.list_complete) cursor = undefined
      else {
        if (!listed.cursor || cursors.has(listed.cursor))
          throw new Error("Incomplete statistics pagination")
        cursors.add(listed.cursor)
        cursor = listed.cursor
      }
    } while (cursor)
    buckets.push({ day, events: events.sort((a, b) => b.count - a.count) })
  }
  // Form totals come from saved records, not approximate/double-counted legacy counters.
  const oldest = wanted[wanted.length - 1]
  const dayBuckets = new Map(buckets.map((bucket) => [bucket.day, bucket]))
  const seenIds = new Set<string>()
  const cursors = new Set<string>()
  let cursor: string | undefined
  let reachedOlder = false
  do {
    const listed = await kv.list({ prefix: LEAD_PREFIX, limit: 1000, cursor })
    for (let i = 0; i < listed.keys.length && !reachedOlder; i += 20) {
      const records = await Promise.all(
        listed.keys.slice(i, i + 20).map(async (key) => {
          const raw = await kv.get(key.name)
          try {
            if (!raw) return null
            const record = JSON.parse(raw) as {
              id?: string
              createdAt?: string
              source?: string
            }
            if (
              !record.id ||
              !record.createdAt ||
              !Number.isFinite(Date.parse(record.createdAt))
            )
              return null
            return record
          } catch {
            return null
          }
        }),
      )
      for (const record of records) {
        if (!record) continue
        const day = todayKey(new Date(record.createdAt!))
        // leadKey is reverse chronological; subsequent pages are also older.
        if (day < oldest) {
          reachedOlder = true
          continue
        }
        const bucket = dayBuckets.get(day)
        if (!bucket || seenIds.has(record.id!)) continue
        seenIds.add(record.id!)
        const source =
          typeof record.source === "string" && record.source ? record.source : "direct"
        const row = bucket.events.find(
          (event) => event.event === "lead" && event.source === source,
        )
        if (row) row.count++
        else bucket.events.push({ event: "lead", source, count: 1 })
      }
    }
    if (listed.list_complete || reachedOlder) cursor = undefined
    else {
      if (!listed.cursor || cursors.has(listed.cursor))
        throw new Error("Incomplete lead statistics pagination")
      cursors.add(listed.cursor)
      cursor = listed.cursor
    }
  } while (cursor)
  return { ok: true, timeZone: STATS_TIME_ZONE, days: buckets }
}
