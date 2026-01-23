// src/app/layout.tsx
import type { Metadata } from "next";
import Sidebar from "@/components/Sidebar";
import { Inter } from "next/font/google"; // Fonte padrão (opcional)
import "./globals.css"; // Seus estilos globais
import QueryProvider from "@/components/QueryProvider"; 

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Meu App de Documentos",
  description: "MVP Frontend",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className={inter.className}>
        {/* Envolva o {children} com o QueryProvider */}
        <QueryProvider>
          <div style={{ display: 'flex', minHeight: '100vh' }}>
            <Sidebar />
            <main className="app-content" style={{ flex: 1 }}>
              {children}
            </main>
          </div>
        </QueryProvider>
      </body>
    </html>
  );
}