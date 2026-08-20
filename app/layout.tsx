import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "No Safe Harbor Battle Lab",
  description: "A local-first deckbuilder encounter prototyping and debugging workbench.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
