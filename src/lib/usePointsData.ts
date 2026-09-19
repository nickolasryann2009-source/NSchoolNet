import { useMemo } from "react";

import { useRows } from "@/lib/db";
import {
  CABLE_CATEGORY_LABELS,
  type Certification,
  type CertResult,
  type NetworkPoint,
  type PatchPanel,
  type Rack,
  type Sector,
  type Switch,
} from "@/lib/netschool";

export interface EnrichedPoint extends NetworkPoint {
  sectorName: string;
  rackCode: string;
  panelCode: string;
  switchCode: string;
  categoryLabel: string;
  result: CertResult;
  lastTestedAt: string | null;
}

export function usePointsData() {
  const points = useRows<NetworkPoint>("network_points");
  const sectors = useRows<Sector>("sectors");
  const racks = useRows<Rack>("racks");
  const panels = useRows<PatchPanel>("patch_panels");
  const switches = useRows<Switch>("switches");
  const certifications = useRows<Certification>("certifications", { descending: true });

  const latestByPoint = useMemo(() => {
    const map = new Map<string, Certification>();
    for (const cert of certifications.data ?? []) {
      if (!map.has(cert.point_id)) map.set(cert.point_id, cert);
    }
    return map;
  }, [certifications.data]);

  const enriched = useMemo<EnrichedPoint[]>(() => {
    const sectorMap = new Map((sectors.data ?? []).map((s) => [s.id, s]));
    const rackMap = new Map((racks.data ?? []).map((r) => [r.id, r]));
    const panelMap = new Map((panels.data ?? []).map((p) => [p.id, p]));
    const switchMap = new Map((switches.data ?? []).map((s) => [s.id, s]));

    return (points.data ?? []).map((point) => {
      const cert = latestByPoint.get(point.id);
      return {
        ...point,
        sectorName: point.sector_id ? (sectorMap.get(point.sector_id)?.name ?? "—") : "—",
        rackCode: point.rack_id ? (rackMap.get(point.rack_id)?.code ?? "—") : "—",
        panelCode: point.patch_panel_id ? (panelMap.get(point.patch_panel_id)?.code ?? "—") : "—",
        switchCode: point.switch_id ? (switchMap.get(point.switch_id)?.code ?? "—") : "—",
        categoryLabel: CABLE_CATEGORY_LABELS[point.cable_category] ?? point.cable_category,
        result: cert?.result ?? "PENDENTE",
        lastTestedAt: cert?.tested_at ?? null,
      };
    });
  }, [points.data, sectors.data, racks.data, panels.data, switches.data, latestByPoint]);

  return {
    points: enriched,
    rawPoints: points.data ?? [],
    sectors: sectors.data ?? [],
    racks: racks.data ?? [],
    panels: panels.data ?? [],
    switches: switches.data ?? [],
    certifications: certifications.data ?? [],
    isLoading:
      points.isLoading ||
      sectors.isLoading ||
      racks.isLoading ||
      panels.isLoading ||
      switches.isLoading ||
      certifications.isLoading,
  };
}
