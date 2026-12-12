export type UserRole = "ADMIN" | "AGENT";
export type ChannelType = "WHATSAPP" | "INSTAGRAM";
export type ConversationStatus =
  | "BOT_TRIAGE"
  | "WAITING_AGENT"
  | "IN_PROGRESS"
  | "CLOSED";
export type SenderType = "CUSTOMER" | "BOT" | "AGENT" | "SYSTEM";
export type MessageType =
  | "TEXT"
  | "MENU_OPTIONS"
  | "INTERNAL_NOTE"
  | "SYSTEM_ALERT";
export type CloseOutcome =
  | "VENDA_FECHADA"
  | "ORCAMENTO_ENVIADO"
  | "EM_NEGOCIACAO"
  | "DUVIDA_ATENDIDA"
  | "SEM_RETORNO";

export type InboxTab = "queue" | "mine" | "all" | "closed";
export type MainView = "inbox" | "analytics" | "team" | "bot";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  is_online: boolean;
  is_active: boolean;
  created_at?: string;
  active_conversations?: number;
  closed_conversations?: number;
}

export interface Contact {
  id: string;
  name: string;
  phone: string | null;
  instagram_handle: string | null;
  email: string | null;
  origin_channel: ChannelType;
  tags: string[];
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface BotMenuOption {
  id: string;
  label: string;
  description: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_type: SenderType;
  sender_id: string | null;
  sender_name: string | null;
  message_type: MessageType;
  content: string;
  payload: Record<string, unknown> & {
    options?: BotMenuOption[];
  };
  is_internal: boolean;
  created_at: string;
}

export interface Conversation {
  id: string;
  contact_id: string;
  external_session_id: string;
  channel: ChannelType;
  status: ConversationStatus;
  subject: string | null;
  assigned_user_id: string | null;
  unread_count: number;
  last_message_preview: string;
  last_message_at: string;
  closed_outcome: string | null;
  closing_notes: string | null;
  created_at: string;
  updated_at: string;
  contact: Contact;
  assigned_user: Omit<User, "is_active" | "created_at"> | null;
}

export interface ConversationDetail extends Conversation {
  messages: Message[];
}

export interface InboxCounts {
  queue: number;
  mine: number;
  all_active: number;
  closed: number;
}

export interface BotConfig {
  id: number;
  company_name: string;
  is_active: boolean;
  welcome_message: string;
  menu_options: BotMenuOption[];
  handoff_message: string;
  offline_message: string;
  updated_at: string;
}

export interface ChannelStatusInfo {
  provider: string;
  connected_live: boolean;
  mode_label: string;
  webhook_path: string;
  verify_path: string;
}

export interface ChannelsStatus {
  whatsapp: ChannelStatusInfo;
  instagram: ChannelStatusInfo;
}

export interface AnalyticsSummary {
  kpis: {
    total_conversations: number;
    queue_count: number;
    in_progress_count: number;
    closed_count: number;
    sales_closed_count: number;
    conversion_rate_percent: number;
    online_agents_count: number;
    total_agents_count: number;
  };
  channels: {
    whatsapp: number;
    instagram: number;
  };
  outcomes: Record<string, number>;
  agents: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    department: string;
    is_online: boolean;
    active_count: number;
    closed_count: number;
    sales_closed_count: number;
  }[];
}

export interface InboundTurnResponse {
  conversation: Conversation;
  customer_message: Message;
  bot_reply: Message | null;
  outbound_preview: Record<string, unknown> | null;
}
