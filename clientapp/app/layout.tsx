import type { Metadata } from "next";
import { Kanit } from "next/font/google";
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
    <html lang="th" className={`${kanit.variable} h-full`}>
      <body className="min-h-full flex flex-col bg-stone-50 font-kanit">{children}</body>
    </html>
  );
}
