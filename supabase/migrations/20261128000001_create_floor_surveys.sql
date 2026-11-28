CREATE TABLE IF NOT EXISTS public.floor_surveys (
  id                      TEXT        NOT NULL,
  run_id                  TEXT        NOT NULL,
  nama_gedung             TEXT        NOT NULL,
  alamat_lokasi           TEXT        NOT NULL DEFAULT '',
  pic_nama                TEXT        NOT NULL DEFAULT '',
  sales_name              TEXT        NOT NULL DEFAULT '',
  survey_type             TEXT        NOT NULL CHECK (survey_type IN ('NEW_CUSTOMER', 'RENEWAL')),
  segmen                  TEXT        NOT NULL,
  hari_aktif              TEXT        NOT NULL,
  jam_operasional         INTEGER     NOT NULL CHECK (jam_operasional BETWEEN 1 AND 24),
  total_floors            INTEGER     NOT NULL CHECK (total_floors BETWEEN 1 AND 200),
  include_special_floors  JSONB       NOT NULL DEFAULT '[]'::jsonb,
  locations               JSONB       NOT NULL DEFAULT '[]'::jsonb,
  catatan_umum            TEXT        NOT NULL DEFAULT '',
  total_locations         INTEGER     NOT NULL DEFAULT 0 CHECK (total_locations >= 0),
  total_units             INTEGER     NOT NULL DEFAULT 0 CHECK (total_units >= 0),
  surveyed_floors         INTEGER     NOT NULL DEFAULT 0 CHECK (surveyed_floors >= 0),
  schema_version          INTEGER     NOT NULL DEFAULT 2,
  status                  TEXT        NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'ARCHIVED')),
  created_at_utc          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at_utc          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT PK_floor_surveys PRIMARY KEY (id)
);

CREATE INDEX IF NOT EXISTS IX_floor_surveys_updated_at
  ON public.floor_surveys (updated_at_utc DESC);
CREATE INDEX IF NOT EXISTS IX_floor_surveys_nama_gedung
  ON public.floor_surveys (nama_gedung);

ALTER TABLE public.floor_surveys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read floor_surveys"
  ON public.floor_surveys FOR SELECT USING (true);
CREATE POLICY "Allow public insert floor_surveys"
  ON public.floor_surveys FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update floor_surveys"
  ON public.floor_surveys FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete floor_surveys"
  ON public.floor_surveys FOR DELETE USING (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.floor_surveys;
