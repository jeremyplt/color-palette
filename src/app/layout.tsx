import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Color Palette Generator", description: "Generate beautiful color palettes" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body className="antialiased bg-gray-950 text-gray-100">{children}</body></html>);
}
