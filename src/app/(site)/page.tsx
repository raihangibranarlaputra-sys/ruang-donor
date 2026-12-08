import { prisma } from "@/lib/prisma";
import Hero from "@/components/home/Hero";
import QuickAccess from "@/components/home/QuickAccess";
import SearchSection from "@/components/home/SearchSection";
import StatsSection from "@/components/home/StatsSection";
import NextEvent from "@/components/home/NextEvent";
import WhyDonate from "@/components/home/WhyDonate";
import CtaBanner from "@/components/home/CtaBanner";

export const dynamic = "force-dynamic"; // statistik & kegiatan selalu dibaca langsung dari PostgreSQL

export default async function HomePage() {
  const [donors, donations, events, recipients, nextEvent] = await Promise.all([
    prisma.donorProfile.count(),
    prisma.donation.count({ where: { status: "COMPLETED" } }),
    prisma.donationEvent.count({ where: { status: { in: ["PUBLISHED", "ONGOING", "FINISHED"] } } }),
    prisma.bloodRequest.count({ where: { status: "FULFILLED" } }),
    prisma.donationEvent.findFirst({ where: { status: "PUBLISHED", endsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" } }),
  ]);

  return (
    <>
      <Hero />
      <QuickAccess />
      <SearchSection />
      <StatsSection stats={{ donors, donations, events, recipients }} />
      <NextEvent event={nextEvent} />
      <WhyDonate />
      <CtaBanner />
    </>
  );
}
