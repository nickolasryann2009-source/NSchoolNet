import { createFileRoute } from "@tanstack/react-router";
import { Printer } from "lucide-react";
import { useState } from "react";

import { AppShell } from "@/components/netschool/AppShell";
import { PageHeader } from "@/components/netschool/PageHeader";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePointsData } from "@/lib/usePointsData";

export const Route = createFileRoute("/etiquetas")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Etiquetas — NetSchool" },
      {
        name: "description",
        content:
          "Gerador de etiquetas de identificação dos pontos de rede, pronto para impressão.",
      },
      { property: "og:title", content: "Etiquetas — NetSchool" },
      { property: "og:description", content: "Gerador de etiquetas de identificação de pontos de rede." },
    ],
  }),
  component: EtiquetasPage,
});

function EtiquetasPage() {
  const { points, isLoading } = usePointsData();
  const [selected, setSelected] = useState<string[]>([]);
  const [projectName, setProjectName] = useState("");

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));

  const labels = points.filter((point) => selected.includes(point.id));

  return (
    <AppShell>
      <div className="print:hidden">
        <PageHeader
          title="Etiquetas"
          description="Selecione os pontos e gere uma folha de etiquetas pronta para impressão."
          actions={
            <Button onClick={() => window.print()} disabled={labels.length === 0}>
              <Printer className="size-4" /> Imprimir seleção
            </Button>
          }
        />

        <div className="surface-card mb-4 p-4">
          <Label htmlFor="project" className="mb-1.5 block">
            Nome da escola/projeto exibido na etiqueta
          </Label>
          <Input
            id="project"
            value={projectName}
            placeholder="Informe o nome da escola ou do projeto"
            onChange={(event) => setProjectName(event.target.value)}
            className="max-w-md"
          />
        </div>

        <div className="surface-card mb-6 divide-y divide-border">
          {isLoading ? (
            <p className="p-4 text-sm text-muted-foreground">Carregando pontos...</p>
          ) : points.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              Cadastre pontos de rede para gerar etiquetas.
            </p>
          ) : (
            points.map((point) => (
              <label key={point.id} className="flex cursor-pointer items-center gap-3 p-3 text-sm">
                <Checkbox checked={selected.includes(point.id)} onCheckedChange={() => toggle(point.id)} />
                <span className="code-chip font-semibold">{point.code}</span>
                <span className="text-muted-foreground">
                  {point.sectorName} · {point.rackCode} · {point.panelCode}/{point.patch_panel_port ?? "—"} ·{" "}
                  {point.categoryLabel}
                </span>
              </label>
            ))
          )}
        </div>
      </div>

      {labels.length > 0 ? (
        <section>
          <h2 className="mb-3 text-lg font-semibold print:hidden">
            Pré-visualização ({labels.length} etiqueta(s))
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {labels.map((point) => (
              <article key={point.id} className="rounded-lg border border-foreground/30 bg-card p-3">
                <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {projectName || "NetSchool — Rede Estruturada"}
                </p>
                <p className="code-chip mt-1 text-lg font-bold text-foreground">{point.code}</p>
                <dl className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-foreground">
                  <div>
                    <dt className="text-muted-foreground">Rack</dt>
                    <dd className="font-medium">{point.rackCode}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Patch panel</dt>
                    <dd className="font-medium">{point.panelCode}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Porta</dt>
                    <dd className="font-medium">{point.patch_panel_port ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Categoria</dt>
                    <dd className="font-medium">{point.categoryLabel}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </AppShell>
  );
}
