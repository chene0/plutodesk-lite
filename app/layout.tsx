import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { getDb } from "@/db";
import { courses } from "@/db/schema";
import { Sidebar } from "@/components/sidebar";
import { SessionProvider } from "@/components/session-provider";
import { auth } from "@/lib/auth";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PlutoDesk Lite",
  description: "Personal mistake tracker",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  // Only load courses when authenticated so unauthenticated renders don't query DB
  const courseList = session
    ? await getDb().select().from(courses).orderBy(courses.createdAt)
    : [];

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geist.className} antialiased`}>
        <SessionProvider>
          {session ? (
            <div className="flex h-screen overflow-hidden">
              <Sidebar courses={courseList} />
              <main className="flex-1 overflow-y-auto">{children}</main>
            </div>
          ) : (
            <>{children}</>
          )}
        </SessionProvider>
      </body>
    </html>
  );
}
