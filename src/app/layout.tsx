import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Backlog B2B | Ability Ativação",
  description: "Dashboard de acompanhamento do backlog de ativações B2B - Ability Telecom",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body style={{ background: 'var(--bg-primary)', minHeight: '100vh' }}>
        {children}
      </body>
    </html>
  );
}
