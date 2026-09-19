CREATE TYPE public.cable_category AS ENUM ('CAT5e','CAT6','CAT6A','CAT7','FIBRA_OM3','FIBRA_OM4');
CREATE TYPE public.cert_result AS ENUM ('PASS','FAIL','PENDENTE');

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$ LANGUAGE plpgsql SET search_path = public;

CREATE TABLE public.sectors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  block text,
  floor text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.racks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  location text,
  size_u integer,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.patch_panels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text,
  rack_id uuid REFERENCES public.racks(id) ON DELETE SET NULL,
  port_count integer NOT NULL DEFAULT 24,
  category public.cable_category,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.switches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  model text,
  rack_id uuid REFERENCES public.racks(id) ON DELETE SET NULL,
  port_count integer NOT NULL DEFAULT 24,
  management_ip text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.network_points (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  sector_id uuid REFERENCES public.sectors(id) ON DELETE SET NULL,
  description text,
  rack_id uuid REFERENCES public.racks(id) ON DELETE SET NULL,
  patch_panel_id uuid REFERENCES public.patch_panels(id) ON DELETE SET NULL,
  patch_panel_port integer,
  switch_id uuid REFERENCES public.switches(id) ON DELETE SET NULL,
  switch_port integer,
  cable_category public.cable_category NOT NULL DEFAULT 'CAT6',
  is_demo boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.certification_criteria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category public.cable_category NOT NULL UNIQUE,
  max_length_m numeric,
  max_insertion_loss_db numeric,
  min_next_db numeric,
  require_wiremap_ok boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.certifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  point_id uuid NOT NULL REFERENCES public.network_points(id) ON DELETE CASCADE,
  tested_at date NOT NULL DEFAULT current_date,
  technician text,
  link_length_m numeric,
  cable_category public.cable_category,
  insertion_loss_db numeric,
  next_db numeric,
  wiremap_ok boolean,
  result public.cert_result NOT NULL DEFAULT 'PENDENTE',
  failed_criteria text[] NOT NULL DEFAULT '{}',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ON public.certifications (point_id, tested_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.sectors, public.racks, public.patch_panels, public.switches, public.network_points, public.certifications, public.certification_criteria TO anon, authenticated;
GRANT ALL ON public.sectors, public.racks, public.patch_panels, public.switches, public.network_points, public.certifications, public.certification_criteria TO service_role;

ALTER TABLE public.sectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.racks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patch_panels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.switches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.network_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certification_criteria ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public_all" ON public.sectors FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "public_all" ON public.racks FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "public_all" ON public.patch_panels FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "public_all" ON public.switches FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "public_all" ON public.network_points FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "public_all" ON public.certifications FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "public_all" ON public.certification_criteria FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER t_upd BEFORE UPDATE ON public.sectors FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER t_upd BEFORE UPDATE ON public.racks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER t_upd BEFORE UPDATE ON public.patch_panels FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER t_upd BEFORE UPDATE ON public.switches FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER t_upd BEFORE UPDATE ON public.network_points FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER t_upd BEFORE UPDATE ON public.certifications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER t_upd BEFORE UPDATE ON public.certification_criteria FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.certification_criteria (category, max_length_m, max_insertion_loss_db, min_next_db, require_wiremap_ok, notes) VALUES
 ('CAT5e', NULL, NULL, NULL, true, 'Limites a definir pela equipe/professor'),
 ('CAT6', NULL, NULL, NULL, true, 'Limites a definir pela equipe/professor'),
 ('CAT6A', NULL, NULL, NULL, true, 'Limites a definir pela equipe/professor');