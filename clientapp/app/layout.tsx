import type { Metadata } from "next";
import { Kanit } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import ThemeToggle from "../components/ThemeToggle";
import { LanguageProvider } from "../lib/i18n";
import "./globals.css";

const kanit = Kanit({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-kanit",
});

export const metadata: Metadata = {
  title: "fakwainaijai",
  description: "สร้างหรือเข้าร่วมห้องเพื่อแชร์ไฟล์กับทีมของคุณ",
  icons: {
    icon: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" data-theme="light" suppressHydrationWarning className={`${kanit.variable} h-full`}>
      <head>
        {/* Applies the saved/system theme and saved language before first paint to avoid a flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.setAttribute("data-theme",t);var l=localStorage.getItem("lang");if(l==="th"||l==="en"){document.documentElement.lang=l}}catch(e){}})()`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-stone-50 dark:bg-stone-950 font-kanit">
        <LanguageProvider>
          <Navbar />
          {children}
          <Footer />
          <ThemeToggle />
        </LanguageProvider>
        <Analytics />
      </body>
    </html>
  );
}
