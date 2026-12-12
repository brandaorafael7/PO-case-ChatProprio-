"use client";

import React from "react";
import {
  BarChart3,
  Bot,
  Inbox,
  LogOut,
  MessageSquareText,
  Smartphone,
  Users,
} from "lucide-react";
import { getInitials } from "@/lib/format";
import { useChatProprioStore } from "@/store/useChatProprioStore";
import type { MainView } from "@/types/chatproprio";

export function NavRail() {
  const {
    currentUser,
    activeView,
    setActiveView,
    counts,
    simulatorOpen,
    setSimulatorOpen,
    toggleMyOnline,
    logout,
  } = useChatProprioStore();

  const navItems: {
    id: MainView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: "inbox", label: "Atendimentos", icon: Inbox, badge: counts.queue },
    { id: "analytics", label: "Painel", icon: BarChart3 },
    { id: "team", label: "Equipe", icon: Users },
    { id: "bot", label: "Bot & Canais", icon: Bot },
  ];

  return (
    <aside className="flex h-screen w-[68px] shrink-0 flex-col items-center justify-between border-r border-zinc-200 bg-white py-4 text-zinc-500">
      {/* Top: Brand + Primary Navigation */}
      <div className="flex flex-col items-center gap-5">
        <button
          type="button"
          onClick={() => setActiveView("inbox")}
          title="ChatProprio"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white shadow-sm transition duration-150 hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
        >
          <MessageSquareText className="h-5 w-5" />
        </button>

        <nav className="flex flex-col items-center gap-1.5" aria-label="Navegação principal">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                title={item.label}
                aria-label={item.label}
                className={`relative flex h-11 w-11 items-center justify-center rounded-xl transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 ${
                  isActive
                    ? "bg-red-50 text-red-600 ring-1 ring-red-200/80"
                    : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white tabular-nums">
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom: Simulator Trigger + Operator Presence + Logout */}
      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={() => setSimulatorOpen(!simulatorOpen)}
          title="Simular Cliente (WhatsApp / Instagram)"
          aria-label="Simular Cliente"
          className={`flex h-11 w-11 items-center justify-center rounded-xl border transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 ${
            simulatorOpen
              ? "border-red-600 bg-red-600 text-white"
              : "border-red-200 bg-red-50 text-red-600 hover:border-red-300 hover:bg-red-100"
          }`}
        >
          <Smartphone className="h-5 w-5" />
        </button>

        <div className="h-px w-8 bg-zinc-200" />

        {/* Operator Avatar with Online/Pause Toggle */}
        {currentUser && (
          <button
            type="button"
            onClick={toggleMyOnline}
            title={`${currentUser.name} (${
              currentUser.is_online ? "Online — clique para Pausar" : "Em Pausa — clique para ficar Online"
            })`}
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-red-200 bg-red-50 text-xs font-semibold text-red-700 transition duration-150 hover:border-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
          >
            {getInitials(currentUser.name)}
            <span
              className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${
                currentUser.is_online ? "bg-emerald-500" : "bg-amber-400"
              }`}
            />
          </button>
        )}

        <button
          type="button"
          onClick={logout}
          title="Sair / Trocar perfil"
          aria-label="Sair"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 transition duration-150 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}
