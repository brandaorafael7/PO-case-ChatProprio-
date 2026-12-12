"use client";

import React, { useEffect, useState } from "react";
import { Bot, Check, Copy, Plus, Save, Trash2 } from "lucide-react";
import { InstagramIcon, WhatsAppIcon } from "@/components/ChannelBadge";
import { api, API_BASE_URL } from "@/lib/api";
import { useChatProprioStore } from "@/store/useChatProprioStore";
import type { BotConfig, BotMenuOption, ChannelsStatus } from "@/types/chatproprio";

export function BotChannelsView() {
  const { currentUser, showToast } = useChatProprioStore();
  const isAdmin = currentUser?.role === "ADMIN";

  const [config, setConfig] = useState<BotConfig | null>(null);
  const [channels, setChannels] = useState<ChannelsStatus | null>(null);
  const [saving, setSaving] = useState(false);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.getBotConfig(), api.getChannelsStatus()])
      .then(([cfg, ch]) => {
        setConfig(cfg);
        setChannels(ch);
      })
      .catch(() => {
        showToast("Erro ao carregar configurações do chatbot", undefined, "error");
      });
  }, [showToast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config || !isAdmin) return;
    setSaving(true);
    try {
      const updated = await api.updateBotConfig({
        company_name: config.company_name,
        is_active: config.is_active,
        welcome_message: config.welcome_message,
        menu_options: config.menu_options,
        handoff_message: config.handoff_message,
        offline_message: config.offline_message,
      });
      setConfig(updated);
      showToast(
        "Fluxo do chatbot atualizado",
        "As novas mensagens já estão valendo para os próximos clientes.",
        "success"
      );
    } catch (err) {
      showToast(
        "Erro ao salvar configuração",
        err instanceof Error ? err.message : undefined,
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const updateOption = (idx: number, field: keyof BotMenuOption, value: string) => {
    if (!config) return;
    const next = [...config.menu_options];
    next[idx] = { ...next[idx], [field]: value };
    setConfig({ ...config, menu_options: next });
  };

  const addOption = () => {
    if (!config || config.menu_options.length >= 6) return;
    setConfig({
      ...config,
      menu_options: [
        ...config.menu_options,
        {
          id: `opcao_${config.menu_options.length + 1}`,
          label: "Nova opção de atendimento",
          description: "Descrição breve",
        },
      ],
    });
  };

  const removeOption = (idx: number) => {
    if (!config || config.menu_options.length <= 1) return;
    setConfig({
      ...config,
      menu_options: config.menu_options.filter((_, i) => i !== idx),
    });
  };

  const copyWebhook = (path: string) => {
    const fullUrl = `${API_BASE_URL.replace(/\/api\/v1$/, "")}${path}`;
    navigator.clipboard?.writeText(fullUrl);
    setCopiedPath(path);
    setTimeout(() => setCopiedPath(null), 1800);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-zinc-50 p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
            Chatbot de Triagem & Canais Conectados
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Configure o roteiro inicial de boas-vindas e acompanhe a prontidão dos webhooks de WhatsApp e Instagram.
          </p>
        </div>

        {/* Connected Channels Cards */}
        {channels && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* WhatsApp */}
            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700">
                    <WhatsAppIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-900">
                      WhatsApp Business
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Meta Cloud API / Evolution API
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                    channels.whatsapp.connected_live
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-amber-200 bg-amber-50 text-amber-800"
                  }`}
                >
                  {channels.whatsapp.mode_label}
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs">
                <code className="truncate text-zinc-700">
                  {channels.whatsapp.webhook_path}
                </code>
                <button
                  type="button"
                  onClick={() => copyWebhook(channels.whatsapp.webhook_path)}
                  className="ml-2 inline-flex shrink-0 items-center gap-1 text-zinc-500 hover:text-zinc-900"
                >
                  {copiedPath === channels.whatsapp.webhook_path ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Instagram */}
            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700">
                    <InstagramIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-900">
                      Instagram Direct
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Meta Graph API (DM & Anúncios)
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                    channels.instagram.connected_live
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-amber-200 bg-amber-50 text-amber-800"
                  }`}
                >
                  {channels.instagram.mode_label}
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs">
                <code className="truncate text-zinc-700">
                  {channels.instagram.webhook_path}
                </code>
                <button
                  type="button"
                  onClick={() => copyWebhook(channels.instagram.webhook_path)}
                  className="ml-2 inline-flex shrink-0 items-center gap-1 text-zinc-500 hover:text-zinc-900"
                >
                  {copiedPath === channels.instagram.webhook_path ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bot Triage Editor */}
        {config && (
          <form
            onSubmit={handleSave}
            className="rounded-xl border border-zinc-200 bg-white p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-600 text-white">
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-zinc-900">
                    Roteiro de Triagem Automática
                  </h2>
                  <p className="text-xs text-zinc-500">
                    {isAdmin
                      ? "Edite as mensagens que o cliente recebe antes de cair na fila."
                      : "Visualização do roteiro ativo (apenas gestores podem editar)."}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700">
                  <input
                    type="checkbox"
                    disabled={!isAdmin}
                    checked={config.is_active}
                    onChange={(e) =>
                      setConfig({ ...config, is_active: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-zinc-300 text-red-600 focus:ring-red-600"
                  />
                  Chatbot ativo
                </label>

                {isAdmin && (
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-red-700 disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saving ? "Salvando..." : "Salvar alterações"}
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  Nome exibido no bot
                </label>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={config.company_name}
                  onChange={(e) =>
                    setConfig({ ...config, company_name: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus-visible:border-red-600 disabled:bg-zinc-50"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                1. Mensagem de boas-vindas
              </label>
              <textarea
                rows={2}
                disabled={!isAdmin}
                value={config.welcome_message}
                onChange={(e) =>
                  setConfig({ ...config, welcome_message: e.target.value })
                }
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus-visible:border-red-600 disabled:bg-zinc-50"
              />
            </div>

            {/* Menu Options */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-700">
                  2. Opções de triagem (botões no WhatsApp / Quick Replies no Instagram)
                </label>
                {isAdmin && config.menu_options.length < 6 && (
                  <button
                    type="button"
                    onClick={addOption}
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adicionar opção
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {config.menu_options.map((opt, idx) => (
                  <div
                    key={`${opt.id}-${idx}`}
                    className="flex items-start gap-2 rounded-lg border border-zinc-200 bg-zinc-50/70 p-3"
                  >
                    <span className="mt-2 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-[11px] font-semibold text-zinc-700">
                      {idx + 1}
                    </span>
                    <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        disabled={!isAdmin}
                        value={opt.label}
                        onChange={(e) => updateOption(idx, "label", e.target.value)}
                        placeholder="Título do botão"
                        className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-900 outline-none focus-visible:border-red-600 disabled:bg-zinc-100"
                      />
                      <input
                        type="text"
                        disabled={!isAdmin}
                        value={opt.description}
                        onChange={(e) =>
                          updateOption(idx, "description", e.target.value)
                        }
                        placeholder="Descrição curta"
                        className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-600 outline-none focus-visible:border-red-600 disabled:bg-zinc-100"
                      />
                    </div>
                    {isAdmin && config.menu_options.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeOption(idx)}
                        className="mt-1.5 rounded-md p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  3. Mensagem ao entrar na fila (com vendedores online)
                </label>
                <textarea
                  rows={2}
                  disabled={!isAdmin}
                  value={config.handoff_message}
                  onChange={(e) =>
                    setConfig({ ...config, handoff_message: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus-visible:border-red-600 disabled:bg-zinc-50"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  4. Mensagem fora do expediente / equipe em pausa
                </label>
                <textarea
                  rows={2}
                  disabled={!isAdmin}
                  value={config.offline_message}
                  onChange={(e) =>
                    setConfig({ ...config, offline_message: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus-visible:border-red-600 disabled:bg-zinc-50"
                />
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
