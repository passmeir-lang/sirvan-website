/** Classify public contact links without ever sending phone numbers or message text. */
export function analyticsActionFor(
  href: string | null,
  marker: string | null,
): { event: string; detail: string } | null {
  if (marker?.startsWith("call")) return { event: "call", detail: marker }
  if (marker?.startsWith("whatsapp")) return { event: "whatsapp", detail: marker }
  if (href?.toLowerCase().startsWith("tel:"))
    return { event: "call", detail: marker ?? "call-link" }
  try {
    const url = new URL(href ?? "")
    if (
      ["wa.me", "api.whatsapp.com", "web.whatsapp.com"].includes(
        url.hostname.toLowerCase(),
      )
    )
      return { event: "whatsapp", detail: marker ?? "whatsapp-link" }
    if (["instagram.com", "www.instagram.com"].includes(url.hostname.toLowerCase()))
      return { event: "instagram", detail: "instagram-link" }
  } catch {
    /* Relative navigation is not a contact conversion. */
  }
  return marker ? { event: marker, detail: marker } : null
}
