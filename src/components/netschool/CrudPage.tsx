
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { ConfirmDelete } from "@/components/netschool/ConfirmDelete";
import { DataTable, type Column } from "@/components/netschool/DataTable";
import {
  EntityDialog,
  type FieldSpec,
  type FormValues,
} from "@/components/netschool/EntityDialog";
import { PageHeader } from "@/components/netschool/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDeleteRow, useRows, useSaveRow, type TableName } from "@/lib/db";

export function CrudPage<T extends { id: string; code?: string }>({
  table,
  label,
  title,
  description,
  columns,
  fields,
  searchKeys,
  extraContent,
  formFooter,
  formDescription,
  readOnly = false,
  validate,
  filter,
}: {
  filter?: ((row: T) => boolean) | undefined;
  validate?: ((values: Record<string, unknown>, editingId: string | undefined) => Record<string, string>) | undefined;
  table: TableName;
  label: string;
  title: string;
  description?: string | undefined;
  columns: Column<T>[];
  fields: FieldSpec[];
  searchKeys: (keyof T | string)[];
  extraContent?: ReactNode | undefined;
  formDescription?: string | undefined;
  formFooter?: ((
    values: FormValues,
    setValue: (name: string, value: string) => void
  ) => ReactNode) | undefined;
  readOnly?: boolean;
}) {
  const { data: rows = [], isLoading } = useRows<T>(table);
  const save = useSaveRow(table, label);
  const remove = useDeleteRow(table, label);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [deleting, setDeleting] = useState<T | null>(null);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const base = filter ? rows.filter(filter) : rows;

    if (!term) return base;

    return base.filter((row) =>
      searchKeys.some((key) =>
        String((row as any)[key] ?? "")
          .toLowerCase()
          .includes(term)
      )
    );
  }, [rows, search, searchKeys, filter]);

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={
          !readOnly ? (
            <Button
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="size-4" />
              Novo cadastro
            </Button>
          ) : undefined
        }
      />

      {extraContent}

      <div className="mb-4 max-w-sm">
        <Input
          placeholder="Pesquisar..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        loading={isLoading}
        actions={
          !readOnly
            ? (row) => (
                <div className="flex justify-end gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Editar"
                    onClick={() => {
                      setEditing(row);
                      setDialogOpen(true);
                    }}
                  >
                    <Pencil className="size-4" />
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
                </div>
              )
            : undefined
        }
      />

      {!readOnly && (
        <>
          <EntityDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            title={
              editing
                ? `Editar ${label.toLowerCase()}`
                : `Novo ${label.toLowerCase()}`
            }
            description={formDescription}
            fields={fields}
            record={editing as Record<string, unknown> | null}
            submitting={save.isPending}
            footerExtra={formFooter}
            validate={validate ? (values) => validate(values, editing?.id) : undefined}
            onSubmit={(values) =>
              save.mutate(
                { id: editing?.id, values },
                { onSuccess: () => setDialogOpen(false) }
              )
            }
          />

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
        </>
      )}
    </>
  );
}
