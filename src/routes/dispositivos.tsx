import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { AppShell } from "@/components/netschool/AppShell";
import { CrudPage } from "@/components/netschool/CrudPage";
import type { Column } from "@/components/netschool/DataTable";
import { useDemoSession } from "@/components/netschool/DemoSession";
import { FilterSelect, toOptions } from "@/components/netschool/FilterSelect";
import { useRows } from "@/lib/db";
import { DEVICE_STATUS, DEVICE_TYPES, validateDevice } from "@/lib/device-rules";
import type { Device, Maintenance } from "@/lib/netschool";
import { lookup, refOptions } from "@/lib/netschool-options";
import { usePointsData } from "@/lib/usePointsData";

export const Route = createFileRoute("/dispositivos")({
  head: () => ({ meta: [{ title: "Dispositivos — NetSchool" }, { name: "description", content: "Cadastro dos dispositivos conectados à rede escolar." }] }),
  component: DispositivosPage,
});

function DispositivosPage() {
  const { isManager } = useDemoSession();
  const { sectors, racks, points } = usePointsData();
  const { data: maints = [] } = useRows<Maintenance>("maintenances");
  const [type, setType] = useState("");
  const [sector, setSector] = useState("");
  const [status, setStatus] = useState("");
  const sectorMap = lookup(sectors);
  const pointMap = lookup(points);

  const columns: Column<Device>[] = [
    { key: "name", header: "Nome", render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: "device_type", header: "Tipo", render: (r) => DEVICE_TYPES[r.device_type as keyof typeof DEVICE_TYPES] ?? r.device_type },
    { key: "asset_tag", header: "Patrimônio", render: (r) => r.asset_tag ?? "—" },
    { key: "ip_address", header: "IP", render: (r) => <span className="font-mono text-xs">{r.ip_address ?? "—"}</span> },
    { key: "mac_address", header: "MAC", render: (r) => <span className="font-mono text-xs">{r.mac_address ?? "—"}</span> },
    { key: "sector_id", header: "Setor", render: (r) => (r.sector_id ? sectorMap.get(r.sector_id)?.name : null) ?? "—" },
    { key: "network_point_id", header: "Ponto", render: (r) => (r.network_point_id ? pointMap.get(r.network_point_id)?.code : null) ?? "—" },
    { key: "status", header: "Estado", render: (r) => DEVICE_STATUS[r.status as keyof typeof DEVICE_STATUS] ?? r.status },
    { key: "maint", header: "Manutenções", render: (r) => maints.filter((m) => m.device_id === r.id).length },
  ];

  return (
    <AppShell>
      <CrudPage<Device>
        table="devices"
        label="Dispositivo"
        title="Dispositivos"
        description="Computadores, impressoras, câmeras e demais equipamentos ligados à rede. Pesquise por nome, patrimônio, IP ou MAC."
        searchKeys={["name", "asset_tag", "ip_address", "mac_address", "model"]}
        columns={columns}
        filter={(r) => (!type || r.device_type === type) && (!sector || r.sector_id === sector) && (!status || r.status === status)}
        extraContent={
          <div className="mb-4 flex flex-wrap gap-3">
            <FilterSelect label="Tipo" value={type} onChange={setType} options={toOptions(DEVICE_TYPES)} />
            <FilterSelect label="Setor" value={sector} onChange={setSector} options={refOptions(sectors)} />
            <FilterSelect label="Estado" value={status} onChange={setStatus} options={toOptions(DEVICE_STATUS)} />
          </div>
        }
        validate={(values) => validateDevice(values)}
        fields={[
          { name: "name", label: "Nome", required: true, placeholder: "PC-LAB01-03" },
          { name: "device_type", label: "Tipo", type: "select", required: true, options: toOptions(DEVICE_TYPES) },
          { name: "manufacturer", label: "Fabricante" },
          { name: "model", label: "Modelo" },
          { name: "asset_tag", label: "Patrimônio" },
          { name: "status", label: "Estado", type: "select", required: true, options: toOptions(DEVICE_STATUS) },
          { name: "ip_address", label: "IP", placeholder: "192.168.0.10" },
          { name: "mac_address", label: "MAC", placeholder: "AA:BB:CC:DD:EE:FF" },
          { name: "sector_id", label: "Sala/setor", type: "select", options: refOptions(sectors) },
          { name: "rack_id", label: "Rack", type: "select", options: refOptions(racks) },
          { name: "network_point_id", label: "Ponto de rede", type: "select", options: refOptions(points) },
          { name: "notes", label: "Observações", type: "textarea", colSpan: 2 },
        ]}
        readOnly={!isManager}
      />
    </AppShell>
  );
}
