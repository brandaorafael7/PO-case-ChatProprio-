import type { CloseOutcome, ConversationStatus } from "@/types/chatproprio";

export function getInitials(name: string | null | undefined): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return "agora";
  if (diffMin < 60) return `${diffMin}m`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h`;
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

export function formatClockTime(isoDate: string): string {
  return new Date(isoDate).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatPhoneDisplay(phone: string | null | undefined): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 13 && digits.startsWith("55")) {
    return `+55 (${digits.slice(2, 4)}) ${digits.slice(4, 9)}-${digits.slice(9)}`;
  }
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  return phone;
}

export const STATUS_LABELS: Record<ConversationStatus, string> = {
  BOT_TRIAGE: "No Chatbot",
  WAITING_AGENT: "Na Fila",
  IN_PROGRESS: "Em Atendimento",
  CLOSED: "Finalizado",
};

export const OUTCOME_OPTIONS: { value: CloseOutcome; label: string }[] = [
  { value: "VENDA_FECHADA", label: "Venda Fechada" },
  { value: "ORCAMENTO_ENVIADO", label: "Orçamento Enviado" },
  { value: "EM_NEGOCIACAO", label: "Em Negociação" },
  { value: "DUVIDA_ATENDIDA", label: "Dúvida Atendida" },
  { value: "SEM_RETORNO", label: "Sem Retorno" },
];

export function getOutcomeLabel(outcome: string | null | undefined): string {
  if (!outcome) return "Finalizado";
  return OUTCOME_OPTIONS.find((o) => o.value === outcome)?.label || outcome;
}
