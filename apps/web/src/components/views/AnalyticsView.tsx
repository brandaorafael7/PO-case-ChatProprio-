"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Clock, MessageSquare, RefreshCw, Users } from "lucide-react";
import { InstagramIcon, WhatsAppIcon } from "@/components/ChannelBadge";
import { api } from "@/lib/api";
import { getInitials, getOutcomeLabel } from "@/lib/format";
import type { AnalyticsSummary } from "@/types/chatproprio";

export function AnalyticsView() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getAnalyticsSummary();
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading && !data) {
    return (
      <div className="flex-1 bg-zinc-50 p-8">
        <div className="mx-auto max-w-5xl animate-pulse space-y-4">
          <div className="h-7 w-56 rounded bg-zinc-200" />
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 rounded-xl bg-zinc-200" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const totalChannels = Math.max(1, data.channels.whatsapp + data.channels.instagram);
  const waPct = Math.round((data.channels.whatsapp / totalChannels) * 100);
  const igPct = 100 - waPct;

  return (
    <div className="flex-1 overflow-y-auto bg-zinc-50 p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
              Painel Gerencial
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Acompanhamento em tempo real da fila, canais de entrada e produtividade dos vendedores.
            </p>
          </div>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Atualizar
          </button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Aguardando na fila</span>
              <Clock className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">
              {data.kpis.queue_count}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Prontos para um vendedor assumir
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Em atendimento</span>
              <MessageSquare className="h-4 w-4 text-red-600" />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">
              {data.kpis.in_progress_count}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {data.kpis.online_agents_count} de {data.kpis.total_agents_count} vendedores online
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Vendas fechadas</span>
              <CheckCircle2 className="h-4 w-4 text-red-600" />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">
              {data.kpis.sales_closed_count}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Conversão de {data.kpis.conversion_rate_percent}% dos encerrados
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Total de conversas</span>
              <Users className="h-4 w-4 text-zinc-400" />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">
              {data.kpis.total_conversations}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {data.kpis.closed_count} atendimentos finalizados
            </p>
          </div>
        </div>

        {/* Channel Split & Outcomes */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-zinc-900">
              Origem dos clientes por canal
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Volume captado via WhatsApp vs Instagram Direct
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-zinc-800">
                    <WhatsAppIcon className="h-3.5 w-3.5 text-emerald-600" />
                    WhatsApp
                  </span>
                  <span className="font-semibold text-zinc-900 tabular-nums">
                    {data.channels.whatsapp} ({waPct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all"
                    style={{ width: `${waPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-zinc-800">
                    <InstagramIcon className="h-3.5 w-3.5 text-rose-600" />
                    Instagram Direct
                  </span>
                  <span className="font-semibold text-zinc-900 tabular-nums">
                    {data.channels.instagram} ({igPct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className="h-full rounded-full bg-rose-500 transition-all"
                    style={{ width: `${igPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-zinc-900">
              Desfechos registrados
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Tabulação dos atendimentos encerrados pela equipe
            </p>

            {Object.keys(data.outcomes).length === 0 ? (
              <p className="mt-6 text-xs text-zinc-400">
                Nenhum atendimento encerrado ainda.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {Object.entries(data.outcomes).map(([key, count]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between rounded-lg border border-zinc-100 bg-zinc-50 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-zinc-800">
                      {getOutcomeLabel(key)}
                    </span>
                    <span className="font-semibold text-zinc-900 tabular-nums">
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Team Performance Table */}
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <div className="border-b border-zinc-200 px-5 py-4">
            <h2 className="text-sm font-semibold text-zinc-900">
              Desempenho por vendedor
            </h2>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-500">
              <tr>
                <th className="px-5 py-3">Vendedor</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Ativos agora</th>
                <th className="px-5 py-3 text-right">Finalizados</th>
                <th className="px-5 py-3 text-right">Vendas fechadas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {data.agents.map((ag) => (
                <tr key={ag.id}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 bg-zinc-100 text-xs font-semibold text-zinc-700">
                        {getInitials(ag.name)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-zinc-900">{ag.name}</p>
                        <p className="text-xs text-zinc-500">{ag.department}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-xs">
                    <span
                      className={`inline-flex items-center gap-1.5 font-medium ${
                        ag.is_online ? "text-emerald-700" : "text-amber-600"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          ag.is_online ? "bg-emerald-500" : "bg-amber-400"
                        }`}
                      />
                      {ag.is_online ? "Online" : "Em pausa"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-medium text-zinc-900 tabular-nums">
                    {ag.active_count}
                  </td>
                  <td className="px-5 py-3 text-right text-zinc-600 tabular-nums">
                    {ag.closed_count}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold text-red-600 tabular-nums">
                    {ag.sales_closed_count}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
