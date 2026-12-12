"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRightLeft,
  Bot,
  CheckCircle2,
  Lock,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { ChannelBadge } from "@/components/ChannelBadge";
import {
  formatClockTime,
  formatPhoneDisplay,
  getInitials,
  getOutcomeLabel,
  OUTCOME_OPTIONS,
  STATUS_LABELS,
} from "@/lib/format";
import { useChatProprioStore } from "@/store/useChatProprioStore";
import type { CloseOutcome } from "@/types/chatproprio";

const QUICK_REPLIES = [
  {
    label: "Saudação comercial",
    text: "Olá! Tudo bem? Sou da equipe de vendas e já assumi seu atendimento. Como posso te ajudar agora?",
  },
  {
    label: "Pedir detalhes do orçamento",
    text: "Perfeito! Para eu montar o melhor orçamento para você, pode me informar qual produto/quantidade tem interesse?",
  },
  {
    label: "Condições de pagamento",
    text: "Trabalhamos com PIX (com condição especial) e parcelamento no cartão. Qual forma fica melhor para você?",
  },
  {
    label: "Acompanhamento",
    text: "Estou verificando essa informação agora mesmo e já te retorno em 1 minuto!",
  },
];

export function ChatThread() {
  const {
    currentUser,
    teamUsers,
    activeConversation,
    loadingThread,
    claimConversation,
    sendAgentMessage,
    transferConversation,
    closeConversation,
    reopenConversation,
  } = useChatProprioStore();

  const [draft, setDraft] = useState("");
  const [composerMode, setComposerMode] = useState<"reply" | "internal">("reply");
  const [sending, setSending] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [showQuickReplies, setShowQuickReplies] = useState(false);

  // Modals
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferTargetId, setTransferTargetId] = useState<string>("QUEUE");
  const [transferNote, setTransferNote] = useState("");

  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [closeOutcome, setCloseOutcome] = useState<CloseOutcome>("VENDA_FECHADA");
  const [closeNotes, setCloseNotes] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation?.id, activeConversation?.messages.length]);

  useEffect(() => {
    setDraft("");
    setComposerMode("reply");
    setShowQuickReplies(false);
  }, [activeConversation?.id]);

  if (!activeConversation && !loadingThread) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-8 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-400">
          <MessageSquare className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-sm font-semibold text-zinc-900">
          Selecione um atendimento
        </h2>
        <p className="mt-1 max-w-xs text-xs leading-relaxed text-zinc-500">
          Clique em uma conversa na lista à esquerda para ver o histórico da triagem
          do chatbot, os dados do cliente e assumir o atendimento.
        </p>
      </div>
    );
  }

  if (loadingThread || !activeConversation) {
    return (
      <div className="flex flex-1 flex-col bg-zinc-50 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-10 w-64 rounded-lg bg-zinc-200" />
          <div className="h-20 w-80 rounded-xl bg-zinc-200" />
          <div className="ml-auto h-16 w-72 rounded-xl bg-zinc-200" />
        </div>
      </div>
    );
  }

  const isQueued =
    activeConversation.status === "WAITING_AGENT" ||
    activeConversation.status === "BOT_TRIAGE";
  const isClosed = activeConversation.status === "CLOSED";
  const isAssignedToMe =
    activeConversation.assigned_user_id === currentUser?.id;

  const handleClaim = async () => {
    setClaiming(true);
    await claimConversation(activeConversation.id);
    setClaiming(false);
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!draft.trim() || sending) return;
    setSending(true);
    const ok = await sendAgentMessage(
      activeConversation.id,
      draft.trim(),
      composerMode === "internal"
    );
    if (ok) {
      setDraft("");
      setShowQuickReplies(false);
    }
    setSending(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await transferConversation(activeConversation.id, {
      return_to_queue: transferTargetId === "QUEUE",
      target_user_id: transferTargetId === "QUEUE" ? null : transferTargetId,
      note: transferNote.trim() || undefined,
    });
    if (ok) {
      setTransferModalOpen(false);
      setTransferNote("");
      setTransferTargetId("QUEUE");
    }
  };

  const handleCloseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await closeConversation(
      activeConversation.id,
      closeOutcome,
      closeNotes.trim() || undefined
    );
    if (ok) {
      setCloseModalOpen(false);
      setCloseNotes("");
      setCloseOutcome("VENDA_FECHADA");
    }
  };

  const handlePrimarySubtitle =
    activeConversation.channel === "INSTAGRAM"
      ? activeConversation.contact.instagram_handle || activeConversation.external_session_id
      : formatPhoneDisplay(activeConversation.contact.phone) || activeConversation.external_session_id;

  return (
    <section className="flex flex-1 flex-col bg-zinc-50 min-w-0">
      {/* Top Thread Header */}
      <header className="flex items-center justify-between gap-3 border-b border-zinc-200 bg-white px-5 py-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-zinc-100 text-xs font-semibold text-zinc-700">
            {getInitials(activeConversation.contact.name)}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-sm font-semibold text-zinc-900">
                {activeConversation.contact.name}
              </h2>
              <ChannelBadge channel={activeConversation.channel} />
              <span
                className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                  isQueued
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : isClosed
                    ? "border-zinc-200 bg-zinc-100 text-zinc-600"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {STATUS_LABELS[activeConversation.status]}
              </span>
            </div>
            <p className="truncate text-xs text-zinc-500">
              {handlePrimarySubtitle}
              {activeConversation.assigned_user && (
                <>
                  {" "}
                  • Responsável:{" "}
                  <span className="font-medium text-zinc-700">
                    {activeConversation.assigned_user.name}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {isQueued && (
            <button
              type="button"
              disabled={claiming}
              onClick={handleClaim}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-medium text-white transition duration-150 hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 disabled:opacity-60"
            >
              <UserCheck className="h-3.5 w-3.5" />
              {claiming ? "Assumindo..." : "Assumir atendimento"}
            </button>
          )}

          {!isQueued && !isClosed && (
            <>
              <button
                type="button"
                onClick={() => setTransferModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition duration-150 hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" />
                Transferir
              </button>
              <button
                type="button"
                onClick={() => setCloseModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition duration-150 hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Finalizar
              </button>
            </>
          )}

          {isClosed && (
            <button
              type="button"
              onClick={() => reopenConversation(activeConversation.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition duration-150 hover:bg-red-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reabrir atendimento
            </button>
          )}
        </div>
      </header>

      {/* Queue Claim Banner */}
      {isQueued && (
        <div className="flex items-center justify-between gap-3 border-b border-red-200 bg-red-50 px-5 py-2.5 text-xs text-red-900">
          <span>
            Este cliente está na <strong>fila compartilhada</strong> aguardando um
            vendedor disponível. Assuma para iniciar o atendimento.
          </span>
          <button
            type="button"
            disabled={claiming}
            onClick={handleClaim}
            className="shrink-0 rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-medium text-white transition duration-150 hover:bg-red-700"
          >
            Pegar agora
          </button>
        </div>
      )}

      {/* Closed Banner */}
      {isClosed && (
        <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-100 px-5 py-2 text-xs text-zinc-600">
          <span>
            Atendimento encerrado com desfecho:{" "}
            <strong className="text-zinc-900">
              {getOutcomeLabel(activeConversation.closed_outcome)}
            </strong>
            {activeConversation.closing_notes && ` — ${activeConversation.closing_notes}`}
          </span>
        </div>
      )}

      {/* Messages Timeline */}
      <div className="flex-1 space-y-3 overflow-y-auto px-5 py-5">
        {activeConversation.messages.map((msg) => {
          if (msg.sender_type === "SYSTEM") {
            return (
              <div key={msg.id} className="flex justify-center py-1">
                <span className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] text-zinc-500">
                  {msg.content} • {formatClockTime(msg.created_at)}
                </span>
              </div>
            );
          }

          if (msg.is_internal || msg.message_type === "INTERNAL_NOTE") {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[78%] rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-amber-950">
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-amber-800">
                    <Lock className="h-3 w-3" />
                    <span>Nota interna • {msg.sender_name || "Equipe"}</span>
                    <span className="text-amber-600/80">
                      {formatClockTime(msg.created_at)}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">
                    {msg.content}
                  </p>
                </div>
              </div>
            );
          }

          const isAgent = msg.sender_type === "AGENT";
          const isBot = msg.sender_type === "BOT";
          const options = msg.payload?.options;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isAgent ? "items-end" : "items-start"}`}
            >
              <div className="mb-1 flex items-center gap-1.5 px-1 text-[11px] text-zinc-500">
                {isBot && <Bot className="h-3 w-3 text-red-600" />}
                <span className="font-medium text-zinc-600">
                  {isAgent
                    ? msg.sender_name || "Vendedor"
                    : isBot
                    ? `${msg.sender_name || "ChatProprio"} (Bot)`
                    : activeConversation.contact.name}
                </span>
                <span className="tabular-nums text-zinc-400">
                  {formatClockTime(msg.created_at)}
                </span>
              </div>

              <div
                className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  isAgent
                    ? "rounded-tr-sm bg-red-600 text-white"
                    : isBot
                    ? "rounded-tl-sm border border-zinc-200 bg-white text-zinc-800"
                    : "rounded-tl-sm border border-zinc-200 bg-white text-zinc-900"
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>

                {Array.isArray(options) && options.length > 0 && (
                  <div className="mt-2.5 space-y-1.5 border-t border-zinc-100 pt-2.5">
                    {options.map((opt, idx) => (
                      <div
                        key={opt.id}
                        className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs"
                      >
                        <p className="font-medium text-zinc-900">
                          {idx + 1}. {opt.label}
                        </p>
                        {opt.description && (
                          <p className="text-[11px] text-zinc-500">{opt.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Composer */}
      <div className="border-t border-zinc-200 bg-white p-3.5">
        {/* Mode Switch + Quick Replies */}
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="inline-flex rounded-lg bg-zinc-100 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setComposerMode("reply")}
              className={`rounded-md px-2.5 py-1 font-medium transition duration-150 ${
                composerMode === "reply"
                  ? "bg-white text-zinc-900 shadow-sm"
                  : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              Responder cliente
            </button>
            <button
              type="button"
              onClick={() => setComposerMode("internal")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition duration-150 ${
                composerMode === "internal"
                  ? "bg-amber-100 text-amber-900 shadow-sm"
                  : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              <Lock className="h-3 w-3" />
              Nota interna
            </button>
          </div>

          {composerMode === "reply" && !isClosed && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowQuickReplies((v) => !v)}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 transition duration-150 hover:bg-zinc-50 hover:text-zinc-900"
              >
                <Sparkles className="h-3.5 w-3.5 text-red-600" />
                Respostas rápidas
              </button>

              {showQuickReplies && (
                <div className="absolute bottom-9 right-0 z-20 w-80 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg">
                  <div className="px-2.5 py-1.5 text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                    Atalhos de vendas
                  </div>
                  {QUICK_REPLIES.map((qr) => (
                    <button
                      key={qr.label}
                      type="button"
                      onClick={() => {
                        setDraft(qr.text);
                        setShowQuickReplies(false);
                      }}
                      className="w-full rounded-lg px-2.5 py-2 text-left transition duration-150 hover:bg-zinc-50"
                    >
                      <p className="text-xs font-medium text-zinc-900">{qr.label}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-zinc-500">
                        {qr.text}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <form onSubmit={handleSend} className="flex items-end gap-2">
          <textarea
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isClosed && composerMode === "reply"}
            placeholder={
              composerMode === "internal"
                ? "Escreva uma observação interna visível apenas para a equipe..."
                : isClosed
                ? "Atendimento finalizado. Reabra para enviar mensagem ao cliente."
                : !isAssignedToMe && !isQueued
                ? `Atendimento com ${activeConversation.assigned_user?.name || "outro vendedor"} — digite para intervir ou use Nota interna...`
                : `Responder via ${activeConversation.channel === "INSTAGRAM" ? "Instagram Direct" : "WhatsApp"} (Enter envia, Shift+Enter quebra linha)...`
            }
            className={`flex-1 resize-none rounded-xl border px-3.5 py-2.5 text-sm outline-none transition duration-150 placeholder:text-zinc-400 disabled:cursor-not-allowed disabled:bg-zinc-100 ${
              composerMode === "internal"
                ? "border-amber-300 bg-amber-50/50 text-amber-950 focus-visible:border-amber-500 focus-visible:ring-2 focus-visible:ring-amber-500/20"
                : "border-zinc-200 bg-zinc-50 text-zinc-900 focus-visible:border-red-600 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-red-600/20"
            }`}
          />
          <button
            type="submit"
            disabled={!draft.trim() || sending || (isClosed && composerMode === "reply")}
            className={`inline-flex h-11 items-center gap-1.5 rounded-xl px-4 text-xs font-medium text-white transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 ${
              composerMode === "internal"
                ? "bg-amber-600 hover:bg-amber-700 focus-visible:ring-amber-600"
                : "bg-red-600 hover:bg-red-700 focus-visible:ring-red-600"
            }`}
          >
            <Send className="h-3.5 w-3.5" />
            {composerMode === "internal" ? "Salvar nota" : "Enviar"}
          </button>
        </form>
      </div>

      {/* Transfer Modal */}
      {transferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900">
                Transferir atendimento
              </h3>
              <button
                type="button"
                onClick={() => setTransferModalOpen(false)}
                className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleTransferSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  Destino
                </label>
                <select
                  value={transferTargetId}
                  onChange={(e) => setTransferTargetId(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus-visible:border-red-600 focus-visible:ring-2 focus-visible:ring-red-600/20"
                >
                  <option value="QUEUE">Devolver para a Fila Compartilhada</option>
                  {teamUsers
                    .filter((u) => u.is_active && u.id !== currentUser?.id)
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.is_online ? "Online" : "Em pausa"}) — {u.department}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  Recado interno para o colega (opcional)
                </label>
                <textarea
                  rows={2}
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  placeholder="Ex: Cliente quer condição especial para atacado..."
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus-visible:border-red-600 focus-visible:ring-2 focus-visible:ring-red-600/20"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTransferModalOpen(false)}
                  className="rounded-lg border border-zinc-200 px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-700"
                >
                  Confirmar transferência
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Close Modal */}
      {closeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900">
                Finalizar atendimento
              </h3>
              <button
                type="button"
                onClick={() => setCloseModalOpen(false)}
                className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCloseSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  Desfecho comercial
                </label>
                <select
                  value={closeOutcome}
                  onChange={(e) => setCloseOutcome(e.target.value as CloseOutcome)}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus-visible:border-red-600 focus-visible:ring-2 focus-visible:ring-red-600/20"
                >
                  {OUTCOME_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  Resumo do atendimento (opcional)
                </label>
                <textarea
                  rows={2}
                  value={closeNotes}
                  onChange={(e) => setCloseNotes(e.target.value)}
                  placeholder="Ex: Cliente fechou pedido de 2 unidades com pagamento via PIX."
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus-visible:border-red-600 focus-visible:ring-2 focus-visible:ring-red-600/20"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCloseModalOpen(false)}
                  className="rounded-lg border border-zinc-200 px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-700"
                >
                  Encerrar atendimento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
