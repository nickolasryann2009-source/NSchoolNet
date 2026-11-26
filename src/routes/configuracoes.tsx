
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { AppShell } from "@/components/netschool/AppShell";
import { ConfirmDelete } from "@/components/netschool/ConfirmDelete";
import { DataTable, type Column } from "@/components/netschool/DataTable";
import { EntityDialog } from "@/components/netschool/EntityDialog";
import { PageHeader } from "@/components/netschool/PageHeader";
import { Button } from "@/components/ui/button";
import { useDemoSession } from "@/components/netschool/DemoSession";
import { useDeleteRow, useRows, useSaveRow } from "@/lib/db";
import {
  CABLE_CATEGORY_LABELS,
  type CertificationCriteria,
  type Sector,
} from "@/lib/netschool";
import { categoryOptions } from "@/lib/netschool-options";

export const Route = createFileRoute("/configuracoes")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Configurações — NetSchool" },
      {
        name: "description",
        content:
          "Cadastro de salas/setores e limites configuráveis usados na validação automática da certificação.",
      },
      { property: "og:title", content: "Configurações — NetSchool" },
      {
        property: "og:description",
        content: "Salas/setores e critérios de certificação configuráveis.",
      },
    ],
  }),
  component: ConfiguracoesPage,
});

function ConfiguracoesPage() {
  const { role } = useDemoSession();
  const isManager = role === "manager";

  const sectors = useRows<Sector>("sectors");
  const criteria = useRows<CertificationCriteria>("certification_criteria");
  const saveSector = useSaveRow("sectors", "Sala/setor");
  const deleteSector = useDeleteRow("sectors", "Sala/setor");
  const saveCriteria = useSaveRow("certification_criteria", "Critério");
  const deleteCriteria = useDeleteRow("certification_criteria", "Critério");

  const [sectorDialog, setSectorDialog] = useState(false);
  const [editingSector, setEditingSector] = useState<Sector | null>(null);
  const [deletingSector, setDeletingSector] = useState<Sector | null>(null);

  const [criteriaDialog, setCriteriaDialog] = useState(false);
  const [editingCriteria, setEditingCriteria] = useState<CertificationCriteria | null>(null);
  const [deletingCriteria, setDeletingCriteria] = useState<CertificationCriteria | null>(null);

  const sectorColumns: Column<Sector>[] = [
    { key: "code", header: "Código", render: (row) => <span className="code-chip font-semibold">{row.code}</span> },
    { key: "name", header: "Sala/Setor" },
    { key: "block", header: "Bloco", render: (row) => row.block ?? "—" },
    { key: "floor", header: "Andar", render: (row) => row.floor ?? "—" },
  ];

  const criteriaColumns: Column<CertificationCriteria>[] = [
    {
      key: "category",
      header: "Categoria",
      render: (row) => <span className="font-semibold">{CABLE_CATEGORY_LABELS[row.category]}</span>,
    },
    { key: "max_length_m", header: "Comprimento máx. (m)", render: (row) => row.max_length_m ?? "não definido" },
    {
      key: "max_insertion_loss_db",
      header: "Perda máx. (dB)",
      render: (row) => row.max_insertion_loss_db ?? "não definido",
    },
    { key: "min_next_db", header: "NEXT mín. (dB)", render: (row) => row.min_next_db ?? "não definido" },
    {
      key: "require_wiremap_ok",
      header: "Exige mapa de fios",
      render: (row) => (row.require_wiremap_ok ? "Sim" : "Não"),
    },
  ];

  return (
    <AppShell>
      <PageHeader
        title="Configurações"
        description="Salas/setores da escola e limites técnicos usados na validação automática dos testes."
      />

      <section className="mb-10">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Salas / Setores</h2>
          {isManager && (
            <Button
              variant="secondary"
              onClick={() => {
                setEditingSector(null);
                setSectorDialog(true);
              }}
            >
              <Plus className="size-4" /> Nova sala/setor
            </Button>
          )}
        </div>
        <DataTable
          columns={sectorColumns}
          rows={sectors.data ?? []}
          loading={sectors.isLoading}
          emptyMessage="Nenhuma sala/setor cadastrada."
          actions={isManager ? (row) => (
            <div className="flex justify-end gap-1">
              <Button
                size="icon"
                variant="ghost"
                aria-label="Editar"
                onClick={() => {
                  setEditingSector(row);
                  setSectorDialog(true);
                }}
              >
                <Pencil className="size-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Excluir"
                className="text-destructive hover:text-destructive"
                onClick={() => setDeletingSector(row)}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ) : undefined}
        />
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Critérios de certificação</h2>
          {isManager && (
            <Button
              variant="secondary"
              onClick={() => {
                setEditingCriteria(null);
                setCriteriaDialog(true);
              }}
            >
              <Plus className="size-4" /> Novo critério
            </Button>
          )}
        </div>
        <p className="mb-3 text-sm text-muted-foreground">
          Os limites começam sem valor definido. Defina-os conforme a norma adotada pela equipe/professor:
          critérios em branco são ignorados na validação automática.
        </p>
        <DataTable
          columns={criteriaColumns}
          rows={criteria.data ?? []}
          loading={criteria.isLoading}
          emptyMessage="Nenhum critério configurado."
          actions={isManager ? (row) => (
            <div className="flex justify-end gap-1">
              <Button
                size="icon"
                variant="ghost"
                aria-label="Editar"
                onClick={() => {
                  setEditingCriteria(row);
                  setCriteriaDialog(true);
                }}
              >
                <Pencil className="size-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Excluir"
                className="text-destructive hover:text-destructive"
                onClick={() => setDeletingCriteria(row)}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ) : undefined}
        />
      </section>

      {isManager && (
        <>
          <EntityDialog
            open={sectorDialog}
            onOpenChange={setSectorDialog}
            title={editingSector ? "Editar sala/setor" : "Nova sala/setor"}
            record={editingSector as Record<string, unknown> | null}
            submitting={saveSector.isPending}
            fields={[
              { name: "code", label: "Código", required: true, placeholder: "S01" },
              { name: "name", label: "Nome", required: true, placeholder: "Sala 01" },
              { name: "block", label: "Bloco" },
              { name: "floor", label: "Andar" },
              { name: "notes", label: "Observações", type: "textarea" },
            ]}
            onSubmit={(values) =>
              saveSector.mutate(
                { id: editingSector?.id, values },
                { onSuccess: () => setSectorDialog(false) },
              )
            }
          />

          <EntityDialog
            open={criteriaDialog}
            onOpenChange={setCriteriaDialog}
            title={editingCriteria ? "Editar critério" : "Novo critério"}
            description="Deixe em branco os limites que ainda não foram definidos pela equipe."
            record={editingCriteria as unknown as Record<string, unknown> | null}
            submitting={saveCriteria.isPending}
            fields={[
              { name: "category", label: "Categoria do cabo", type: "select", required: true, options: categoryOptions },
              { name: "max_length_m", label: "Comprimento máximo (m)", type: "number" },
              { name: "max_insertion_loss_db", label: "Perda de inserção máxima (dB)", type: "number" },
              { name: "min_next_db", label: "NEXT mínimo (dB)", type: "number" },
              { name: "require_wiremap_ok", label: "Exigir mapa de fios aprovado", type: "boolean" },
              { name: "notes", label: "Observações", type: "textarea" },
            ]}
            onSubmit={(values) =>
              saveCriteria.mutate(
                {
                  id: editingCriteria?.id,
                  values: { ...values, require_wiremap_ok: values["require_wiremap_ok"] === true },
                },
                { onSuccess: () => setCriteriaDialog(false) },
              )
            }
          />

          <ConfirmDelete
            open={deletingSector !== null}
            onOpenChange={(open) => {
              if (!open) setDeletingSector(null);
            }}
            itemLabel={deletingSector?.code}
            onConfirm={() => {
              if (deletingSector) deleteSector.mutate(deletingSector.id);
              setDeletingSector(null);
            }}
          />

          <ConfirmDelete
            open={deletingCriteria !== null}
            onOpenChange={(open) => {
              if (!open) setDeletingCriteria(null);
            }}
            itemLabel={deletingCriteria ? CABLE_CATEGORY_LABELS[deletingCriteria.category] : undefined}
            onConfirm={() => {
              if (deletingCriteria) deleteCriteria.mutate(deletingCriteria.id);
              setDeletingCriteria(null);
            }}
          />
        </>
      )}
    </AppShell>
  );
}

