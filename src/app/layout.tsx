// src/app/layout.tsx
import "./globals.css";
import type { Metadata } from "next";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Richardson Video – Wedding Booking",
  description: "Book your wedding film package with Richardson Video.",
  colorScheme: "light", // ✅ prevents iOS dark mode inversion
  openGraph: {
    title: "Richardson Video – Wedding Booking",
    description: "Book your wedding film package with Richardson Video.",
    url: "https://richardsonvideo.co.uk",
    siteName: "Richardson Video",
    images: [
      {
        url: "https://richardsonvideo.co.uk/og-image.jpg",
        width: 1200,
        height: 630,
      },
    ],
    locale: "en_GB",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="bg-white text-neutral-900" style={{ colorScheme: "light" }}>
      <head>
        {/* ✅ ensures Safari and iOS ignore dark mode */}
        <meta name="color-scheme" content="light" />
        <meta name="theme-color" content="#ffffff" />
      </head>
      <body className={`${inter.className} antialiased bg-white text-neutral-900`}>
        <main className="min-h-screen flex flex-col items-center justify-start p-4 md:p-8 bg-white">
          {children}
        </main>
      </body>
    </html>
  );
}
