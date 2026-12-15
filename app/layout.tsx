
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Configurações de SEO e identificação do site
export const metadata: Metadata = {
  title: {
    default: "KNIGHTS LAB | Biblioteca de Prompts",
    template: "%s | KNIGHTS LAB",
  },
  description:
    "Acesse a KNIGHTS LAB, sua biblioteca de prompts profissionais para criar conteúdos com inteligência artificial e potencializar seus resultados no TikTok Shop.",
  applicationName: "KNIGHTS LAB",
  keywords: [
    "Knights Lab",
    "Biblioteca de Prompts",
    "Inteligência Artificial",
    "TikTok Shop",
    "Criação de Conteúdo",
    "Prompts para IA",
  ],
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}
