import type { Metadata } from "next";
import "./globals.css";
import { FirebaseProvider } from "@/components/firebase-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Candy Store — Shop Happy",
  description: "Discover delightful finds across fashion, electronics, beauty and home.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <FirebaseProvider>
          <SiteHeader />
          {children}
          <SiteFooter />
        </FirebaseProvider>
      </body>
    </html>
  );
}
