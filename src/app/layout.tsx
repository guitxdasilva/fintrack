import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Finplanix - Dashboard Financeiro Pessoal",
  description:
    "Controle suas finanças pessoais com gráficos interativos, categorias e metas financeiras.",
  icons: {
    icon: "/favicon.ico",
    apple: "/icons/icon-192.png",
  },
  appleWebApp: { capable: true, title: "Finplanix", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className="h-full overflow-y-scroll">
      <body className={`${inter.variable} font-sans antialiased bg-slate-100 dark:bg-background`}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
