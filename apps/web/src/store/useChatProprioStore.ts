import { create } from "zustand";
import { api, ApiError, getStoredToken, setStoredToken, WS_BASE_URL } from "@/lib/api";
import type {
  ChannelType,
  CloseOutcome,
  Contact,
  Conversation,
  ConversationDetail,
  InboxCounts,
  InboxTab,
  MainView,
  Message,
  User,
} from "@/types/chatproprio";

interface ToastNotice {
  id: number;
  title: string;
  description?: string;
  tone: "info" | "success" | "error";
}

interface ChatProprioState {
  // Auth
  currentUser: User | null;
  authChecked: boolean;
  authLoading: boolean;

  // Navigation & UI
  activeView: MainView;
  simulatorOpen: boolean;
  toast: ToastNotice | null;
  wsConnected: boolean;

  // Team cache
  teamUsers: User[];

  // Inbox state
  activeTab: InboxTab;
  channelFilter: ChannelType | null;
  searchQuery: string;
  conversations: Conversation[];
  counts: InboxCounts;
  loadingList: boolean;

  // Active thread
  activeConversationId: string | null;
  activeConversation: ConversationDetail | null;
  loadingThread: boolean;

  // WebSocket handle
  inboxSocket: WebSocket | null;

  // Actions
  showToast: (title: string, description?: string, tone?: ToastNotice["tone"]) => void;
  clearToast: () => void;
  setActiveView: (view: MainView) => void;
  setSimulatorOpen: (open: boolean) => void;

  bootstrapSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  toggleMyOnline: () => Promise<void>;

  fetchTeamUsers: () => Promise<void>;
  setInboxFilters: (partial: {
    tab?: InboxTab;
    channel?: ChannelType | null;
    search?: string;
  }) => Promise<void>;
  fetchConversations: (silent?: boolean) => Promise<void>;
  selectConversation: (id: string | null) => Promise<void>;

  claimConversation: (id: string) => Promise<boolean>;
  sendAgentMessage: (id: string, content: string, isInternal?: boolean) => Promise<boolean>;
  transferConversation: (
    id: string,
    payload: { target_user_id?: string | null; return_to_queue?: boolean; note?: string }
  ) => Promise<boolean>;
  closeConversation: (
    id: string,
    outcome: CloseOutcome,
    closingNotes?: string
  ) => Promise<boolean>;
  reopenConversation: (id: string) => Promise<boolean>;
  updateContact: (
    contactId: string,
    data: Partial<Pick<Contact, "name" | "phone" | "instagram_handle" | "email" | "tags" | "notes">>
  ) => Promise<boolean>;

  connectInboxWs: () => void;
  disconnectInboxWs: () => void;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

export const useChatProprioStore = create<ChatProprioState>((set, get) => ({
  currentUser: null,
  authChecked: false,
  authLoading: false,

  activeView: "inbox",
  simulatorOpen: false,
  toast: null,
  wsConnected: false,

  teamUsers: [],

  activeTab: "queue",
  channelFilter: null,
  searchQuery: "",
  conversations: [],
  counts: { queue: 0, mine: 0, all_active: 0, closed: 0 },
  loadingList: false,

  activeConversationId: null,
  activeConversation: null,
  loadingThread: false,

  inboxSocket: null,

  showToast: (title, description, tone = "info") => {
    if (toastTimer) clearTimeout(toastTimer);
    const id = Date.now();
    set({ toast: { id, title, description, tone } });
    toastTimer = setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null });
    }, 4000);
  },

  clearToast: () => set({ toast: null }),

  setActiveView: (view) => set({ activeView: view }),

  setSimulatorOpen: (open) => set({ simulatorOpen: open }),

  bootstrapSession: async () => {
    const token = getStoredToken();
    if (!token) {
      set({ authChecked: true, currentUser: null });
      return;
    }
    try {
      const user = await api.getMe();
      set({ currentUser: user, authChecked: true });
      await Promise.all([get().fetchTeamUsers(), get().fetchConversations()]);
      get().connectInboxWs();
    } catch {
      setStoredToken(null);
      set({ currentUser: null, authChecked: true });
    }
  },

  login: async (email, password) => {
    set({ authLoading: true });
    try {
      const res = await api.login(email, password);
      setStoredToken(res.access_token);
      set({
        currentUser: res.user,
        authChecked: true,
        authLoading: false,
        activeView: "inbox",
        activeTab: "queue",
      });
      await Promise.all([get().fetchTeamUsers(), get().fetchConversations()]);
      get().connectInboxWs();
      get().showToast(`Bem-vindo(a), ${res.user.name}`, "Sessão iniciada no ChatProprio.", "success");
    } catch (err) {
      set({ authLoading: false });
      throw err;
    }
  },

  logout: () => {
    get().disconnectInboxWs();
    setStoredToken(null);
    set({
      currentUser: null,
      activeConversationId: null,
      activeConversation: null,
      conversations: [],
      teamUsers: [],
      simulatorOpen: false,
    });
  },

  toggleMyOnline: async () => {
    const user = get().currentUser;
    if (!user) return;
    try {
      const updated = await api.toggleMyOnline(!user.is_online);
      set({ currentUser: updated });
      get().fetchTeamUsers();
      get().showToast(
        updated.is_online ? "Você está Online" : "Status alterado para Pausa",
        updated.is_online
          ? "Pronto para receber e assumir novos atendimentos."
          : "Você não receberá novos encaminhamentos automáticos.",
        "info"
      );
    } catch (err) {
      get().showToast(
        "Erro ao alterar status",
        err instanceof Error ? err.message : undefined,
        "error"
      );
    }
  },

  fetchTeamUsers: async () => {
    try {
      const users = await api.listUsers();
      set({ teamUsers: users });
    } catch {
      // silent
    }
  },

  setInboxFilters: async (partial) => {
    set((state) => ({
      activeTab: partial.tab !== undefined ? partial.tab : state.activeTab,
      channelFilter:
        partial.channel !== undefined ? partial.channel : state.channelFilter,
      searchQuery: partial.search !== undefined ? partial.search : state.searchQuery,
    }));
    await get().fetchConversations();
  },

  fetchConversations: async (silent = false) => {
    if (!silent) set({ loadingList: true });
    try {
      const { activeTab, channelFilter, searchQuery } = get();
      const res = await api.listConversations({
        tab: activeTab,
        channel: channelFilter,
        search: searchQuery,
      });
      set({
        conversations: res.items,
        counts: res.counts,
        loadingList: false,
      });
    } catch {
      set({ loadingList: false });
    }
  },

  selectConversation: async (id) => {
    if (!id) {
      set({ activeConversationId: null, activeConversation: null });
      return;
    }
    set({ activeConversationId: id, loadingThread: true });
    try {
      const detail = await api.getConversation(id);
      set({ activeConversation: detail, loadingThread: false });
      if (detail.unread_count > 0) {
        await api.markRead(id);
        set((state) => ({
          conversations: state.conversations.map((c) =>
            c.id === id ? { ...c, unread_count: 0 } : c
          ),
          activeConversation:
            state.activeConversation?.id === id
              ? { ...state.activeConversation, unread_count: 0 }
              : state.activeConversation,
        }));
      }
    } catch (err) {
      set({ loadingThread: false });
      get().showToast(
        "Erro ao carregar conversa",
        err instanceof Error ? err.message : undefined,
        "error"
      );
    }
  },

  claimConversation: async (id) => {
    try {
      await api.claimConversation(id);
      set({ activeTab: "mine" });
      await Promise.all([get().fetchConversations(true), get().selectConversation(id)]);
      get().showToast("Atendimento assumido", "A conversa agora está em Meus Atendimentos.", "success");
      return true;
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Não foi possível assumir esta conversa.";
      get().showToast("Atendimento indisponível", msg, "error");
      await get().fetchConversations(true);
      return false;
    }
  },

  sendAgentMessage: async (id, content, isInternal = false) => {
    try {
      const created = await api.sendAgentMessage(id, content, isInternal);
      set((state) => {
        if (state.activeConversation?.id !== id) return state;
        const already = state.activeConversation.messages.some((m) => m.id === created.id);
        return {
          activeConversation: {
            ...state.activeConversation,
            messages: already
              ? state.activeConversation.messages
              : [...state.activeConversation.messages, created],
          },
        };
      });
      await get().fetchConversations(true);
      return true;
    } catch (err) {
      get().showToast(
        "Falha ao enviar mensagem",
        err instanceof Error ? err.message : undefined,
        "error"
      );
      return false;
    }
  },

  transferConversation: async (id, payload) => {
    try {
      await api.transferConversation(id, payload);
      await Promise.all([get().fetchConversations(true), get().selectConversation(id)]);
      get().showToast(
        payload.return_to_queue ? "Devolvido para a fila" : "Atendimento transferido",
        undefined,
        "success"
      );
      return true;
    } catch (err) {
      get().showToast(
        "Erro ao transferir",
        err instanceof Error ? err.message : undefined,
        "error"
      );
      return false;
    }
  },

  closeConversation: async (id, outcome, closingNotes) => {
    try {
      await api.closeConversation(id, { outcome, closing_notes: closingNotes });
      await Promise.all([get().fetchConversations(true), get().selectConversation(id)]);
      get().showToast("Atendimento finalizado", "Desfecho registrado com sucesso.", "success");
      return true;
    } catch (err) {
      get().showToast(
        "Erro ao finalizar",
        err instanceof Error ? err.message : undefined,
        "error"
      );
      return false;
    }
  },

  reopenConversation: async (id) => {
    try {
      await api.reopenConversation(id);
      set({ activeTab: "mine" });
      await Promise.all([get().fetchConversations(true), get().selectConversation(id)]);
      get().showToast("Atendimento reaberto", undefined, "success");
      return true;
    } catch (err) {
      get().showToast(
        "Erro ao reabrir",
        err instanceof Error ? err.message : undefined,
        "error"
      );
      return false;
    }
  },

  updateContact: async (contactId, data) => {
    try {
      const updated = await api.updateContact(contactId, data);
      set((state) => ({
        conversations: state.conversations.map((c) =>
          c.contact_id === contactId ? { ...c, contact: updated } : c
        ),
        activeConversation:
          state.activeConversation?.contact_id === contactId
            ? { ...state.activeConversation, contact: updated }
            : state.activeConversation,
      }));
      get().showToast("Dados do cliente salvos", undefined, "success");
      return true;
    } catch (err) {
      get().showToast(
        "Erro ao salvar contato",
        err instanceof Error ? err.message : undefined,
        "error"
      );
      return false;
    }
  },

  connectInboxWs: () => {
    const token = getStoredToken();
    if (!token || typeof window === "undefined") return;
    get().disconnectInboxWs();

    const ws = new WebSocket(`${WS_BASE_URL}/ws/inbox?token=${encodeURIComponent(token)}`);

    ws.onopen = () => {
      set({ wsConnected: true });
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        const eventType = data.event as string;

        if (eventType === "QUEUE_NEW_LEAD") {
          const conv = data.conversation as Conversation | undefined;
          const channelName = conv?.channel === "INSTAGRAM" ? "Instagram" : "WhatsApp";
          get().showToast(
            `Novo cliente na fila (${channelName})`,
            conv ? `${conv.contact.name} — ${conv.subject || "Aguardando atendimento"}` : undefined,
            "info"
          );
        }

        if (
          eventType === "NEW_MESSAGE" ||
          eventType === "QUEUE_NEW_LEAD" ||
          eventType === "INBOX_UPDATED" ||
          eventType === "CONVERSATION_CLAIMED" ||
          eventType === "CONVERSATION_TRANSFERRED" ||
          eventType === "CONVERSATION_CLOSED" ||
          eventType === "CONVERSATION_REOPENED"
        ) {
          const activeId = get().activeConversationId;
          const conv = data.conversation as Conversation | undefined;
          const incomingMsgs: Message[] = [];
          if (data.message) incomingMsgs.push(data.message as Message);
          if (data.bot_reply) incomingMsgs.push(data.bot_reply as Message);

          if (activeId && data.conversation_id === activeId) {
            set((state) => {
              if (!state.activeConversation) return state;
              const existingIds = new Set(state.activeConversation.messages.map((m) => m.id));
              const appended = incomingMsgs.filter((m) => !existingIds.has(m.id));
              return {
                activeConversation: {
                  ...state.activeConversation,
                  ...(conv || {}),
                  messages: [...state.activeConversation.messages, ...appended],
                },
              };
            });
          }

          get().fetchConversations(true);
        }

        if (eventType === "CONTACT_UPDATED" && data.contact) {
          const updatedContact = data.contact as Contact;
          set((state) => ({
            conversations: state.conversations.map((c) =>
              c.contact_id === updatedContact.id ? { ...c, contact: updatedContact } : c
            ),
            activeConversation:
              state.activeConversation?.contact_id === updatedContact.id
                ? { ...state.activeConversation, contact: updatedContact }
                : state.activeConversation,
          }));
        }

        if (eventType === "AGENT_PRESENCE_UPDATED") {
          get().fetchTeamUsers();
        }
      } catch {
        // ignore malformed ws frame
      }
    };

    ws.onclose = () => {
      set({ wsConnected: false, inboxSocket: null });
      if (get().currentUser) {
        reconnectTimer = setTimeout(() => get().connectInboxWs(), 3000);
      }
    };

    set({ inboxSocket: ws });
  },

  disconnectInboxWs: () => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    const existing = get().inboxSocket;
    if (existing) {
      existing.onclose = null;
      existing.close();
      set({ inboxSocket: null, wsConnected: false });
    }
  },
}));
