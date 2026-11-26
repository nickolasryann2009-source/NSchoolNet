
import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { AppShell } from "@/components/netschool/AppShell";
import { ConfirmDelete } from "@/components/netschool/ConfirmDelete";
import { DataTable, type Column } from "@/components/netschool/DataTable";
import { PageHeader } from "@/components/netschool/PageHeader";
import { ResultBadge } from "@/components/netschool/ResultBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useDemoSession } from "@/components/netschool/DemoSession";
import { useDeleteRow } from "@/lib/db";
import { CABLE_CATEGORIES, CABLE_CATEGORY_LABELS } from "@/lib/netschool";
import { usePointsData, type EnrichedPoint } from "@/lib/usePointsData";

export const Route = createFileRoute("/inventario")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Inventário — NetSchool" },
      {
        name: "description",
        content:
          "Inventário completo da rede estruturada escolar com pesquisa, filtros, ordenação e detalhes de cada ponto.",
      },
      { property: "og:title", content: "Inventário — NetSchool" },
      { property: "og:description", content: "Inventário completo da rede estruturada escolar." },
    ],
  }),
  component: InventarioPage,
});

const selectClass =
  "h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground focus:ring-2 focus:ring-ring focus:outline-none";

function InventarioPage() {
  const { role } = useDemoSession();
  const isManager = role === "manager";

  const { points, racks, isLoading } = usePointsData();
  const remove = useDeleteRow("network_points", "Ponto de rede");

  const [search, setSearch] = useState("");
  const [rackFilter, setRackFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortKey, setSortKey] = useState("code");
  const [sortAsc, setSortAsc] = useState(true);
  const [detail, setDetail] = useState<EnrichedPoint | null>(null);
  const [deleting, setDeleting] = useState<EnrichedPoint | null>(null);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();

    const filtered = points.filter((point) => {
      if (rackFilter && point.rack_id !== rackFilter) return false;
      if (categoryFilter && point.cable_category !== categoryFilter) return false;
      if (statusFilter && point.result !== statusFilter) return false;
      if (!term) return true;

      return [
        point.code,
        point.sectorName,
        point.rackCode,
        point.panelCode,
        point.switchCode,
        point.description,
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(term)
      );
    });

    return [...filtered].sort((a, b) => {
      const av = String((a as any)[sortKey] ?? "");
      const bv = String((b as any)[sortKey] ?? "");

      return sortAsc
        ? av.localeCompare(bv, "pt-BR", { numeric: true })
        : bv.localeCompare(av, "pt-BR", { numeric: true });
    });
  }, [
    points,
    search,
    rackFilter,
    categoryFilter,
    statusFilter,
    sortKey,
    sortAsc,
  ]);

  const columns: Column<EnrichedPoint>[] = [
    {
      key: "code",
      header: "Ponto",
      render: (row) => (
        <span className="code-chip font-semibold">{row.code}</span>
      ),
    },
    { key: "sectorName", header: "Sala/Setor" },
    { key: "rackCode", header: "Rack" },
    { key: "panelCode", header: "Patch panel" },
    {
      key: "patch_panel_port",
      header: "Porta PP",
      render: (row) => row.patch_panel_port ?? "—",
    },
    { key: "switchCode", header: "Switch" },
    {
      key: "switch_port",
      header: "Porta SW",
      render: (row) => row.switch_port ?? "—",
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
      <PageHeader
        title="Inventário"
        description="Toda a infraestrutura cadastrada, com o caminho de cada ponto até o switch."
        actions={
          isManager ? (
            <Button asChild variant="secondary">
              <Link to="/pontos">Cadastrar ponto</Link>
            </Button>
          ) : undefined
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          placeholder="Pesquisar ponto, sala, rack..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          className={selectClass}
          value={rackFilter}
          onChange={(e) => setRackFilter(e.target.value)}
        >
          <option value="">Todos os racks</option>
          {racks.map((rack) => (
            <option key={rack.id} value={rack.id}>
              {rack.code}
            </option>
          ))}
        </select>

        <select
          className={selectClass}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">Todas as categorias</option>
          {CABLE_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {CABLE_CATEGORY_LABELS[category]}
            </option>
          ))}
        </select>

        <select
          className={selectClass}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Todas as situações</option>
          <option value="PASS">PASS</option>
          <option value="FAIL">FAIL</option>
          <option value="PENDENTE">Não certificado</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={isLoading}
        sortKey={sortKey}
        sortAsc={sortAsc}
        onSort={(key) => {
          if (key === sortKey) {
            setSortAsc((prev) => !prev);
          } else {
            setSortKey(key);
            setSortAsc(true);
          }
        }}
        emptyMessage="Nenhum ponto de rede encontrado com os filtros atuais."
        actions={(row) => (
          <div className="flex justify-end gap-1">
            <Button
              size="icon"
              variant="ghost"
              aria-label="Detalhes"
              onClick={() => setDetail(row)}
            >
              <Eye className="size-4" />
            </Button>

            {isManager && (
              <>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Editar"
                  asChild
                >
                  <Link to="/pontos">
                    <Pencil className="size-4" />
                  </Link>
                </Button>

                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Excluir"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleting(row)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </>
            )}
          </div>
        )}
      />

      <Dialog
        open={detail !== null}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ponto {detail?.code}</DialogTitle>
            <DialogDescription>
              Caminho completo do enlace cadastrado.
            </DialogDescription>
          </DialogHeader>

          {detail ? (
            <dl className="grid grid-cols-2 gap-3 text-sm">
              {[
                ["Sala/Setor", detail.sectorName],
                ["Descrição", detail.description ?? "—"],
                ["Rack", detail.rackCode],
                [
                  "Patch panel",
                  `${detail.panelCode} / porta ${detail.patch_panel_port ?? "—"}`,
                ],
                [
                  "Switch",
                  `${detail.switchCode} / porta ${detail.switch_port ?? "—"}`,
                ],
                ["Categoria do cabo", detail.categoryLabel],
                [
                  "Último teste",
                  detail.lastTestedAt ?? "Sem teste registrado",
                ],
                ["Observações", detail.notes ?? "—"],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                    {label}
                  </dt>
                  <dd className="mt-0.5 text-foreground">{value}</dd>
                </div>
              ))}

              <div className="col-span-2">
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                  Certificação
                </dt>
                <dd className="mt-1">
                  <ResultBadge result={detail.result} />
                </dd>
              </div>
            </dl>
          ) : null}
        </DialogContent>
      </Dialog>

      {isManager && (
        <ConfirmDelete
          open={deleting !== null}
          onOpenChange={(open) => {
            if (!open) setDeleting(null);
          }}
          itemLabel={deleting?.code}
          onConfirm={() => {
            if (deleting) remove.mutate(deleting.id);
            setDeleting(null);
          }}
        />
      )}
    </AppShell>
  );
}
