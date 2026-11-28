import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type FieldType = "text" | "number" | "textarea" | "select" | "date" | "boolean";

export interface FieldSpec {
  name: string;
  label: string;
  type?: FieldType;
  required?: boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
  help?: string;
  colSpan?: 1 | 2;
}

export type FormValues = Record<string, string>;

function toFormValues(fields: FieldSpec[], record?: Record<string, unknown> | null): FormValues {
  const values: FormValues = {};
  for (const field of fields) {
    const raw = record ? record[field.name] : undefined;
    values[field.name] = raw === null || raw === undefined ? "" : String(raw);
  }
  return values;
}

function parseValues(fields: FieldSpec[], values: FormValues) {
  const out: Record<string, unknown> = {};
  for (const field of fields) {
    const raw = (values[field.name] ?? "").trim();
    if (field.type === "number") out[field.name] = raw === "" ? null : Number(raw);
    else if (field.type === "boolean") out[field.name] = raw === "" ? null : raw === "true";
    else out[field.name] = raw === "" ? null : raw;
  }
  return out;
}

export function EntityDialog({
  open,
  onOpenChange,
  title,
  description,
  fields,
  record,
  submitting,
  onSubmit,
  footerExtra,
  validate,
}: {
  validate?: ((values: Record<string, unknown>) => Record<string, string>) | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string | undefined;
  fields: FieldSpec[];
  record?: Record<string, unknown> | null | undefined;
  submitting?: boolean | undefined;
  onSubmit: (values: Record<string, unknown>) => void;
  footerExtra?: ((values: FormValues, setValue: (name: string, value: string) => void) => ReactNode) | undefined;
}) {
  const [values, setValues] = useState<FormValues>(() => toFormValues(fields, record));
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setValues(toFormValues(fields, record));
      setErrors({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, record]);

  const setValue = (name: string, value: string) =>
    setValues((prev) => ({ ...prev, [name]: value }));

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    for (const field of fields) {
      const raw = (values[field.name] ?? "").trim();
      if (field.required && raw === "") nextErrors[field.name] = "Campo obrigatório";
      if (field.type === "number" && raw !== "" && Number.isNaN(Number(raw)))
        nextErrors[field.name] = "Informe um número válido";
    }
    const parsed = parseValues(fields, values);
    if (Object.keys(nextErrors).length === 0 && validate) Object.assign(nextErrors, validate(parsed));
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onSubmit(parsed);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => {
            const type = field.type ?? "text";
            const id = `field-${field.name}`;
            return (
              <div
                key={field.name}
                className={type === "textarea" || field.colSpan === 2 ? "sm:col-span-2" : undefined}
              >
                <Label htmlFor={id} className="mb-1.5 block">
                  {field.label}
                  {field.required ? <span className="text-destructive"> *</span> : null}
                </Label>

                {type === "textarea" ? (
                  <Textarea
                    id={id}
                    rows={3}
                    value={values[field.name] ?? ""}
                    placeholder={field.placeholder}
                    onChange={(e) => setValue(field.name, e.target.value)}
                  />
                ) : type === "select" || type === "boolean" ? (
                  <select
                    id={id}
                    value={values[field.name] ?? ""}
                    onChange={(e) => setValue(field.name, e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus:ring-2 focus:ring-ring focus:outline-none"
                  >
                    <option value="">— Selecione —</option>
                    {(type === "boolean"
                      ? [
                          { value: "true", label: "Sim" },
                          { value: "false", label: "Não" },
                        ]
                      : (field.options ?? [])
                    ).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    id={id}
                    type={type === "number" ? "number" : type === "date" ? "date" : "text"}
                    step="any"
                    value={values[field.name] ?? ""}
                    placeholder={field.placeholder}
                    onChange={(e) => setValue(field.name, e.target.value)}
                  />
                )}

                {field.help ? (
                  <p className="mt-1 text-xs text-muted-foreground">{field.help}</p>
                ) : null}
                {errors[field.name] ? (
                  <p className="mt-1 text-xs font-medium text-destructive">{errors[field.name]}</p>
                ) : null}
              </div>
            );
          })}

          {footerExtra ? <div className="sm:col-span-2">{footerExtra(values, setValue)}</div> : null}

          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
