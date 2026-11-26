
import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/netschool/AppShell";
import { CrudPage } from "@/components/netschool/CrudPage";
import type { Column } from "@/components/netschool/DataTable";
import { useDemoSession } from "@/components/netschool/DemoSession";
import type { Rack } from "@/lib/netschool";
import { usePointsData } from "@/lib/usePointsData";

export const Route = createFileRoute("/racks")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Racks — NetSchool" },
      {
        name: "description",
        content: "Cadastro de racks da rede estruturada escolar: código, localização e altura em U.",
      },
      { property: "og:title", content: "Racks — NetSchool" },
      {
        property: "og:description",
        content: "Cadastro de racks da rede estruturada escolar.",
      },
    ],
  }),
  component: RacksPage,
});

function RacksPage() {
  const { role } = useDemoSession();
  const isManager = role === "manager";

  const { panels, switches, points } = usePointsData();

  const columns: Column<Rack>[] = [
    {
      key: "code",
      header: "Código",
      render: (row) => (
        <span className="code-chip font-semibold">{row.code}</span>
      ),
    },
    { key: "name", header: "Nome" },
    {
      key: "location",
      header: "Localização",
      render: (row) => row.location ?? "—",
    },
    {
      key: "size_u",
      header: "Altura (U)",
      render: (row) => row.size_u ?? "—",
    },
    {
      key: "equipment",
      header: "Equipamentos associados",
      render: (row) => {
        const panelCount = panels.filter((p) => p.rack_id === row.id).length;
        const switchCount = switches.filter((s) => s.rack_id === row.id).length;
        const pointCount = points.filter((p) => p.rack_id === row.id).length;

        return (
          <span className="text-muted-foreground">
            {panelCount} patch panel(s) · {switchCount} switch(es) · {pointCount} ponto(s)
          </span>
        );
      },
    },
  ];

  return (
    <AppShell>
      <CrudPage<Rack>
        table="racks"
        label="Rack"
        title="Racks"
        description="Cadastro dos racks e visualização dos equipamentos associados a cada um."
        searchKeys={["code", "name", "location"]}
        columns={columns}
        fields={[
          { name: "code", label: "Código", required: true, placeholder: "R01" },
          { name: "name", label: "Nome/identificação", required: true, placeholder: "Rack principal" },
          { name: "location", label: "Localização", placeholder: "Sala de TI" },
          { name: "size_u", label: "Quantidade de U", type: "number" },
          { name: "notes", label: "Observações", type: "textarea" },
        ]}
        readOnly={!isManager}
      />
    </AppShell>
  );
}