CREATE UNIQUE INDEX IF NOT EXISTS sectors_code_uniq ON public.sectors (lower(code));
CREATE UNIQUE INDEX IF NOT EXISTS racks_code_uniq ON public.racks (lower(code));
CREATE UNIQUE INDEX IF NOT EXISTS patch_panels_code_uniq ON public.patch_panels (lower(code));
CREATE UNIQUE INDEX IF NOT EXISTS switches_code_uniq ON public.switches (lower(code));
CREATE UNIQUE INDEX IF NOT EXISTS network_points_code_uniq ON public.network_points (lower(code));
CREATE UNIQUE INDEX IF NOT EXISTS switches_mgmt_ip_uniq ON public.switches (management_ip) WHERE management_ip IS NOT NULL AND management_ip <> '';
CREATE INDEX IF NOT EXISTS certifications_point_idx ON public.certifications (point_id);