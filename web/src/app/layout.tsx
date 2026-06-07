import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Everikobo — Notebook Records for MFB Loans",
  description:
    "Turn your handwritten business records into verified financial documents. Qualify for higher microfinance loans with AI-powered record verification.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
