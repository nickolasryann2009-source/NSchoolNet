
import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/netschool/AppShell";
import { CrudPage } from "@/components/netschool/CrudPage";
import type { Column } from "@/components/netschool/DataTable";
import { ResultBadge } from "@/components/netschool/ResultBadge";
import { Button } from "@/components/ui/button";
import { useDemoSession } from "@/components/netschool/DemoSession";
import { buildPointCode, type NetworkPoint } from "@/lib/netschool";
import { categoryOptions, refOptions } from "@/lib/netschool-options";
import { validatePointValues } from "@/lib/port-rules";
import { usePointsData, type EnrichedPoint } from "@/lib/usePointsData";

export const Route = createFileRoute("/pontos")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Pontos de Rede — NetSchool" },
      {
        name: "description",
        content:
          "Cadastro dos pontos de rede com nomenclatura padronizada e caminho até patch panel e switch.",
      },
      { property: "og:title", content: "Pontos de Rede — NetSchool" },
      {
        property: "og:description",
        content: "Cadastro dos pontos de rede da escola com código padronizado.",
      },
    ],
  }),
  component: PontosPage,
});

function PontosPage() {
  const { role } = useDemoSession();
  const isManager = role === "manager";

  const { points, rawPoints, sectors, racks, panels, switches } = usePointsData();

  const columns: Column<EnrichedPoint>[] = [
    {
      key: "code",
      header: "Código do ponto",
      render: (row) => <span className="code-chip font-semibold">{row.code}</span>,
    },
    { key: "sectorName", header: "Sala/Setor" },
    {
      key: "description",
      header: "Descrição",
      render: (row) => row.description ?? "—",
    },
    {
      key: "path",
      header: "Caminho",
      render: (row) => (
        <span className="text-muted-foreground">
          {row.panelCode}/{row.patch_panel_port ?? "—"} → {row.switchCode}/{row.switch_port ?? "—"}
        </span>
      ),
    },
    { key: "categoryLabel", header: "Categoria" },
    {
      key: "result",
      header: "Certificação",
      render: (row) => <ResultBadge result={row.result} />,
    },
  ];

  return (
    <AppShell>
      <CrudPage<NetworkPoint & EnrichedPoint>
        table="network_points"
        label="Ponto de rede"
        title="Pontos de Rede"
        description="Cada ponto registra o caminho completo: tomada → patch panel/porta → switch/porta → categoria do cabo."
        formDescription="Use a nomenclatura padronizada RACK-PATCHPANEL-PORTA (exemplo: R01-PP01-P12)."
        searchKeys={["code", "description", "sectorName"]}
        columns={columns as Column<NetworkPoint & EnrichedPoint>[]}
        fields={[
          {
            name: "code",
            label: "Código do ponto",
            required: true,
            placeholder: "R01-PP01-P12",
            help: "Padrão: código do rack + patch panel + porta.",
          },
          {
            name: "sector_id",
            label: "Sala/Setor",
            type: "select",
            options: refOptions(sectors),
          },
          {
            name: "description",
            label: "Descrição",
            placeholder: "Tomada ao lado da lousa",
          },
          {
            name: "rack_id",
            label: "Rack",
            type: "select",
            options: refOptions(racks),
          },
          {
            name: "patch_panel_id",
            label: "Patch panel",
            type: "select",
            options: refOptions(panels),
            help: "Opcional — pode ser associado depois.",
          },
          {
            name: "patch_panel_port",
            label: "Porta do patch panel",
            type: "number",
          },
          {
            name: "switch_id",
            label: "Switch",
            type: "select",
            options: refOptions(switches),
            help: "Opcional — pode ser associado depois.",
          },
          {
            name: "switch_port",
            label: "Porta do switch",
            type: "number",
          },
          {
            name: "cable_category",
            label: "Categoria do cabo",
            type: "select",
            required: true,
            options: categoryOptions,
          },
          {
            name: "notes",
            label: "Observações",
            type: "textarea",
          },
        ]}
        formFooter={
          isManager
            ? (values, setValue) => (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    const rack = racks.find((item) => item.id === values["rack_id"]);
                    const panel = panels.find((item) => item.id === values["patch_panel_id"]);
                    const code = buildPointCode(
                      rack?.code,
                      panel?.code,
                      values["patch_panel_port"]
                    );
                    if (code) setValue("code", code);
                  }}
                >
                  Gerar código padronizado
                </Button>
              )
            : undefined
        }
        validate={(values, editingId) =>
          validatePointValues(values, { editingId, points: rawPoints, panels, switches })
        }
        readOnly={!isManager}
      />
    </AppShell>
  );
}
