import { createFileRoute } from "@tanstack/react-router";
import { Printer } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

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

const LABEL_SIZES = [
  { id: "70x37", label: "70 × 37 mm (3 por linha no A4)", width: 70, height: 37 },
  { id: "63x38", label: "63,5 × 38,1 mm (Pimaco 6180)", width: 63.5, height: 38.1 },
  { id: "50x25", label: "50 × 25 mm (compacta)", width: 50, height: 25 },
  { id: "90x50", label: "90 × 50 mm (grande)", width: 90, height: 50 },
] as const;

type PrintLayout = "sheet" | "single";
type PrintColor = "color" | "bw";

const GAP_OPTIONS = [0, 2, 3, 5] as const;

function EtiquetasPage() {
  const { points, isLoading } = usePointsData();
  const [selected, setSelected] = useState<string[]>([]);
  const [projectName, setProjectName] = useState("");
  const [sizeId, setSizeId] = useState<string>(LABEL_SIZES[0].id);
  const [gap, setGap] = useState<number>(3);
  const [layout, setLayout] = useState<PrintLayout>("sheet");
  const [colorMode, setColorMode] = useState<PrintColor>("color");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const size = LABEL_SIZES.find((item) => item.id === sizeId) ?? LABEL_SIZES[0];
  const compact = size.height < 30;

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));

  const allSelected = points.length > 0 && selected.length === points.length;
  const toggleAll = () => setSelected(allSelected ? [] : points.map((point) => point.id));

  const labels = points.filter((point) => selected.includes(point.id));
  const title = projectName.trim() || "NetSchool — Rede Estruturada";

  const isColor = colorMode === "color";
  const labelStyle: CSSProperties = {
    width: `${size.width}mm`,
    height: `${size.height}mm`,
    padding: compact ? "1.5mm" : "2.5mm",
    boxSizing: "border-box",
    backgroundColor: "#fff",
    color: "#000",
    border: `0.3mm solid ${isColor ? "#1d4ed8" : "#000"}`,
    borderLeft: isColor ? "2.5mm solid #1d4ed8" : "0.3mm solid #000",
  };
  const pageCss =
    layout === "single"
      ? `@page { size: ${size.width}mm ${size.height}mm; margin: 0; }`
      : `@page { size: A4 portrait; margin: 8mm; }`;
  const renderLabel = (point: (typeof labels)[number]) => (
    <article
                key={point.id}
                className="label-card flex flex-col overflow-hidden"
                style={labelStyle}
              >
                <p className="truncate font-semibold uppercase tracking-wide" style={{ fontSize: compact ? "5pt" : "6.5pt", color: isColor ? "#1d4ed8" : "#000" }}>
                  {title}
                </p>
                <p className="code-chip truncate font-bold leading-tight" style={{ fontSize: compact ? "10pt" : "14pt" }}>
                  {point.code}
                </p>
                <dl
                  className="mt-auto grid grid-cols-4 gap-x-[1.5mm] leading-tight"
                  style={{ fontSize: compact ? "5pt" : "6.5pt" }}
                >
                  <div className="col-span-4 min-w-0">
                    <dt className="sr-only">Sala/Setor</dt>
                    <dd className="truncate">{point.sectorName}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="opacity-70">Rack</dt>
                    <dd className="truncate font-semibold">{point.rackCode}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="opacity-70">Patch</dt>
                    <dd className="truncate font-semibold">{point.panelCode}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="opacity-70">Porta</dt>
                    <dd className="truncate font-semibold">{point.patch_panel_port ?? "—"}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="opacity-70">Cabo</dt>
                    <dd className="truncate font-semibold">{point.categoryLabel}</dd>
                  </div>
                </dl>
              </article>
  );

  return (
    <AppShell>
      <div className="print:hidden">
        <PageHeader
          title="Etiquetas"
          description="Selecione os pontos, confira a prévia e imprima somente as etiquetas escolhidas."
          actions={
            <Button onClick={() => window.print()} disabled={labels.length === 0}>
              <Printer className="size-4" /> Imprimir {labels.length > 0 ? `(${labels.length})` : "seleção"}
            </Button>
          }
        />

        <div className="surface-card mb-4 grid gap-4 p-4 sm:grid-cols-3">
          <div className="sm:col-span-3">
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
          <div className="sm:col-span-2">
            <Label htmlFor="label-size" className="mb-1.5 block">
              Tamanho da etiqueta
            </Label>
            <select
              id="label-size"
              value={sizeId}
              onChange={(event) => setSizeId(event.target.value)}
              className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus:ring-2 focus:ring-ring focus:outline-none"
            >
              {LABEL_SIZES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="label-gap" className="mb-1.5 block">
              Espaçamento entre etiquetas
            </Label>
            <select
              id="label-gap"
              value={gap}
              onChange={(event) => setGap(Number(event.target.value))}
              className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus:ring-2 focus:ring-ring focus:outline-none"
            >
              {GAP_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value === 0 ? "Sem espaço" : `${value} mm`}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="surface-card mb-4 grid gap-4 p-4 sm:grid-cols-2">
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Formato de impressão</legend>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant={layout === "sheet" ? "default" : "outline"} onClick={() => setLayout("sheet")}>
                Folha A4 (várias por folha)
              </Button>
              <Button type="button" size="sm" variant={layout === "single" ? "default" : "outline"} onClick={() => setLayout("single")}>
                Impressora de etiquetas (1 por página)
              </Button>
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Cores</legend>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant={colorMode === "color" ? "default" : "outline"} onClick={() => setColorMode("color")}>
                Colorida
              </Button>
              <Button type="button" size="sm" variant={colorMode === "bw" ? "default" : "outline"} onClick={() => setColorMode("bw")}>
                Preto e branco
              </Button>
            </div>
          </fieldset>
        </div>

        <div className="surface-card mb-6 divide-y divide-border">
          {isLoading ? (
            <p className="p-4 text-sm text-muted-foreground">Carregando pontos...</p>
          ) : points.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              Cadastre pontos de rede para gerar etiquetas.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3 bg-muted/50 p-3 text-sm font-medium">
                <label className="flex cursor-pointer items-center gap-3">
                  <Checkbox checked={allSelected} onCheckedChange={toggleAll} />
                  Selecionar todos ({selected.length}/{points.length})
                </label>
                <Button type="button" size="sm" variant="outline" className="ml-auto" onClick={() => setSelected(points.map((p) => p.id))}>
                  Marcar todas
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setSelected([])} disabled={selected.length === 0}>
                  Desmarcar todas
                </Button>
              </div>
              {points.map((point) => (
                <label key={point.id} className="flex cursor-pointer flex-wrap items-center gap-3 p-3 text-sm">
                  <Checkbox checked={selected.includes(point.id)} onCheckedChange={() => toggle(point.id)} />
                  <span className="code-chip font-semibold text-foreground">{point.code}</span>
                  <span className="text-muted-foreground">
                    {point.sectorName} · {point.rackCode} · {point.panelCode}/{point.patch_panel_port ?? "—"} ·{" "}
                    {point.categoryLabel}
                  </span>
                </label>
              ))}
            </>
          )}
        </div>

        {labels.length > 0 ? (
          <h2 className="mb-3 text-lg font-semibold">
            Prévia de impressão ({labels.length} etiqueta(s)) — tamanho real {size.width} × {size.height} mm
          </h2>
        ) : null}
      </div>

      {labels.length > 0 ? (
        <section aria-label="Prévia das etiquetas" className="label-sheet overflow-x-auto rounded-lg border border-border p-[5mm]">
          <div className="grid justify-start" style={{ gridTemplateColumns: `repeat(auto-fill, ${size.width}mm)`, gap: `${gap}mm` }}>
            {labels.map(renderLabel)}
          </div>
        </section>
      ) : null}

      {mounted && labels.length > 0
        ? createPortal(
            <div className="ns-print-root">
              <style>{pageCss}</style>
              {layout === "sheet" ? (
                <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fill, ${size.width}mm)`, gap: `${gap}mm`, justifyContent: "start" }}>
                  {labels.map(renderLabel)}
                </div>
              ) : (
                labels.map((point, i) => (
                  <div key={point.id} style={{ breakAfter: i < labels.length - 1 ? "page" : "auto", width: `${size.width}mm`, height: `${size.height}mm`, overflow: "hidden" }}>
                    {renderLabel(point)}
                  </div>
                ))
              )}
            </div>,
            document.body,
          )
        : null}
    </AppShell>
  );
}
