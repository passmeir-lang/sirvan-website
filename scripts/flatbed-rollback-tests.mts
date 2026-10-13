/** Regression: uploaded flatbed model, current Nissan/roadside, legacy KV and Instagram. */
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createDefaultConfig } from "../pricing/defaults"
import { migrateConfig } from "../pricing/migrate"
import { guardPricingConfig } from "../pricing/schema-guard"
import { estimate } from "../pricing/engine"
import { usesYadakEngine } from "../pricing/yadak"
import { toPublicConfig } from "../pricing/public-config"
import { site } from "../config/site"
import { organizationSchema, localBusinessSchema } from "../lib/schema"
import { onRequest } from "../functions/api/pricing"
import type { EstimateRequest, PricingConfig } from "../pricing/types"
import type { PagesContext } from "../server/env"
let passes = 0
const check = (actual: unknown, expected: unknown) => {
  assert.deepEqual(actual, expected)
  passes++
}
const base = createDefaultConfig()
const req = {
  serviceId: "kafi",
  vehicle: "sedan",
  condition: "running",
  distanceKm: 10,
  intercity: false,
  distanceIsMeasured: true,
  tripScope: "local",
} as EstimateRequest
const run = (config: PricingConfig, overrides: Partial<EstimateRequest> = {}) =>
  estimate(config, { ...req, ...overrides })!
check(run(base).transportTotal, 3_930_000)
check(run(base).expectedPrice, 3_950_000)
for (const scope of ["local", "tehran-local", "intercity", null] as const) {
  const legacyRules = { ...base.yadakKesh, flatbedServiceIds: ["kafi", "expert-flatbed"] }
  check(usesYadakEngine("kafi", legacyRules, scope), false)
  check(usesYadakEngine("expert-flatbed", legacyRules, scope), false)
  check(usesYadakEngine("yadak", legacyRules, scope), true)
}
for (const model of [null, "pride", "benz-sedan", "land-cruiser", "unknown-model"]) {
  const r = run(base, { vehicleModelId: model })
  check(r.usedYadakEngine, false)
  check(r.expectedPrice, 3_950_000)
}
const expert = run(base, {
  serviceId: "expert-flatbed",
  needsInspection: true,
  selectedAddOns: [],
})
check(expert.inspectionTotal, 3_500_000)
check(expert.layers.filter((l) => l.id === "inspection-flat").length, 1)
check(expert.expectedPrice, 7_450_000)
check(run(base, { serviceId: "yadak", vehicleModelId: "pride" }).expectedPrice, 2_200_000)
for (const serviceId of ["emdad", "battery", "repair"])
  check(run(base, { serviceId }).expectedPrice, 600_000)
const old = structuredClone(base)
delete old.flatbedPricingVersion
old.yadakKesh.flatbedServiceIds = ["kafi", "expert-flatbed"]
for (const s of old.services)
  if (["kafi", "expert-flatbed"].includes(s.id)) {
    s.perKm = 55_000
    s.basePrice = 9_000_000
    s.title = "نام مالک"
  }
const migrated = migrateConfig(old)
check(migrated.flatbedPricingVersion, 1)
check(migrated.yadakKesh.flatbedServiceIds, [])
for (const s of migrated.services.filter((s) =>
  ["kafi", "expert-flatbed"].includes(s.id),
)) {
  check(s.perKm, 43_000)
  check(s.basePrice, 3_500_000)
  check(s.title, "نام مالک")
}
// All unrelated services and all Nissan tariff groups stay exactly as before migration.
check(
  migrated.services.filter((s) => !["kafi", "expert-flatbed"].includes(s.id)),
  old.services.filter((s) => !["kafi", "expert-flatbed"].includes(s.id)),
)
check(migrated.yadakKesh.groups, old.yadakKesh.groups)
check(migrated.general, old.general)
check(migrated.coefficients, old.coefficients)
check(migrated.cities, old.cities)
check(migrateConfig(migrated), migrated)
const ownerEdit = structuredClone(migrated)
ownerEdit.services.find((s) => s.id === "kafi")!.perKm = 48_000
check(migrateConfig(ownerEdit).services.find((s) => s.id === "kafi")!.perKm, 48_000)
const guard = guardPricingConfig(old)
check(guard.ok, true)
if (guard.ok) check(run(toPublicConfig(guard.config)).expectedPrice, 3_950_000)
// Simulated KV verifies the actual /api/pricing path, not only defaults.
const response = await onRequest({
  request: new Request("https://example.test/api/pricing"),
  env: {
    PRICING_KV: {
      get: async () =>
        JSON.stringify({
          revision: 37,
          updatedAt: "2026-08-30T04:23:18.879Z",
          config: old,
        }),
    },
  },
} as unknown as PagesContext)
check(response.status, 200)
const payload = (await response.json()) as { source: string; config: PricingConfig }
check(payload.source, "kv")
check(payload.config.yadakKesh.flatbedServiceIds, [])
check(run(payload.config).expectedPrice, 3_950_000)
check(site.instagram.url, "https://www.instagram.com/kafi_khodrobarsirvan/")
check(organizationSchema().sameAs, [site.instagram.url])
check(localBusinessSchema().sameAs, [site.instagram.url])
for (const path of ["components/shared/Footer.tsx", "app/contact/page.tsx"]) {
  const text = readFileSync(path, "utf8")
  check(text.includes("href={site.instagram.url}"), true)
  check(text.includes('rel="noopener noreferrer"'), true)
}
console.log(
  `PASS ${passes}; FAIL 0 — flatbed rollback, KV, Nissan, roadside and Instagram`,
)
