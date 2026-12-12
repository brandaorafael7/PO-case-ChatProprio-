"use client";

import React from "react";
import type { ChannelType } from "@/types/chatproprio";

export function WhatsAppIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

export function InstagramIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function ChannelBadge({
  channel,
  compact = false,
}: {
  channel: ChannelType;
  compact?: boolean;
}) {
  const isWhatsApp = channel === "WHATSAPP";
  if (compact) {
    return (
      <span
        title={isWhatsApp ? "WhatsApp" : "Instagram Direct"}
        className={`inline-flex h-5 w-5 items-center justify-center rounded-full border ${
          isWhatsApp
            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
            : "border-rose-200 bg-rose-50 text-rose-700"
        }`}
      >
        {isWhatsApp ? (
          <WhatsAppIcon className="h-3 w-3" />
        ) : (
          <InstagramIcon className="h-3 w-3" />
        )}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
        isWhatsApp
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-rose-200 bg-rose-50 text-rose-800"
      }`}
    >
      {isWhatsApp ? (
        <WhatsAppIcon className="h-3 w-3" />
      ) : (
        <InstagramIcon className="h-3 w-3" />
      )}
      {isWhatsApp ? "WhatsApp" : "Instagram"}
    </span>
  );
}
