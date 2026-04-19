/**
 * app/layout.js
 * -------------
 * Root layout — wraps every page with the AuthProvider so that any component
 * in the tree can call `useAuth()`.
 */

import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "SaralTech — Auth & Todo App",
  description: "Full-stack Authentication and Todo application built with Next.js 14 and Strapi v5",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {/* AuthProvider makes JWT + user available to every page */}
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
