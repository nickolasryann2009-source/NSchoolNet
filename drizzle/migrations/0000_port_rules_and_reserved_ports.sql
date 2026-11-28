ALTER TABLE public.patch_panels ADD COLUMN IF NOT EXISTS reserved_ports integer[] NOT NULL DEFAULT '{}';
ALTER TABLE public.switches ADD COLUMN IF NOT EXISTS reserved_ports integer[] NOT NULL DEFAULT '{}';

CREATE UNIQUE INDEX IF NOT EXISTS network_points_patch_port_uniq ON public.network_points (patch_panel_id, patch_panel_port) WHERE patch_panel_id IS NOT NULL AND patch_panel_port IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS network_points_switch_port_uniq ON public.network_points (switch_id, switch_port) WHERE switch_id IS NOT NULL AND switch_port IS NOT NULL;
CREATE INDEX IF NOT EXISTS network_points_sector_idx ON public.network_points (sector_id);
CREATE INDEX IF NOT EXISTS network_points_rack_idx ON public.network_points (rack_id);
CREATE INDEX IF NOT EXISTS patch_panels_rack_idx ON public.patch_panels (rack_id);
CREATE INDEX IF NOT EXISTS switches_rack_idx ON public.switches (rack_id);

ALTER TABLE public.network_points ADD CONSTRAINT network_points_ports_positive CHECK ((patch_panel_port IS NULL OR patch_panel_port >= 1) AND (switch_port IS NULL OR switch_port >= 1)) NOT VALID;
ALTER TABLE public.patch_panels ADD CONSTRAINT patch_panels_port_count_positive CHECK (port_count >= 1) NOT VALID;
ALTER TABLE public.switches ADD CONSTRAINT switches_port_count_positive CHECK (port_count >= 1) NOT VALID;

CREATE OR REPLACE FUNCTION public.validate_network_point()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE pp record; sw record;
BEGIN
  IF NEW.patch_panel_id IS NOT NULL THEN
    SELECT port_count, rack_id INTO pp FROM public.patch_panels WHERE id = NEW.patch_panel_id;
    IF NEW.patch_panel_port IS NOT NULL AND NEW.patch_panel_port > pp.port_count THEN
      RAISE EXCEPTION 'NS_PORT_RANGE: A porta % excede a capacidade do patch panel (% portas).', NEW.patch_panel_port, pp.port_count;
    END IF;
    IF NEW.rack_id IS NOT NULL AND pp.rack_id IS NOT NULL AND pp.rack_id <> NEW.rack_id THEN
      RAISE EXCEPTION 'NS_RACK_MISMATCH: O patch panel selecionado não pertence ao rack do ponto.';
    END IF;
  END IF;
  IF NEW.switch_id IS NOT NULL THEN
    SELECT port_count, rack_id INTO sw FROM public.switches WHERE id = NEW.switch_id;
    IF NEW.switch_port IS NOT NULL AND NEW.switch_port > sw.port_count THEN
      RAISE EXCEPTION 'NS_PORT_RANGE: A porta % excede a capacidade do switch (% portas).', NEW.switch_port, sw.port_count;
    END IF;
    IF NEW.rack_id IS NOT NULL AND sw.rack_id IS NOT NULL AND sw.rack_id <> NEW.rack_id THEN
      RAISE EXCEPTION 'NS_RACK_MISMATCH: O switch selecionado não pertence ao rack do ponto.';
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS network_points_validate ON public.network_points;
CREATE TRIGGER network_points_validate BEFORE INSERT OR UPDATE ON public.network_points
FOR EACH ROW EXECUTE FUNCTION public.validate_network_point();