import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ZERO MCQ TEST",
  description: "Practice. Test. Improve.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="hi"><body>{children}</body></html>;
}
