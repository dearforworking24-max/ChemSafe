import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import AIChatbot from "@/components/AIChatbot"; //  1. นำเข้าแชทบอทมาที่นี่

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ChemSafe - ระบบจัดการความปลอดภัยสารเคมี",
  description: "ระบบค้นหา จัดการ และตรวจสอบความเข้ากันได้ของสารเคมี",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body className={inter.className}>
        <Navbar />
        {children}
        
        <AIChatbot /> {/*  2. เรียกใช้แชทบอทตรงนี้  */}
        
      </body>
    </html>
  );
}