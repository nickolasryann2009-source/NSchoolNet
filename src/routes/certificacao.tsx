
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { AppShell } from "@/components/netschool/AppShell";
import { useDemoSession } from "@/components/netschool/DemoSession";
import { ConfirmDelete } from "@/components/netschool/ConfirmDelete";
import { DataTable, type Column } from "@/components/netschool/DataTable";
import { EntityDialog } from "@/components/netschool/EntityDialog";
import { PageHeader } from "@/components/netschool/PageHeader";
import { ResultBadge } from "@/components/netschool/ResultBadge";
import { Button } from "@/components/ui/button";
import { useDeleteRow, useRows, useSaveRow } from "@/lib/db";
import {
  CABLE_CATEGORY_LABELS,
  evaluateCertification,
  type CableCategory,
  type Certification,
  type CertificationCriteria,
} from "@/lib/netschool";
import { categoryOptions } from "@/lib/netschool-options";
import { usePointsData } from "@/lib/usePointsData";

export const Route = createFileRoute("/certificacao")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Certificação — NetSchool" },
      {
        name: "description",
        content:
          "Registro dos testes de certificação dos pontos de rede com validação automática PASS ou FAIL e histórico.",
      },
      { property: "og:title", content: "Certificação — NetSchool" },
      {
        property: "og:description",
        content: "Testes de certificação com validação automática PASS/FAIL.",
      },
    ],
  }),
  component: CertificacaoPage,
});

interface CertRow extends Certification {
  id: string;
  pointCode: string;
  code: string;
}

function CertificacaoPage() {
  const { role } = useDemoSession();
  const isManager = role === "manager";

  const { points } = usePointsData();

  const { data: certifications = [], isLoading } = useRows<Certification>(
    "certifications",
    { descending: true }
  );

  const { data: criteria = [] } = useRows<CertificationCriteria>(
    "certification_criteria"
  );

  const save = useSaveRow("certifications", "Teste de certificação");
  const remove = useDeleteRow("certifications", "Teste de certificação");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<CertRow | null>(null);

  const rows = useMemo<CertRow[]>(() => {
    const pointMap = new Map(points.map((point) => [point.id, point]));

    return certifications.map((cert) => ({
      ...cert,
      pointCode: pointMap.get(cert.point_id)?.code ?? "—",
      code: pointMap.get(cert.point_id)?.code ?? "—",
    }));
  }, [certifications, points]);

  const columns: Column<CertRow>[] = [
    {
      key: "pointCode",
      header: "Ponto",
      render: (row) => (
        <span className="code-chip font-semibold">{row.pointCode}</span>
      ),
    },
    { key: "tested_at", header: "Data do teste" },
    {
      key: "technician",
      header: "Técnico",
      render: (row) => row.technician ?? "—",
    },
    {
      key: "link_length_m",
      header: "Comprimento (m)",
      render: (row) => row.link_length_m ?? "—",
    },
    {
      key: "cable_category",
      header: "Categoria",
      render: (row) =>
        row.cable_category
          ? CABLE_CATEGORY_LABELS[row.cable_category]
          : "—",
    },
    {
      key: "measures",
      header: "Medições",
      render: (row) => (
        <span className="text-muted-foreground">
          Perda: {row.insertion_loss_db ?? "—"} dB · NEXT:{" "}
          {row.next_db ?? "—"} dB · Mapa:{" "}
          {row.wiremap_ok === null
            ? "—"
            : row.wiremap_ok
              ? "OK"
              : "Falha"}
        </span>
      ),
    },
    {
      key: "result",
      header: "Resultado",
      render: (row) => (
        <div>
          <ResultBadge result={row.result} />
          {row.failed_criteria?.length > 0 ? (
            <ul className={`mt-1 list-disc pl-4 text-xs ${row.result === "FAIL" ? "text-destructive" : "text-muted-foreground"}`}>
              {row.failed_criteria.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <AppShell>
      <PageHeader
        title="Certificação"
        description="Cada teste é avaliado automaticamente contra os critérios configurados em Configurações. Todo o histórico é mantido."
        actions={
          isManager ? (
            <Button
              onClick={() => setDialogOpen(true)}
              disabled={points.length === 0}
            >
              <Plus className="size-4" />
              Registrar teste
            </Button>
          ) : undefined
        }
      />

      {points.length === 0 ? (
        <p className="surface-card mb-4 p-4 text-sm text-muted-foreground">
          Cadastre pontos de rede antes de registrar testes de certificação.
        </p>
      ) : null}

      <DataTable
        columns={columns}
        rows={rows}
        loading={isLoading}
        emptyMessage="Nenhum teste de certificação registrado."
        actions={
          isManager
            ? (row) => (
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Excluir"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleting(row)}
                >
                  <Trash2 className="size-4" />
                </Button>
              )
            : undefined
        }
      />

      {isManager && (
        <>
          <EntityDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            title="Registrar teste de certificação"
            description="O resultado (PASS, FAIL ou PENDENTE) é calculado automaticamente: limites não configurados ou medições ausentes deixam o teste PENDENTE. Cada teste fica no histórico."
            submitting={save.isPending}
            fields={[
              {
                name: "point_id",
                label: "Ponto de rede",
                type: "select",
                required: true,
                options: points.map((point) => ({
                  value: point.id,
                  label: point.code,
                })),
              },
              {
                name: "tested_at",
                label: "Data do teste",
                type: "date",
                required: true,
              },
              { name: "technician", label: "Técnico/responsável" },
              {
                name: "cable_category",
                label: "Categoria do cabo",
                type: "select",
                required: true,
                options: categoryOptions,
              },
              {
                name: "link_length_m",
                label: "Comprimento do enlace (m)",
                type: "number",
              },
              {
                name: "insertion_loss_db",
                label: "Perda de inserção (dB)",
                type: "number",
              },
              {
                name: "next_db",
                label: "NEXT (dB)",
                type: "number",
              },
              {
                name: "wiremap_ok",
                label: "Mapa de fios aprovado",
                type: "boolean",
              },
              {
                name: "notes",
                label: "Observações",
                type: "textarea",
              },
            ]}
            onSubmit={(values) => {
              const category = values["cable_category"] as CableCategory;
              const criterion = criteria.find(
                (item) => item.category === category
              );

              const point = points.find((item) => item.id === values["point_id"]);
              const { result, failed, pending } = evaluateCertification(
                {
                  link_length_m:
                    (values["link_length_m"] as number | null) ?? null,
                  insertion_loss_db:
                    (values["insertion_loss_db"] as number | null) ?? null,
                  next_db: (values["next_db"] as number | null) ?? null,
                  wiremap_ok:
                    (values["wiremap_ok"] as boolean | null) ?? null,
                },
                criterion,
                point?.cable_category ?? null,
                category
              );

              save.mutate(
                {
                  values: {
                    ...values,
                    result,
                    failed_criteria: [...failed, ...pending.map((item) => `Pendente: ${item}`)],
                  },
                },
                {
                  onSuccess: () => setDialogOpen(false),
                }
              );
            }}
          />

          <ConfirmDelete
            open={deleting !== null}
            onOpenChange={(open) => {
              if (!open) setDeleting(null);
            }}
            itemLabel={deleting?.pointCode}
            onConfirm={() => {
              if (deleting) remove.mutate(deleting.id);
              setDeleting(null);
            }}
          />
        </>
      )}
    </AppShell>
  );
}
