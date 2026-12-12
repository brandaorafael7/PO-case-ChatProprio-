"use client";

import React, { useEffect } from "react";
import { Loader2, X } from "lucide-react";
import { LoginView } from "@/components/LoginView";
import { NavRail } from "@/components/NavRail";
import { ChatThread } from "@/components/inbox/ChatThread";
import { ConversationList } from "@/components/inbox/ConversationList";
import { CustomerSidebar } from "@/components/inbox/CustomerSidebar";
import { ClientSimulatorDrawer } from "@/components/simulator/ClientSimulatorDrawer";
import { AnalyticsView } from "@/components/views/AnalyticsView";
import { BotChannelsView } from "@/components/views/BotChannelsView";
import { TeamView } from "@/components/views/TeamView";
import { useChatProprioStore } from "@/store/useChatProprioStore";

export default function ChatProprioPage() {
  const {
    currentUser,
    authChecked,
    activeView,
    toast,
    clearToast,
    bootstrapSession,
  } = useChatProprioStore();

  useEffect(() => {
    bootstrapSession();
  }, [bootstrapSession]);

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 text-zinc-500">
        <div className="flex items-center gap-2.5 text-sm font-medium">
          <Loader2 className="h-4 w-4 animate-spin text-red-600" />
          Carregando ChatProprio...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginView />;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-zinc-50 text-zinc-900">
      <NavRail />

      <main className="flex flex-1 min-w-0 overflow-hidden">
        {activeView === "inbox" && (
          <>
            <ConversationList />
            <ChatThread />
            <CustomerSidebar />
          </>
        )}
        {activeView === "analytics" && <AnalyticsView />}
        {activeView === "team" && <TeamView />}
        {activeView === "bot" && <BotChannelsView />}
      </main>

      {/* Slide-over Live Demo Simulator */}
      <ClientSimulatorDrawer />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed top-4 right-4 z-50 flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 shadow-lg ${
            toast.tone === "error"
              ? "border-red-200 bg-red-50 text-red-900"
              : toast.tone === "success"
              ? "border-red-200 bg-white text-zinc-900"
              : "border-zinc-200 bg-white text-zinc-900"
          }`}
        >
          <span
            className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
              toast.tone === "error"
                ? "bg-red-600"
                : toast.tone === "success"
                ? "bg-emerald-500"
                : "bg-red-600"
            }`}
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold">{toast.title}</p>
            {toast.description && (
              <p className="mt-0.5 text-xs text-zinc-600">{toast.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={clearToast}
            className="rounded p-0.5 text-zinc-400 hover:text-zinc-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
