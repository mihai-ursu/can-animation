import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dr Pepper® — The Original",
  description: "Explore the original Dr Pepper can in a four-can interactive gallery.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full font-sans text-cherry">{children}</body>
    </html>
  );
}
