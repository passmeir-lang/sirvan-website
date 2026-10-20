/** Safe client-facing shapes. Credential values are never returned by the API. */
export type EmailProvider = "cloudflare" | "resend"
export type EmailSettingsView = {
  provider?: EmailProvider; accountId?: string; cloudflareTokenConfigured?: boolean; serviceBindingConfigured?: boolean
  enabled: boolean; from: string; recipients: string[]; apiKeyConfigured: boolean
}
export type TelegramSettingsView = {
  id: string; label: string; enabled: boolean; chatIds: string[]; tokenConfigured: boolean
}
export type NotificationSettingsView = {
  ok: true; revision: string; source: "panel" | "environment"; encryptionReady: boolean
  updatedAt?: string; email: EmailSettingsView; telegram: TelegramSettingsView[]
}
export type NotificationSettingsInput = {
  revision: string
  email: { enabled: boolean; from: string; recipients: string[]; apiKey?: string; clearApiKey?: boolean; provider?: EmailProvider; accountId?: string; cloudflareToken?: string; clearCloudflareToken?: boolean }
  telegram: { id: string; label: string; enabled: boolean; chatIds: string[]; token?: string; clearToken?: boolean }[]
}
