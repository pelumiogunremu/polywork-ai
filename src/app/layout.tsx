import type { Metadata } from "next";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "PolyWork AI — One desk for all your jobs. Zero mix-ups.",
  description:
    "Keep every job separate with its own rules, apps, and assistant. Review drafts in one calm desk before anything is sent.",
  icons: {
    icon: [
      { url: "/polywork-icon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/polywork-icon.svg",
    apple: "/polywork-icon.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${newsreader.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F6F8FB] text-[#171717]">
        {children}
      </body>
    </html>
  );
}
