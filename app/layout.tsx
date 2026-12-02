import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "canwemeet.io — 함께 찾는 약속 시간",
  description: "친구들과 가능한 날짜와 시간대를 공유하고 모두 되는 약속 시간을 찾아보세요.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="antialiased">{children}</body>
    </html>
  );
}
