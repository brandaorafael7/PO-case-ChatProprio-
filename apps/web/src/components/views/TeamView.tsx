"use client";

import React, { useEffect, useState } from "react";
import { Plus, ShieldCheck, UserCheck, UserPlus, UserRound, X } from "lucide-react";
import { api } from "@/lib/api";
import { getInitials } from "@/lib/format";
import { useChatProprioStore } from "@/store/useChatProprioStore";
import type { User, UserRole } from "@/types/chatproprio";

export function TeamView() {
  const { currentUser, teamUsers, fetchTeamUsers, showToast } = useChatProprioStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("123456");
  const [role, setRole] = useState<UserRole>("AGENT");
  const [department, setDepartment] = useState("Vendas Online");
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = currentUser?.role === "ADMIN";

  useEffect(() => {
    fetchTeamUsers();
  }, [fetchTeamUsers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.createUser({ name, email, password, role, department });
      await fetchTeamUsers();
      setModalOpen(false);
      setName("");
      setEmail("");
      setPassword("123456");
      setRole("AGENT");
      showToast("Funcionário cadastrado", `${name} já pode acessar o ChatProprio.`, "success");
    } catch (err) {
      showToast(
        "Erro ao cadastrar funcionário",
        err instanceof Error ? err.message : undefined,
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (user: User) => {
    try {
      await api.updateUser(user.id, { is_active: !user.is_active });
      await fetchTeamUsers();
      showToast(
        user.is_active ? "Acesso desativado" : "Acesso reativado",
        user.name,
        "info"
      );
    } catch (err) {
      showToast(
        "Erro ao atualizar perfil",
        err instanceof Error ? err.message : undefined,
        "error"
      );
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-zinc-50 p-6 lg:p-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
              Equipe & Perfis de Acesso
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Cada vendedor possui login próprio para assumir clientes da fila e acompanhar suas conversas.
            </p>
          </div>

          {isAdmin ? (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-red-700"
            >
              <UserPlus className="h-4 w-4" />
              Novo funcionário
            </button>
          ) : (
            <span className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-500">
              Apenas gestores podem adicionar perfis
            </span>
          )}
        </div>

        <div className="mt-6 overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-500">
              <tr>
                <th className="px-5 py-3">Funcionário</th>
                <th className="px-5 py-3">Perfil</th>
                <th className="px-5 py-3">Setor</th>
                <th className="px-5 py-3">Disponibilidade</th>
                <th className="px-5 py-3 text-right">Em atendimento</th>
                <th className="px-5 py-3 text-right">Finalizados</th>
                {isAdmin && <th className="px-5 py-3 text-right">Ação</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {teamUsers.map((u) => (
                <tr key={u.id} className={!u.is_active ? "opacity-55" : ""}>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 bg-zinc-100 text-xs font-semibold text-zinc-700">
                        {getInitials(u.name)}
                      </div>
                      <div>
                        <p className="font-medium text-zinc-900">
                          {u.name}
                          {u.id === currentUser?.id && (
                            <span className="ml-1.5 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600">
                              Você
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-zinc-500">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${
                        u.role === "ADMIN"
                          ? "border-red-200 bg-red-50 text-red-700"
                          : "border-zinc-200 bg-zinc-50 text-zinc-700"
                      }`}
                    >
                      {u.role === "ADMIN" ? (
                        <ShieldCheck className="h-3.5 w-3.5" />
                      ) : (
                        <UserRound className="h-3.5 w-3.5" />
                      )}
                      {u.role === "ADMIN" ? "Gestor" : "Vendedor"}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-zinc-600">{u.department}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                        !u.is_active
                          ? "text-zinc-400"
                          : u.is_online
                          ? "text-emerald-700"
                          : "text-amber-600"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          !u.is_active
                            ? "bg-zinc-300"
                            : u.is_online
                            ? "bg-emerald-500"
                            : "bg-amber-400"
                        }`}
                      />
                      {!u.is_active ? "Inativo" : u.is_online ? "Online" : "Em pausa"}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right font-medium text-zinc-900 tabular-nums">
                    {u.active_conversations ?? 0}
                  </td>
                  <td className="px-5 py-3.5 text-right text-zinc-600 tabular-nums">
                    {u.closed_conversations ?? 0}
                  </td>
                  {isAdmin && (
                    <td className="px-5 py-3.5 text-right">
                      {u.id !== currentUser?.id ? (
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u)}
                          className="rounded-md border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                        >
                          {u.is_active ? "Desativar" : "Reativar"}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
                          <UserCheck className="h-3.5 w-3.5" /> Atual
                        </span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Employee Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900">
                Cadastrar novo funcionário
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">
                  Nome completo
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: João Pedro"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus-visible:border-red-600 focus-visible:ring-2 focus-visible:ring-red-600/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">
                  E-mail de acesso
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="joao@chatproprio.com"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus-visible:border-red-600 focus-visible:ring-2 focus-visible:ring-red-600/20"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">
                    Senha inicial
                  </label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus-visible:border-red-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">
                    Perfil
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus-visible:border-red-600"
                  >
                    <option value="AGENT">Vendedor</option>
                    <option value="ADMIN">Gestor</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">
                  Setor / Equipe
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus-visible:border-red-600"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-zinc-200 px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {submitting ? "Criando..." : "Criar perfil"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
