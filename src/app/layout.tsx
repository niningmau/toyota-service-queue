import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Toyota ServiceQueue",
  description: "Booking servis bengkel Toyota, tracking status, dan dashboard admin.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
