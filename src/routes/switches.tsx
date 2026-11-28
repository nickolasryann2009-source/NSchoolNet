
import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/netschool/AppShell";
import { CrudPage } from "@/components/netschool/CrudPage";
import type { Column } from "@/components/netschool/DataTable";
import { useDemoSession } from "@/components/netschool/DemoSession";
import type { Switch } from "@/lib/netschool";
import { refOptions } from "@/lib/netschool-options";
import { PortPanel } from "@/components/netschool/PortPanel";
import { usePointsData } from "@/lib/usePointsData";

export const Route = createFileRoute("/switches")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Switches — NetSchool" },
      {
        name: "description",
        content: "Cadastro dos switches: modelo, rack, portas, IP de gerenciamento e portas em uso.",
      },
      { property: "og:title", content: "Switches — NetSchool" },
      { property: "og:description", content: "Cadastro dos switches da rede escolar." },
    ],
  }),
  component: SwitchesPage,
});

function SwitchesPage() {
  const { role } = useDemoSession();
  const isManager = role === "manager";

  const { racks, points, switches } = usePointsData();
  const rackMap = new Map(racks.map((rack) => [rack.id, rack]));

  const columns: Column<Switch>[] = [
    {
      key: "code",
      header: "Identificação",
      render: (row) => (
        <span className="code-chip font-semibold">{row.code}</span>
      ),
    },
    {
      key: "model",
      header: "Modelo",
      render: (row) => row.model ?? "—",
    },
    {
      key: "rack",
      header: "Rack",
      render: (row) =>
        row.rack_id ? (rackMap.get(row.rack_id)?.code ?? "—") : "—",
    },
    { key: "port_count", header: "Portas" },
    {
      key: "management_ip",
      header: "IP de gerenciamento",
      render: (row) => row.management_ip ?? "—",
    },
    {
      key: "used",
      header: "Portas em uso",
      render: (row) => {
        const used = points.filter((point) => point.switch_id === row.id);

        return (
          <span className="text-muted-foreground">
            {used.length} ·{" "}
            {used.length > 0
              ? used
                  .map((point) => point.switch_port)
                  .filter((port) => port !== null)
                  .sort((a, b) => (a as number) - (b as number))
                  .join(", ")
              : "nenhuma"}
          </span>
        );
      },
    },
  ];

  return (
    <AppShell>
      <CrudPage<Switch>
        table="switches"
        label="Switch"
        title="Switches"
        description="Switches da rede e as portas ocupadas pelos pontos de rede cadastrados."
        searchKeys={["code", "model", "management_ip"]}
        columns={columns}
        fields={[
          {
            name: "code",
            label: "Identificação",
            required: true,
            placeholder: "SW01",
          },
          {
            name: "model",
            label: "Modelo",
            placeholder: "Cisco 2960",
          },
          {
            name: "rack_id",
            label: "Rack",
            type: "select",
            options: refOptions(racks),
          },
          {
            name: "port_count",
            label: "Quantidade de portas",
            type: "number",
            required: true,
          },
          {
            name: "management_ip",
            label: "IP de gerenciamento",
            placeholder: "192.168.0.10",
          },
          {
            name: "notes",
            label: "Observações",
            type: "textarea",
          },
        ]}
        extraContent={<PortPanel kind="switch" equipments={switches} points={points} canEdit={isManager} />}
        readOnly={!isManager}
      />
    </AppShell>
  );
}
