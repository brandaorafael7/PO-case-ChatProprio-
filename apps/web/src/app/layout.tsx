import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ChatProprio — Central de Atendimento WhatsApp & Instagram",
  description:
    "Plataforma de chatbot de triagem e atendimento comercial multiatendente para WhatsApp e Instagram.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-zinc-50 font-sans text-zinc-900 antialiased">
        {children}
      </body>
    </html>
  );
}
