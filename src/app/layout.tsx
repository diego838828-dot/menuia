import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";

const geistSans = localFont({ src: "./fonts/GeistVF.woff", variable: "--font-geist-sans", weight: "100 900" });

export const metadata: Metadata = {
  title: { default: "MenuIA | Inteligência que transforma cardápios em vendas", template: "%s | MenuIA" },
  description: "Crie cardápios digitais com inteligência artificial, publique com QR Code e receba pedidos pelo WhatsApp.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className={geistSans.variable}>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
