
import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/netschool/AppShell";
import { CrudPage } from "@/components/netschool/CrudPage";
import type { Column } from "@/components/netschool/DataTable";
import { useDemoSession } from "@/components/netschool/DemoSession";
import { CABLE_CATEGORY_LABELS, type PatchPanel } from "@/lib/netschool";
import { categoryOptions, refOptions } from "@/lib/netschool-options";
import { PortPanel } from "@/components/netschool/PortPanel";
import { usePointsData } from "@/lib/usePointsData";

export const Route = createFileRoute("/patch-panels")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Patch Panels — NetSchool" },
      {
        name: "description",
        content: "Cadastro dos patch panels, rack de instalação, quantidade de portas e categoria.",
      },
      { property: "og:title", content: "Patch Panels — NetSchool" },
      { property: "og:description", content: "Cadastro dos patch panels da rede escolar." },
    ],
  }),
  component: PatchPanelsPage,
});

function PatchPanelsPage() {
  const { role } = useDemoSession();
  const isManager = role === "manager";

  const { racks, points, panels } = usePointsData();
  const rackMap = new Map(racks.map((rack) => [rack.id, rack]));

  const columns: Column<PatchPanel>[] = [
    {
      key: "code",
      header: "Código",
      render: (row) => (
        <span className="code-chip font-semibold">{row.code}</span>
      ),
    },
    {
      key: "name",
      header: "Nome",
      render: (row) => row.name ?? "—",
    },
    {
      key: "rack",
      header: "Rack",
      render: (row) =>
        row.rack_id ? (rackMap.get(row.rack_id)?.code ?? "—") : "—",
    },
    { key: "port_count", header: "Portas" },
    {
      key: "category",
      header: "Categoria",
      render: (row) =>
        row.category ? CABLE_CATEGORY_LABELS[row.category] : "—",
    },
    {
      key: "used",
      header: "Portas em uso",
      render: (row) =>
        points.filter((point) => point.patch_panel_id === row.id).length,
    },
  ];

  return (
    <AppShell>
      <CrudPage<PatchPanel>
        table="patch_panels"
        label="Patch panel"
        title="Patch Panels"
        description="Patch panels instalados nos racks e suas portas utilizadas pelos pontos de rede."
        searchKeys={["code", "name"]}
        columns={columns}
        fields={[
          { name: "code", label: "Código", required: true, placeholder: "PP01" },
          {
            name: "name",
            label: "Nome/identificação",
            placeholder: "Patch panel 24p — Rack 01",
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
            name: "category",
            label: "Categoria do cabo",
            type: "select",
            options: categoryOptions,
          },
          { name: "notes", label: "Observações", type: "textarea" },
        ]}
        extraContent={<PortPanel kind="panel" equipments={panels} points={points} canEdit={isManager} />}
        readOnly={!isManager}
      />
    </AppShell>
  );
}