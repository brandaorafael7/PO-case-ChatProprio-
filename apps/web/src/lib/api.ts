import type {
  AnalyticsSummary,
  BotConfig,
  ChannelsStatus,
  ChannelType,
  CloseOutcome,
  Contact,
  Conversation,
  ConversationDetail,
  InboundTurnResponse,
  InboxCounts,
  InboxTab,
  Message,
  User,
  UserRole,
} from "@/types/chatproprio";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";

export const WS_BASE_URL = API_BASE_URL.replace(/^http/, "ws");

const TOKEN_STORAGE_KEY = "chatproprio_access_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  requireAuth = true
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  if (requireAuth) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let detail = `Erro ${res.status}`;
    try {
      const body = await res.json();
      if (typeof body?.detail === "string") {
        detail = body.detail;
      }
    } catch {
      // ignore json parse error
    }
    throw new ApiError(detail, res.status);
  }

  return res.json() as Promise<T>;
}

export const api = {
  // Auth
  listDemoAccounts: () =>
    request<
      {
        id: string;
        name: string;
        email: string;
        role: UserRole;
        department: string;
        is_online: boolean;
      }[]
    >("/auth/demo-accounts", {}, false),

  login: (email: string, password: string) =>
    request<{ access_token: string; token_type: string; user: User }>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
      false
    ),

  getMe: () => request<User>("/auth/me"),

  toggleMyOnline: (is_online: boolean) =>
    request<User>("/auth/me/online", {
      method: "PATCH",
      body: JSON.stringify({ is_online }),
    }),

  // Users
  listUsers: () => request<User[]>("/users"),

  createUser: (data: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    department: string;
  }) =>
    request<User>("/users", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateUser: (
    userId: string,
    data: Partial<{
      name: string;
      role: UserRole;
      department: string;
      is_active: boolean;
      is_online: boolean;
      password: string;
    }>
  ) =>
    request<User>(`/users/${userId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  // Conversations
  listConversations: (params: {
    tab: InboxTab;
    channel?: ChannelType | null;
    search?: string;
  }) => {
    const query = new URLSearchParams({ tab: params.tab });
    if (params.channel) query.set("channel", params.channel);
    if (params.search && params.search.trim()) {
      query.set("search", params.search.trim());
    }
    return request<{ items: Conversation[]; counts: InboxCounts }>(
      `/conversations?${query.toString()}`
    );
  },

  getConversation: (id: string) =>
    request<ConversationDetail>(`/conversations/${id}`),

  markRead: (id: string) =>
    request<Conversation>(`/conversations/${id}/read`, { method: "POST" }),

  claimConversation: (id: string) =>
    request<Conversation>(`/conversations/${id}/claim`, { method: "POST" }),

  sendAgentMessage: (id: string, content: string, is_internal = false) =>
    request<Message>(`/conversations/${id}/messages`, {
      method: "POST",
      body: JSON.stringify({ content, is_internal }),
    }),

  transferConversation: (
    id: string,
    data: { target_user_id?: string | null; return_to_queue?: boolean; note?: string }
  ) =>
    request<Conversation>(`/conversations/${id}/transfer`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  closeConversation: (
    id: string,
    data: { outcome: CloseOutcome; closing_notes?: string }
  ) =>
    request<Conversation>(`/conversations/${id}/close`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  reopenConversation: (id: string) =>
    request<Conversation>(`/conversations/${id}/reopen`, { method: "POST" }),

  // Contacts
  updateContact: (
    contactId: string,
    data: Partial<{
      name: string;
      phone: string | null;
      instagram_handle: string | null;
      email: string | null;
      tags: string[];
      notes: string;
    }>
  ) =>
    request<Contact>(`/contacts/${contactId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  // Bot & Channels
  getBotConfig: () => request<BotConfig>("/bot/config"),

  updateBotConfig: (
    data: Omit<BotConfig, "id" | "updated_at">
  ) =>
    request<BotConfig>("/bot/config", {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  getChannelsStatus: () => request<ChannelsStatus>("/bot/channels-status"),

  // Analytics
  getAnalyticsSummary: () => request<AnalyticsSummary>("/analytics/summary"),

  // Simulator
  sendSimulatorInbound: (data: {
    channel: ChannelType;
    customer_name: string;
    phone?: string;
    instagram_handle?: string;
    text: string;
    selected_option_id?: string;
    force_new_conversation?: boolean;
  }) =>
    request<InboundTurnResponse>(
      "/simulator/inbound",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      false
    ),
};
