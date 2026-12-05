import type { Metadata } from "next";
import "@fontsource-variable/montserrat/wght.css";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "Addwise — AI-директор по маркетингу",
  description: "Addwise управляет всей рекламой бизнеса: каналы, креативы, бюджет.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className="h-full antialiased">
      <body className="min-h-full font-sans">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
