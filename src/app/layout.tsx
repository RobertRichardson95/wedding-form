// src/app/layout.tsx
import "./globals.css";
import type { Metadata } from "next";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "Richardson Video – Wedding Booking",
  description: "Book your wedding film package with Richardson Video.",
  // (no colorScheme here)
};

// NEW:
export const viewport = {
  colorScheme: "light",     // ✅ the supported place
  themeColor: "#ffffff",    // (optional) keeps address bar light on mobile
};


export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className="bg-white text-neutral-900"
      style={{ colorScheme: "light" }}
    >
      <head>
        {/* Prevent iOS Safari auto-dark inversion */}
        <meta name="color-scheme" content="light only" />
        <meta name="theme-color" content="#ffffff" />
      </head>
      <body className={`${inter.className} antialiased bg-white text-neutral-900`}>
        {children}
      </body>
    </html>
  );
}

