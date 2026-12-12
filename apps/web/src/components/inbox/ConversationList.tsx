"use client";

import React, { useEffect, useState } from "react";
import { Inbox, Search, Smartphone } from "lucide-react";
import { ChannelBadge } from "@/components/ChannelBadge";
import { formatRelativeTime, getInitials } from "@/lib/format";
import { useChatProprioStore } from "@/store/useChatProprioStore";
import type { ChannelType, InboxTab } from "@/types/chatproprio";

export function ConversationList() {
  const {
    currentUser,
    activeTab,
    channelFilter,
    searchQuery,
    conversations,
    counts,
    loadingList,
    activeConversationId,
    setInboxFilters,
    selectConversation,
    setSimulatorOpen,
    wsConnected,
  } = useChatProprioStore();

  const [localSearch, setLocalSearch] = useState(searchQuery);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== searchQuery) {
        setInboxFilters({ search: localSearch });
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [localSearch, searchQuery, setInboxFilters]);

  const tabs: { id: InboxTab; label: string; count: number }[] = [
    { id: "queue", label: "Fila", count: counts.queue },
    { id: "mine", label: "Meus", count: counts.mine },
    { id: "all", label: "Todos", count: counts.all_active },
    { id: "closed", label: "Finaliz.", count: counts.closed },
  ];

  const channels: { id: ChannelType | null; label: string }[] = [
    { id: null, label: "Todos canais" },
    { id: "WHATSAPP", label: "WhatsApp" },
    { id: "INSTAGRAM", label: "Instagram" },
  ];

  return (
    <section className="flex h-full w-[320px] shrink-0 flex-col border-r border-zinc-200 bg-white">
      {/* Header */}
      <div className="border-b border-zinc-200 px-4 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-base font-semibold tracking-tight text-zinc-900">
              Atendimentos
            </h1>
            <p className="text-xs text-zinc-500">
              {currentUser?.name} •{" "}
              <span
                className={
                  currentUser?.is_online
                    ? "font-medium text-emerald-700"
                    : "font-medium text-amber-600"
                }
              >
                {currentUser?.is_online ? "Online" : "Em pausa"}
              </span>
            </p>
          </div>
          <span
            title={wsConnected ? "Tempo real conectado" : "Reconectando..."}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
              wsConnected
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-zinc-200 bg-zinc-100 text-zinc-500"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                wsConnected ? "bg-emerald-500" : "bg-zinc-400"
              }`}
            />
            {wsConnected ? "Ao vivo" : "Sync"}
          </span>
        </div>

        {/* Search Input */}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Buscar cliente, telefone ou @..."
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pl-8 pr-3 text-xs text-zinc-900 outline-none transition duration-150 placeholder:text-zinc-400 focus-visible:border-red-600 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-red-600/20"
          />
        </div>

        {/* Queue Tabs */}
        <div className="mt-3 grid grid-cols-4 gap-1 rounded-lg bg-zinc-100 p-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setInboxFilters({ tab: tab.id })}
                className={`flex items-center justify-center gap-1 rounded-md px-1.5 py-1.5 text-[11px] font-medium transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 ${
                  active
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                <span className="truncate">{tab.label}</span>
                <span
                  className={`rounded-full px-1 text-[10px] tabular-nums ${
                    active
                      ? "bg-red-100 font-semibold text-red-700"
                      : "bg-zinc-200/80 text-zinc-600"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Channel Filter Pills */}
        <div className="mt-2.5 flex items-center gap-1.5">
          {channels.map((ch) => {
            const active = channelFilter === ch.id;
            return (
              <button
                key={ch.label}
                type="button"
                onClick={() => setInboxFilters({ channel: ch.id })}
                className={`rounded-md border px-2 py-1 text-[11px] font-medium transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 ${
                  active
                    ? "border-red-600 bg-red-600 text-white"
                    : "border-zinc-200 bg-white text-zinc-600 hover:border-red-200 hover:text-red-700"
                }`}
              >
                {ch.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 divide-y divide-zinc-100 overflow-y-auto">
        {loadingList && conversations.length === 0 ? (
          <div className="space-y-3 p-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="animate-pulse space-y-2 rounded-lg border border-zinc-100 p-3">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-zinc-200" />
                  <div className="h-3 w-28 rounded bg-zinc-200" />
                </div>
                <div className="h-2.5 w-full rounded bg-zinc-100" />
              </div>
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 py-12 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">
              <Inbox className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-medium text-zinc-800">
              Nenhuma conversa por aqui
            </p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              Use o simulador para enviar uma mensagem de cliente pelo WhatsApp ou
              Instagram e ver a triagem ao vivo.
            </p>
            <button
              type="button"
              onClick={() => setSimulatorOpen(true)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition duration-150 hover:bg-red-50"
            >
              <Smartphone className="h-3.5 w-3.5" />
              Simular cliente
            </button>
          </div>
        ) : (
          conversations.map((conv) => {
            const isSelected = conv.id === activeConversationId;
            const isWaiting =
              conv.status === "WAITING_AGENT" || conv.status === "BOT_TRIAGE";

            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => selectConversation(conv.id)}
                className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-600 ${
                  isSelected
                    ? "bg-red-50/60 border-l-2 border-l-red-600"
                    : "hover:bg-zinc-50 border-l-2 border-l-transparent"
                }`}
              >
                {/* Avatar + Channel micro-badge */}
                <div className="relative shrink-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-xs font-semibold text-zinc-700 border border-zinc-200">
                    {getInitials(conv.contact.name)}
                  </div>
                  <div className="absolute -bottom-1 -right-1">
                    <ChannelBadge channel={conv.channel} compact />
                  </div>
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-zinc-900">
                      {conv.contact.name}
                    </span>
                    <span className="shrink-0 text-[11px] text-zinc-400 tabular-nums">
                      {formatRelativeTime(conv.last_message_at)}
                    </span>
                  </div>

                  <p className="mt-0.5 truncate text-xs text-zinc-600">
                    {conv.last_message_preview || "Nova conversa"}
                  </p>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isWaiting ? (
                        <span className="inline-flex items-center rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                          {conv.status === "BOT_TRIAGE" ? "No bot" : "Na fila"}
                        </span>
                      ) : conv.status === "CLOSED" ? (
                        <span className="inline-flex items-center rounded bg-zinc-100 border border-zinc-200 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600">
                          Finalizado
                        </span>
                      ) : (
                        <span className="truncate rounded bg-red-50 border border-red-200 px-1.5 py-0.5 text-[10px] font-medium text-red-700">
                          {conv.assigned_user?.name.split(" ")[0] || "Em atendimento"}
                        </span>
                      )}

                      {conv.subject && (
                        <span className="truncate text-[10px] text-zinc-400">
                          {conv.subject}
                        </span>
                      )}
                    </div>

                    {conv.unread_count > 0 && (
                      <span className="flex h-4 min-w-[16px] shrink-0 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white tabular-nums">
                        {conv.unread_count}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
