import type { Metadata } from "next";
import localFont from "next/font/local";
import GlobalErrorBoundary from "@/components/GlobalErrorBoundary";
import "./globals.css";

// Fonts are stored in the project, so a build never depends on Google Fonts answering correctly.
const display = localFont({
  src: "./fonts/bricolage-grotesque.woff2",
  weight: "200 800",
  variable: "--font-display",
});
const tech = localFont({
  src: "./fonts/space-grotesk.woff2",
  weight: "300 700",
  variable: "--font-tech",
});
const body = localFont({
  src: "./fonts/hanken-grotesk.woff2",
  weight: "100 900",
  variable: "--font-body",
});
const mono = localFont({
  src: "./fonts/jetbrains-mono.woff2",
  weight: "100 800",
  variable: "--font-mono",
});
const script = localFont({
  src: "./fonts/italianno.woff2",
  weight: "400",
  variable: "--font-script",
});

export const metadata: Metadata = {
  title: "Shubham Ahuja",
  description:
    "Portfolio of Shubham Ahuja — AI Engineer & Data Scientist based in Delhi, India. Built for intelligence.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`${display.variable} ${tech.variable} ${body.variable} ${mono.variable} ${script.variable}`}
      >
        <GlobalErrorBoundary>
          {children}
        </GlobalErrorBoundary>
      </body>
    </html>
  );
}
