# HyCare Floor Survey — Project Engineering Overlay (`engineering.md`)

> **Scope**: Project-Local Overlay (`c:\IRFANKARIM\ecocare\ecocare-field-assistant\engineering.md`)
> **Global Standard**: `~/.gemini/config/rules/engineering.md`

---

## 1. Architecture Overview

**HyCare (`ecocare-field-assistant`)** is a floor-based **Survey of Premises** web & Capacitor mobile application for **PT EcoCare Indo Pasifik Tbk** field sales.

```
[Presentation & Interactive UI]
  ├── src/app/page.tsx                     (3-Tab Workspace + Hydration-Safe Draft Autosave + Realtime Sync)
  ├── src/components/HyCareOpeningIntro.tsx (3D Cinema Gate & Audio Intro)
  ├── src/components/FloorSurveyBuilder.tsx (Floor Dropdown 1..N, Toilet SOP Sub-Zones, Specific Room Input)
  ├── src/components/RoomDiagnosticPanel.tsx(Per-Room Standardized EcoCare SOP Diagnostic Parameter Wizard)
  ├── src/components/SurveyPremisesTable.tsx(Interactive Matrix Table matching Survey of Premises Excel)
  ├── src/components/UnitInsightLegend.tsx  (Unit Function/SOP Legend + 24-Unit EcoCare Dictionary)
  └── src/components/SurveyAnalyticsCharts.tsx (4 KPI Cards + Stacked Bar / Horizontal Rank / Donut Charts)
          │
          ▼
[Domain Contracts, Catalog & Export Engine]
  ├── src/types/floorSurvey.ts             (Strict Domain Types & Diagnostic Parameter Contracts)
  ├── src/lib/ecocareCatalog.ts            (24 Official EcoCare Units + Room SOP Recommendations)
  ├── src/lib/roomDiagnosticEngine.ts      (Deterministic Per-Room SOP Rule Engine & Technical Warnings)
  ├── src/lib/floorSurveySchema.ts         (Zod Schemas, Reconciliation Invariants, Floor Aggregator)
  └── src/lib/exportSurvey.ts              (Dynamic ExcelJS 3-Sheet .xlsx + BOM/Injection-Safe CSV + WA Text)
          │
          ▼
[Offline-First Persistence & Cross-Device Sync]
  ├── src/lib/surveySyncStore.ts           (LocalStorage Draft/Store + LWW Merge + Quarantine Import)
  └── src/lib/supabaseClient.ts            (Supabase Client + Realtime Postgres Changes)
```

---

## 2. Database Schema (`public.floor_surveys`)

Managed in Supabase (`supabase/migrations/20261128000001_create_floor_surveys.sql`):

- `id TEXT PRIMARY KEY` (`PK_floor_surveys`)
- `run_id TEXT NOT NULL`
- `nama_gedung TEXT NOT NULL`, `alamat_lokasi TEXT`, `pic_nama TEXT`, `sales_name TEXT`
- `survey_type TEXT CHECK (survey_type IN ('NEW_CUSTOMER', 'RENEWAL'))`
- `segmen TEXT`, `hari_aktif TEXT`, `jam_operasional INTEGER CHECK (1..24)`
- `total_floors INTEGER CHECK (1..200)`
- `include_special_floors JSONB`, `locations JSONB`
- `total_locations INTEGER >= 0`, `total_units INTEGER >= 0`, `surveyed_floors INTEGER >= 0`
- `schema_version INTEGER DEFAULT 2`, `status TEXT DEFAULT 'ACTIVE'`
- `created_at_utc TIMESTAMPTZ`, `updated_at_utc TIMESTAMPTZ`
- Indexes: `IX_floor_surveys_updated_at`, `IX_floor_surveys_nama_gedung`
- Publication: `supabase_realtime` enabled on `public.floor_surveys` for cross-laptop sync.

---

## 3. Environment Variable Contract

Place in `.env.local` (never commit `.env.local` to git; also configure in Vercel Project Settings for cross-laptop production sync):

- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project API URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase publishable/anon API key

When these variables are absent, the app automatically degrades gracefully to `LOCAL_ONLY` mode using browser `localStorage` + manual JSON backup/import.

---

## 4. Key Invariants & Guardrails

1. **Hydration-Safe Autosave**: `page.tsx` gates `localStorage` writes behind `hasHydratedDraftRef.current === true` so browser refreshes never overwrite an existing draft with empty initial state.
2. **Mathematical Reconciliation**: `computeSurveyAnalytics()` enforces `sum(columnTotals) === sum(rowSubtotals) === grandTotalUnits` and uses `safePercent()` so empty/zero-unit inputs never yield `NaN`.
3. **CSV & Excel Safety**: CSV exports include UTF-8 BOM (`\uFEFF`) and neutralize formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`). Excel workbooks include live `=SUM(...)` and cell-reference formulas.
4. **Quarantine on Import**: `importSurveysJsonBackup()` validates each imported survey via `buildingFloorSurveySchema` and isolates invalid entries instead of crashing.

---

## 5. Runbook: Build, Test & Deploy

```bash
# Unit & Contract Tests (Vitest)
npm test

# TypeScript Check
npx tsc --noEmit

# Production Build (Next.js 16 Turbopack)
npm run build

# Development Server
npm run dev
```

For cross-laptop synchronization on Vercel:
1. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel Environment Variables.
2. Deploy from `main`. Both Laptop 1 and Laptop 2 opening the deployed URL will sync saved surveys automatically via Supabase + Realtime.
