"use client";

import React, { useEffect, useState } from "react";
import { Check, Plus, Save, Tag, UserRound, X } from "lucide-react";
import { ChannelBadge } from "@/components/ChannelBadge";
import { formatClockTime, getInitials } from "@/lib/format";
import { useChatProprioStore } from "@/store/useChatProprioStore";

const SUGGESTED_TAGS = ["Lead Quente", "Orçamento", "Cliente Recorrente", "VIP", "Pós-Venda"];

export function CustomerSidebar() {
  const { activeConversation, updateContact } = useChatProprioStore();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [instagram, setInstagram] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const contact = activeConversation?.contact;

  useEffect(() => {
    if (!contact) return;
    setName(contact.name || "");
    setPhone(contact.phone || "");
    setInstagram(contact.instagram_handle || "");
    setEmail(contact.email || "");
    setNotes(contact.notes || "");
    setTags(contact.tags || []);
    setSavedFeedback(false);
  }, [contact]);

  if (!activeConversation || !contact) {
    return (
      <aside className="hidden xl:flex h-full w-[300px] shrink-0 flex-col items-center justify-center border-l border-zinc-200 bg-white px-6 text-center">
        <UserRound className="h-6 w-6 text-zinc-300" />
        <p className="mt-2 text-xs font-medium text-zinc-500">
          Ficha do cliente
        </p>
        <p className="mt-1 text-[11px] text-zinc-400">
          Os dados de contato, tags e anotações do cliente aparecem aqui.
        </p>
      </aside>
    );
  }

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    const ok = await updateContact(contact.id, {
      name: name.trim() || contact.name,
      phone: phone.trim(),
      instagram_handle: instagram.trim(),
      email: email.trim(),
      notes,
      tags,
    });
    setSaving(false);
    if (ok) {
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 2000);
    }
  };

  const handleAddTag = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    if (tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setNewTag("");
      return;
    }
    const next = [...tags, clean];
    setTags(next);
    setNewTag("");
    updateContact(contact.id, { tags: next });
  };

  const handleRemoveTag = (target: string) => {
    const next = tags.filter((t) => t !== target);
    setTags(next);
    updateContact(contact.id, { tags: next });
  };

  return (
    <aside className="hidden xl:flex h-full w-[300px] shrink-0 flex-col border-l border-zinc-200 bg-white overflow-y-auto">
      {/* Header Summary */}
      <div className="border-b border-zinc-200 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-zinc-100 text-sm font-semibold text-zinc-700">
            {getInitials(contact.name)}
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-zinc-900">
              {contact.name}
            </h3>
            <div className="mt-1 flex items-center gap-1.5">
              <ChannelBadge channel={activeConversation.channel} />
            </div>
          </div>
        </div>

        {/* Triage Metadata */}
        <dl className="mt-4 space-y-1.5 rounded-lg border border-zinc-100 bg-zinc-50/80 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-zinc-500">Assunto</dt>
            <dd className="truncate font-medium text-zinc-800">
              {activeConversation.subject || "Triagem inicial"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-zinc-500">Responsável</dt>
            <dd className="truncate font-medium text-zinc-800">
              {activeConversation.assigned_user?.name || "Aguardando na fila"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-zinc-500">Entrada</dt>
            <dd className="font-medium text-zinc-800 tabular-nums">
              {formatClockTime(activeConversation.created_at)}
            </dd>
          </div>
        </dl>
      </div>

      {/* Editable Customer Data */}
      <form onSubmit={handleSave} className="space-y-3.5 border-b border-zinc-200 px-5 py-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Dados do cliente
          </span>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-medium text-white transition duration-150 hover:bg-red-700 disabled:opacity-60"
          >
            {savedFeedback ? (
              <>
                <Check className="h-3 w-3" /> Salvo
              </>
            ) : (
              <>
                <Save className="h-3 w-3" /> {saving ? "Salvando" : "Salvar"}
              </>
            )}
          </button>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-600">
            Nome completo
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-900 outline-none focus-visible:border-red-600 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-red-600/20"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-600">
            WhatsApp / Telefone
          </label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="5511999990000"
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-900 outline-none focus-visible:border-red-600 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-red-600/20"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-600">
            Instagram
          </label>
          <input
            type="text"
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
            placeholder="@usuario"
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-900 outline-none focus-visible:border-red-600 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-red-600/20"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-600">
            E-mail
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="cliente@email.com"
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-900 outline-none focus-visible:border-red-600 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-red-600/20"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-600">
            Anotações persistentes
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Preferências do cliente, orçamento enviado, histórico..."
            className="w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-900 outline-none focus-visible:border-red-600 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-red-600/20"
          />
        </div>
      </form>

      {/* Tags */}
      <div className="px-5 py-4">
        <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
          <Tag className="h-3.5 w-3.5" />
          Etiquetas
        </div>

        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700"
            >
              {tag}
              <button
                type="button"
                onClick={() => handleRemoveTag(tag)}
                aria-label={`Remover tag ${tag}`}
                className="text-zinc-400 hover:text-zinc-800"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>

        <div className="mt-2.5 flex gap-1.5">
          <input
            type="text"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddTag(newTag);
              }
            }}
            placeholder="Nova etiqueta..."
            className="flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs outline-none focus-visible:border-red-600 focus-visible:bg-white"
          />
          <button
            type="button"
            onClick={() => handleAddTag(newTag)}
            className="inline-flex items-center justify-center rounded-lg border border-zinc-200 bg-white px-2 text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1">
          {SUGGESTED_TAGS.filter((s) => !tags.includes(s)).map((sug) => (
            <button
              key={sug}
              type="button"
              onClick={() => handleAddTag(sug)}
              className="rounded border border-dashed border-zinc-300 px-1.5 py-0.5 text-[10px] text-zinc-500 transition hover:border-red-300 hover:text-red-700"
            >
              + {sug}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
