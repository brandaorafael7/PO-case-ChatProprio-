"use client";

import React, { useEffect, useRef, useState } from "react";
import { RotateCcw, Send, Sparkles, X } from "lucide-react";
import { InstagramIcon, WhatsAppIcon } from "@/components/ChannelBadge";
import { api, WS_BASE_URL } from "@/lib/api";
import { formatClockTime } from "@/lib/format";
import { useChatProprioStore } from "@/store/useChatProprioStore";
import type { ChannelType, Message } from "@/types/chatproprio";

interface PersonaPreset {
  label: string;
  channel: ChannelType;
  customerName: string;
  phone: string;
  instagramHandle: string;
  openingMessage: string;
}

const PERSONA_PRESETS: PersonaPreset[] = [
  {
    label: "Lead Instagram (Anúncio)",
    channel: "INSTAGRAM",
    customerName: "Patrícia Nogueira",
    phone: "",
    instagramHandle: "@patricia.nogueira",
    openingMessage: "Oi! Vi o anúncio de vocês no Instagram e queria um orçamento.",
  },
  {
    label: "Cliente WhatsApp (Direto)",
    channel: "WHATSAPP",
    customerName: "Bruno Almeida",
    phone: "5511982345678",
    instagramHandle: "",
    openingMessage: "Olá, boa tarde! Gostaria de falar com um vendedor.",
  },
];

export function ClientSimulatorDrawer() {
  const { simulatorOpen, setSimulatorOpen, selectConversation, setInboxFilters } =
    useChatProprioStore();

  const [channel, setChannel] = useState<ChannelType>("INSTAGRAM");
  const [customerName, setCustomerName] = useState("Patrícia Nogueira");
  const [phone, setPhone] = useState("5511982345678");
  const [instagramHandle, setInstagramHandle] = useState("@patricia.nogueira");
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);

  const [simConversationId, setSimConversationId] = useState<string | null>(null);
  const [simMessages, setSimMessages] = useState<Message[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [simMessages.length]);

  useEffect(() => {
    if (!simConversationId || !simulatorOpen) return;

    const ws = new WebSocket(`${WS_BASE_URL}/ws/chat/${simConversationId}`);
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        const incoming: Message[] = [];
        if (data.message && !data.message.is_internal) incoming.push(data.message);
        if (data.bot_reply && !data.bot_reply.is_internal) incoming.push(data.bot_reply);
        if (incoming.length === 0) return;

        setSimMessages((prev) => {
          const ids = new Set(prev.map((m) => m.id));
          const fresh = incoming.filter((m) => !ids.has(m.id));
          return fresh.length > 0 ? [...prev, ...fresh] : prev;
        });
      } catch {
        // ignore
      }
    };
    wsRef.current = ws;

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [simConversationId, simulatorOpen]);

  if (!simulatorOpen) return null;

  const resetSession = (preset?: PersonaPreset) => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setSimConversationId(null);
    setSimMessages([]);
    if (preset) {
      setChannel(preset.channel);
      setCustomerName(preset.customerName);
      setPhone(preset.phone);
      setInstagramHandle(preset.instagramHandle);
      setInputText(preset.openingMessage);
    }
  };

  const sendSimulatedMessage = async (
    text: string,
    selectedOptionId?: string,
    forceNew = false
  ) => {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const res = await api.sendSimulatorInbound({
        channel,
        customer_name: customerName.trim() || "Cliente Demo",
        phone: channel === "WHATSAPP" ? phone.trim() || "5511999990000" : undefined,
        instagram_handle:
          channel === "INSTAGRAM"
            ? instagramHandle.trim() || "@cliente.demo"
            : undefined,
        text: text.trim(),
        selected_option_id: selectedOptionId,
        force_new_conversation: forceNew,
      });

      setSimConversationId(res.conversation.id);
      setSimMessages((prev) => {
        const ids = new Set(prev.map((m) => m.id));
        const next = [...prev];
        if (!ids.has(res.customer_message.id)) next.push(res.customer_message);
        if (res.bot_reply && !ids.has(res.bot_reply.id)) next.push(res.bot_reply);
        return next;
      });
      setInputText("");
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendSimulatedMessage(inputText, undefined, simConversationId === null);
  };

  const isWhatsApp = channel === "WHATSAPP";

  return (
    <div className="fixed bottom-4 right-4 z-40 flex h-[640px] max-h-[88vh] w-[390px] flex-col overflow-hidden rounded-2xl border border-zinc-300 bg-white shadow-2xl">
      {/* Header */}
      <div
        className={`flex items-center justify-between px-4 py-3 text-white ${
          isWhatsApp ? "bg-emerald-700" : "bg-red-600"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
            {isWhatsApp ? (
              <WhatsAppIcon className="h-4 w-4" />
            ) : (
              <InstagramIcon className="h-4 w-4" />
            )}
          </div>
          <div>
            <p className="text-xs font-semibold">
              Simulador • {isWhatsApp ? "WhatsApp" : "Instagram Direct"}
            </p>
            <p className="text-[11px] text-white/75">
              Teste o bot e veja cair na fila ao vivo
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => resetSession()}
            title="Nova simulação"
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSimulatorOpen(false)}
            title="Fechar simulador"
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Channel & Persona Setup (compact when active) */}
      <div className="border-b border-zinc-200 bg-zinc-50 px-3.5 py-2.5">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              setChannel("INSTAGRAM");
              setSimConversationId(null);
              setSimMessages([]);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-medium transition ${
              !isWhatsApp
                ? "border-rose-300 bg-rose-50 text-rose-800"
                : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100"
            }`}
          >
            <InstagramIcon className="h-3.5 w-3.5" />
            Instagram
          </button>
          <button
            type="button"
            onClick={() => {
              setChannel("WHATSAPP");
              setSimConversationId(null);
              setSimMessages([]);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-medium transition ${
              isWhatsApp
                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100"
            }`}
          >
            <WhatsAppIcon className="h-3.5 w-3.5" />
            WhatsApp
          </button>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Nome do cliente"
            className="rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900 outline-none focus-visible:border-red-600"
          />
          {isWhatsApp ? (
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="5511999998888"
              className="rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900 outline-none focus-visible:border-red-600"
            />
          ) : (
            <input
              type="text"
              value={instagramHandle}
              onChange={(e) => setInstagramHandle(e.target.value)}
              placeholder="@usuario"
              className="rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900 outline-none focus-visible:border-red-600"
            />
          )}
        </div>

        {/* 1-Click Presets */}
        {simMessages.length === 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PERSONA_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => resetSession(preset)}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 text-[11px] font-medium text-zinc-700 hover:border-red-300 hover:text-red-700"
              >
                <Sparkles className="h-3 w-3 text-red-600" />
                {preset.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Chat Viewport */}
      <div className="flex-1 space-y-2.5 overflow-y-auto bg-zinc-100/70 p-3.5">
        {simMessages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <p className="text-xs font-medium text-zinc-700">
              Envie a primeira mensagem como cliente
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              O chatbot do ChatProprio vai responder com o menu de triagem e encaminhar
              automaticamente para a fila dos vendedores.
            </p>
          </div>
        ) : (
          simMessages.map((msg) => {
            const isCustomer = msg.sender_type === "CUSTOMER";
            const isSystem = msg.sender_type === "SYSTEM";
            if (isSystem) {
              return (
                <div key={msg.id} className="flex justify-center">
                  <span className="rounded-full bg-zinc-200/80 px-2.5 py-0.5 text-[10px] text-zinc-600">
                    {msg.content}
                  </span>
                </div>
              );
            }
            const options = msg.payload?.options;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isCustomer ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                    isCustomer
                      ? isWhatsApp
                        ? "rounded-tr-sm bg-emerald-600 text-white"
                        : "rounded-tr-sm bg-red-600 text-white"
                      : "rounded-tl-sm border border-zinc-200 bg-white text-zinc-800"
                  }`}
                >
                  {!isCustomer && (
                    <p className="mb-0.5 text-[10px] font-semibold text-red-600">
                      {msg.sender_name || "ChatProprio"}
                    </p>
                  )}
                  <p className="whitespace-pre-wrap">{msg.content}</p>

                  {Array.isArray(options) && options.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {options.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={sending}
                          onClick={() => sendSimulatedMessage(opt.label, opt.id, false)}
                          className="w-full rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-left text-[11px] font-medium text-red-900 transition hover:bg-red-100"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <span className="mt-0.5 px-1 text-[10px] text-zinc-400 tabular-nums">
                  {formatClockTime(msg.created_at)}
                </span>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Shortcut to open this simulated chat in the main inbox */}
      {simConversationId && (
        <div className="flex items-center justify-between border-t border-zinc-200 bg-red-50/80 px-3.5 py-1.5 text-[11px]">
          <span className="text-red-900 font-medium">
            Conversa sincronizada na central
          </span>
          <button
            type="button"
            onClick={async () => {
              await setInboxFilters({ tab: "all" });
              await selectConversation(simConversationId);
            }}
            className="font-semibold text-red-700 underline hover:text-red-900"
          >
            Abrir no painel
          </button>
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-zinc-200 bg-white p-2.5"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Digite como cliente..."
          className="flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 outline-none focus-visible:border-red-600 focus-visible:bg-white"
        />
        <button
          type="submit"
          disabled={!inputText.trim() || sending}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 text-white transition hover:bg-red-700 disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}
