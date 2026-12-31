import type { Metadata, Viewport } from "next";
import { Bagel_Fat_One, Nunito } from "next/font/google";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { TabBar } from "@/components/TabBar";
import "./globals.css";

const display = Bagel_Fat_One({
  variable: "--font-display",
  weight: "400",
  subsets: ["latin"],
});

const body = Nunito({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Eat What?",
  applicationName: "Eat What",
  appleWebApp: {
    capable: true,
    title: "Eat What",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#fff8ee",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-SG"
      data-scroll-behavior="smooth"
      className={`${display.variable} ${body.variable} h-full`}
    >
      <body className="min-h-full antialiased">
        <GoogleAnalytics />
        <main id="main" className="app-main mx-auto w-full max-w-md">
          {children}
        </main>
        <TabBar />
      </body>
    </html>
  );
}
