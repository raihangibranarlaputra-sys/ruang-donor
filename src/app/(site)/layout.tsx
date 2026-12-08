import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const unread = user ? await prisma.notification.count({ where: { userId: user.id, isRead: false } }) : 0;
  return (
    <>
      <Navbar user={user ? { name: user.name, role: user.role, avatarUrl: user.avatarUrl } : null} unread={unread} />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
