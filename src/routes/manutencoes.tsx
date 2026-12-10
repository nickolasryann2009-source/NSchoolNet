import { CheckCircle2, Clock, Wrench } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { AppShell } from "@/components/netschool/AppShell";
import { CrudPage } from "@/components/netschool/CrudPage";
import type { Column } from "@/components/netschool/DataTable";
import { useDemoSession } from "@/components/netschool/DemoSession";
import { FilterSelect, toOptions } from "@/components/netschool/FilterSelect";
import { StatCard } from "@/components/netschool/StatCard";
import { Input } from "@/components/ui/input";
import { useRows } from "@/lib/db";
import { MAINT_PRIORITY, MAINT_STATUS, validateMaintenance } from "@/lib/maintenance-rules";
import type { Device, Maintenance } from "@/lib/netschool";
import { lookup, refOptions } from "@/lib/netschool-options";
import { usePointsData } from "@/lib/usePointsData";

export const Route = createFileRoute("/manutencoes")({
  head: () => ({ meta: [{ title: "Manutenções — NetSchool" }, { name: "description", content: "Histórico de manutenções dos dispositivos da rede." }] }),
  component: ManutencoesPage,
});

function fmt(d: string | null) {
  return d ? new Date(`${d}T00:00:00`).toLocaleDateString("pt-BR") : "—";
}

function ManutencoesPage() {
  const { isManager } = useDemoSession();
  const { sectors } = usePointsData();
  const { data: devices = [] } = useRows<Device>("devices");
  const { data: rows = [] } = useRows<Maintenance>("maintenances");
  const deviceMap = lookup(devices);
  const [device, setDevice] = useState("");
  const [sector, setSector] = useState("");
  const [priority, setPriority] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const count = (s: string) => rows.filter((r) => r.status === s).length;
  const deviceOptions = devices.map((d) => ({ value: d.id, label: d.asset_tag ? `${d.name} (${d.asset_tag})` : d.name }));

  const columns: Column<Maintenance>[] = [
    { key: "opened_at", header: "Abertura", render: (r) => fmt(r.opened_at) },
    { key: "device_id", header: "Dispositivo", render: (r) => <span className="font-semibold">{deviceMap.get(r.device_id)?.name ?? "—"}</span> },
    { key: "problem", header: "Problema" },
    { key: "responsible", header: "Responsável", render: (r) => r.responsible ?? "—" },
    { key: "priority", header: "Prioridade", render: (r) => MAINT_PRIORITY[r.priority as keyof typeof MAINT_PRIORITY] ?? r.priority },
    { key: "status", header: "Status", render: (r) => MAINT_STATUS[r.status as keyof typeof MAINT_STATUS] ?? r.status },
    { key: "closed_at", header: "Conclusão", render: (r) => fmt(r.closed_at) },
  ];

  return (
    <AppShell>
      <CrudPage<Maintenance>
        table="maintenances"
        label="Manutenção"
        title="Manutenções"
        description="Histórico de todos os atendimentos realizados nos dispositivos."
        searchKeys={["problem", "responsible", "solution"]}
        columns={columns}
        filter={(r) =>
          (!device || r.device_id === device) &&
          (!sector || deviceMap.get(r.device_id)?.sector_id === sector) &&
          (!priority || r.priority === priority) &&
          (!status || r.status === status) &&
          (!from || r.opened_at >= from) &&
          (!to || r.opened_at <= to)
        }
        extraContent={
          <>
            <div className="mb-4 grid gap-4 sm:grid-cols-3">
              <StatCard label="Aguardando" value={count("AGUARDANDO")} icon={Clock} />
              <StatCard label="Em manutenção" value={count("EM_MANUTENCAO")} icon={Wrench} />
              <StatCard label="Resolvido" value={count("RESOLVIDO")} icon={CheckCircle2} tone="success" />
            </div>
            <div className="mb-4 flex flex-wrap gap-3">
              <FilterSelect label="Dispositivo" value={device} onChange={setDevice} options={deviceOptions} />
              <FilterSelect label="Setor" value={sector} onChange={setSector} options={refOptions(sectors)} />
              <FilterSelect label="Prioridade" value={priority} onChange={setPriority} options={toOptions(MAINT_PRIORITY)} />
              <FilterSelect label="Status" value={status} onChange={setStatus} options={toOptions(MAINT_STATUS)} />
              <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">De<Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 bg-card" /></label>
              <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">Até<Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 bg-card" /></label>
            </div>
          </>
        }
        validate={(values) => validateMaintenance(values)}
        fields={[
          { name: "device_id", label: "Dispositivo", type: "select", required: true, options: deviceOptions },
          { name: "opened_at", label: "Data de abertura", type: "date", required: true },
          { name: "problem", label: "Problema relatado", type: "textarea", required: true, colSpan: 2 },
          { name: "responsible", label: "Responsável" },
          { name: "priority", label: "Prioridade", type: "select", required: true, options: toOptions(MAINT_PRIORITY) },
          { name: "status", label: "Status", type: "select", required: true, options: toOptions(MAINT_STATUS) },
          { name: "closed_at", label: "Data de conclusão", type: "date" },
          { name: "solution", label: "Solução aplicada", type: "textarea", colSpan: 2 },
          { name: "notes", label: "Observações", type: "textarea", colSpan: 2 },
        ]}
        readOnly={!isManager}
      />
    </AppShell>
  );
}
