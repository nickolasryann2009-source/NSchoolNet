import { createFileRoute } from "@tanstack/react-router";
import { Cable, CheckCircle2, Network, Router as RouterIcon, Server, ShieldCheck, XCircle } from "lucide-react";
import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { AppShell } from "@/components/netschool/AppShell";
import { PageHeader } from "@/components/netschool/PageHeader";
import { StatCard } from "@/components/netschool/StatCard";
import { usePointsData } from "@/lib/usePointsData";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "NetSchool — Gestão da Rede Estruturada Escolar" },
      {
        name: "description",
        content:
          "Dashboard do NetSchool: inventário de pontos de rede, racks, switches e situação da certificação do cabeamento estruturado escolar.",
      },
      { property: "og:title", content: "NetSchool — Gestão da Rede Estruturada Escolar" },
      {
        property: "og:description",
        content:
          "Inventário, certificação e etiquetas da rede estruturada de uma escola, com dados reais do banco.",
      },
    ],
  }),
  component: Dashboard,
});

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="surface-card p-4">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {children as any}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Dashboard() {
  const { points, racks, switches, isLoading } = usePointsData();

  const stats = useMemo(() => {
    const pass = points.filter((point) => point.result === "PASS").length;
    const fail = points.filter((point) => point.result === "FAIL").length;
    const categories = new Set(points.map((point) => point.cable_category));

    const bySector = new Map<string, number>();
    for (const point of points) bySector.set(point.sectorName, (bySector.get(point.sectorName) ?? 0) + 1);

    const byCategory = new Map<string, number>();
    for (const point of points)
      byCategory.set(point.categoryLabel, (byCategory.get(point.categoryLabel) ?? 0) + 1);

    return {
      total: points.length,
      certified: pass + fail,
      pass,
      fail,
      categories: categories.size,
      bySector: [...bySector].map(([name, total]) => ({ name, total })),
      byCategory: [...byCategory].map(([name, total]) => ({ name, total })),
      passFail: [
        { name: "PASS", value: pass },
        { name: "FAIL", value: fail },
        { name: "Não certificado", value: points.length - pass - fail },
      ].filter((item) => item.value > 0),
    };
  }, [points]);

  const pieColors = ["var(--color-success)", "var(--color-destructive)", "var(--color-muted-foreground)"];

  return (
    <AppShell>
      <PageHeader
        title="Dashboard"
        description="Indicadores calculados a partir dos dados cadastrados no banco do NetSchool."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pontos de rede" value={isLoading ? "…" : stats.total} icon={Network} />
        <StatCard label="Pontos certificados" value={isLoading ? "…" : stats.certified} icon={ShieldCheck} />
        <StatCard label="Pontos PASS" value={isLoading ? "…" : stats.pass} icon={CheckCircle2} tone="success" />
        <StatCard label="Pontos FAIL" value={isLoading ? "…" : stats.fail} icon={XCircle} tone="danger" />
        <StatCard label="Racks" value={isLoading ? "…" : racks.length} icon={Server} />
        <StatCard label="Switches" value={isLoading ? "…" : switches.length} icon={RouterIcon} />
        <StatCard
          label="Categorias de cabo"
          value={isLoading ? "…" : stats.categories}
          icon={Cable}
          hint="Categorias em uso nos pontos cadastrados"
        />
        <StatCard
          label="Pendentes de teste"
          value={isLoading ? "…" : stats.total - stats.certified}
          icon={ShieldCheck}
        />
      </div>

      {stats.total === 0 ? (
        <p className="surface-card mt-6 p-4 text-sm text-muted-foreground">
          Nenhum dado cadastrado ainda. Comece cadastrando racks, patch panels, switches e pontos de rede — o
          dashboard é alimentado apenas por dados reais do banco.
        </p>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <ChartCard title="Pontos por sala/setor">
            <BarChart data={stats.bySector}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="total" name="Pontos" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartCard>

          <ChartCard title="PASS x FAIL">
            <PieChart>
              <Pie data={stats.passFail} dataKey="value" nameKey="name" outerRadius={90} label>
                {stats.passFail.map((entry, index) => (
                  <Cell key={entry.name} fill={pieColors[index % pieColors.length]} />
                ))}
              </Pie>
              <Legend />
              <Tooltip />
            </PieChart>
          </ChartCard>

          <ChartCard title="Pontos por categoria de cabo">
            <BarChart data={stats.byCategory}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="total" name="Pontos" fill="var(--color-brand)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartCard>
        </div>
      )}
    </AppShell>
  );
}
