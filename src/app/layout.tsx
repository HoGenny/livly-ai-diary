import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Gowun_Dodum, Jua, Nanum_Myeongjo } from "next/font/google";
import "./globals.css";

const body = Gowun_Dodum({ weight: "400", variable: "--font-body", preload: false });
const game = Jua({ weight: "400", variable: "--font-game", preload: false });
const latin = Cormorant_Garamond({ weight: "500", style: "italic", subsets: ["latin"], variable: "--font-latin" });
const diary = Nanum_Myeongjo({ weight: ["400", "700"], variable: "--font-diary-face", preload: false });

export const metadata: Metadata = {
  title: "리블리 AI 관찰일지",
  description: "돌봄 기록이 성격이 되고, 매일 관찰일지로 남는 리블리 데모",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1f2b1a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${body.variable} ${game.variable} ${diary.variable} ${latin.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
