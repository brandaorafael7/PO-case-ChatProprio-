"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, Loader2, Lock, Mail, MessageSquareText, ShieldCheck, UserRound } from "lucide-react";
import { api } from "@/lib/api";
import { getInitials } from "@/lib/format";
import { useChatProprioStore } from "@/store/useChatProprioStore";
import type { UserRole } from "@/types/chatproprio";

interface DemoAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  is_online: boolean;
}

export function LoginView() {
  const { login, authLoading } = useChatProprioStore();
  const [email, setEmail] = useState("ana@chatproprio.com");
  const [password, setPassword] = useState("123456");
  const [error, setError] = useState<string | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);

  useEffect(() => {
    api
      .listDemoAccounts()
      .then(setDemoAccounts)
      .catch(() => setDemoAccounts([]));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await login(email, password);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível entrar. Verifique se o servidor está rodando."
      );
    }
  };

  const handleQuickLogin = async (accEmail: string) => {
    setEmail(accEmail);
    setPassword("123456");
    setError(null);
    try {
      await login(accEmail, "123456");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao entrar.");
    }
  };

  return (
    <div className="flex min-h-screen bg-white text-zinc-900">
      {/* Left Brand Column — Red & White Company Identity */}
      <div className="hidden lg:flex lg:w-[44%] flex-col justify-between border-r border-red-800 bg-red-600 px-12 py-12 text-white">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-red-600 shadow-sm">
              <MessageSquareText className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-semibold tracking-tight text-white">
                ChatProprio
              </span>
              <p className="text-xs text-red-100">Central de Vendas Omnichannel</p>
            </div>
          </div>

          <div className="mt-16 max-w-md">
            <h1 className="text-3xl font-semibold tracking-tight text-white leading-tight">
              Atendimento organizado para converter leads do Instagram e WhatsApp.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-red-100">
              O chatbot faz a triagem inicial, identifica o cliente e distribui na
              fila compartilhada para qualquer vendedor disponível assumir em um clique.
            </p>

            <div className="mt-10 space-y-4 border-t border-red-500/70 pt-8 text-sm text-red-50">
              <div className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-white shrink-0" />
                <p>
                  <strong className="font-semibold text-white">WhatsApp e Instagram unificados</strong>{" "}
                  em uma única caixa de entrada em tempo real.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-white shrink-0" />
                <p>
                  <strong className="font-semibold text-white">Perfil próprio por vendedor</strong>{" "}
                  com controle de fila, histórico do cliente e transferências.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-white shrink-0" />
                <p>
                  <strong className="font-semibold text-white">Chatbot editável pelo gestor</strong>{" "}
                  sem depender de suporte externo para ajustar mensagens.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-red-200">
          ChatProprio &copy; {new Date().getFullYear()} • Plataforma Proprietária de Atendimento
        </p>
      </div>

      {/* Right Auth Form Column */}
      <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50/50 px-6 py-12">
        <div className="w-full max-w-[420px]">
          {/* Mobile Brand Header */}
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-600 text-white">
              <MessageSquareText className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-zinc-900">
              ChatProprio
            </span>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-7">
            <div className="mb-6">
              <h2 className="text-xl font-semibold tracking-tight text-zinc-900">
                Entrar na central
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                Acesse com seu perfil de vendedor ou gestor.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-xs font-medium text-zinc-700"
                >
                  E-mail corporativo
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@empresa.com"
                    className="w-full rounded-lg border border-zinc-300 bg-white py-2.5 pl-9 pr-3 text-sm text-zinc-900 outline-none transition duration-150 placeholder:text-zinc-400 focus-visible:border-red-600 focus-visible:ring-2 focus-visible:ring-red-600/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-xs font-medium text-zinc-700"
                >
                  Senha
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full rounded-lg border border-zinc-300 bg-white py-2.5 pl-9 pr-3 text-sm text-zinc-900 outline-none transition duration-150 placeholder:text-zinc-400 focus-visible:border-red-600 focus-visible:ring-2 focus-visible:ring-red-600/20"
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition duration-150 hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {authLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Entrando...
                  </>
                ) : (
                  <>
                    Entrar no ChatProprio
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Demo Quick Switcher */}
          {demoAccounts.length > 0 && (
            <div className="mt-5 rounded-xl border border-zinc-200 bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-700">
                  Acesso rápido (Perfis de demonstração)
                </span>
                <span className="text-[11px] text-zinc-400">Senha: 123456</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {demoAccounts.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    disabled={authLoading}
                    onClick={() => handleQuickLogin(acc.email)}
                    className="flex items-center gap-2.5 rounded-lg border border-zinc-200 bg-white p-2.5 text-left transition duration-150 hover:border-red-300 hover:bg-red-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-50 text-xs font-semibold text-red-700 border border-red-100">
                      {getInitials(acc.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-zinc-900">
                        {acc.name}
                      </p>
                      <p className="flex items-center gap-1 truncate text-[11px] text-zinc-500">
                        {acc.role === "ADMIN" ? (
                          <ShieldCheck className="h-3 w-3 text-red-600 shrink-0" />
                        ) : (
                          <UserRound className="h-3 w-3 text-zinc-400 shrink-0" />
                        )}
                        {acc.role === "ADMIN" ? "Gestor" : "Vendedor"}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
