/**
 * Seed data DEMO Ruang Donor.
 * Semua akun demo memakai domain @demo.bloodconnect.id dan password: Demo12345!
 * JANGAN dijalankan di production. Aman dijalankan ulang (idempotent: pakai upsert / cek dulu).
 *
 * Jalankan: npm run db:seed
 */
import { PrismaClient, BloodType, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const DEMO_PASSWORD = "Demo12345!";

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Seed DEMO tidak boleh dijalankan di production.");
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  // ── Akun admin ──
  await prisma.user.upsert({
    where: { email: "admin@demo.bloodconnect.id" },
    update: {},
    create: {
      name: "Admin Ruang Donor",
      email: "admin@demo.bloodconnect.id",
      phone: "081100000001",
      passwordHash,
      role: Role.ADMIN,
      emailVerifiedAt: new Date(),
    },
  });

  // ── Akun DEMO untuk peran lain (login pakai nomor HP atau email) ──
  const crew: Array<{ name: string; email: string; phone: string; role: Role }> = [
    { name: "Developer Demo", email: "developer@demo.bloodconnect.id", phone: "081100000002", role: Role.DEVELOPER },
    { name: "Staff Demo", email: "staff@demo.bloodconnect.id", phone: "081100000003", role: Role.STAFF },
    { name: "Petugas Medis Demo", email: "medis@demo.bloodconnect.id", phone: "081100000004", role: Role.MEDIC },
  ];
  for (const c of crew) {
    await prisma.user.upsert({
      where: { email: c.email },
      update: { role: c.role },
      create: { ...c, passwordHash, emailVerifiedAt: new Date() },
    });
  }

  // ── Pendonor DEMO (sesuai desain: Raihan, Andi, Dina, Rizky + beberapa lagi) ──
  const donors: Array<{
    name: string; email: string; blood: BloodType; district: string;
    lat: number; lng: number; verified: boolean; available: boolean;
    gender: "MALE" | "FEMALE"; lastDonation?: string;
  }> = [
    { name: "Raihan Gibran", email: "raihan@demo.bloodconnect.id", blood: "O_POS", district: "Rajabasa", lat: -5.3647, lng: 105.2427, verified: true, available: true, gender: "MALE", lastDonation: "2025-06-15" },
    { name: "Andi Pratama", email: "andi@demo.bloodconnect.id", blood: "A_POS", district: "Rajabasa", lat: -5.3700, lng: 105.2380, verified: true, available: true, gender: "MALE", lastDonation: "2026-02-10" },
    { name: "Dina Amelia", email: "dina@demo.bloodconnect.id", blood: "O_POS", district: "Kedaton", lat: -5.3891, lng: 105.2490, verified: true, available: true, gender: "FEMALE", lastDonation: "2026-04-22" },
    { name: "Rizky Ramadhan", email: "rizky@demo.bloodconnect.id", blood: "B_POS", district: "Sukarame", lat: -5.3560, lng: 105.3010, verified: true, available: true, gender: "MALE" },
    { name: "Siti Nurhaliza", email: "siti@demo.bloodconnect.id", blood: "AB_POS", district: "Tanjung Karang Pusat", lat: -5.4220, lng: 105.2600, verified: false, available: true, gender: "FEMALE" },
    { name: "Budi Santoso", email: "budi@demo.bloodconnect.id", blood: "A_NEG", district: "Way Halim", lat: -5.3980, lng: 105.2970, verified: true, available: false, gender: "MALE", lastDonation: "2026-10-01" },
  ];

  const donorProfileIds: Record<string, string> = {};
  for (const d of donors) {
    const user = await prisma.user.upsert({
      where: { email: d.email },
      update: {},
      create: {
        name: d.name, email: d.email, passwordHash,
        emailVerifiedAt: new Date(),
        donorProfile: {
          create: {
            bloodType: d.blood, gender: d.gender, city: "Bandar Lampung",
            district: d.district, latitude: d.lat, longitude: d.lng,
            weightKg: 62, isAvailable: d.available, isVerified: d.verified,
            lastDonationDate: d.lastDonation ? new Date(d.lastDonation) : null,
          },
        },
      },
      include: { donorProfile: true },
    });
    donorProfileIds[d.email] = user.donorProfile!.id;
  }
  // nomor HP demo untuk akun yang belum punya (urut 0811000001xx)
  for (const [i, d] of donors.entries()) {
    await prisma.user.updateMany({ where: { email: d.email, phone: null }, data: { phone: `08110000010${i}` } });
  }
  await prisma.user.updateMany({ where: { email: "admin@demo.bloodconnect.id", phone: null }, data: { phone: "081100000001" } });

  // ── Rumah sakit ──
  const hospitalData = [
    { name: "RS Advent Bandar Lampung", address: "Jl. Teuku Umar No.48", lat: -5.391866, lng: 105.262238 },
    { name: "RS Urip Sumoharjo", address: "Jl. Urip Sumoharjo No.200", lat: -5.3912, lng: 105.2689 },
    { name: "RS Bhayangkara", address: "Jl. Pramuka, Rajabasa", lat: -5.3611, lng: 105.2548 },
    { name: "UDD PMI Provinsi Lampung", address: "Jl. Sam Ratulangi No.105, Penengahan", lat: -5.400737, lng: 105.257579 },
    { name: "RSUD Dr. H. Abdul Moeloek", address: "Jl. Dr. Rivai No.6, Penengahan", lat: -5.403039, lng: 105.258435 },
    { name: "RS Imanuel Way Halim", address: "Jl. Soekarno-Hatta No.1, Way Dadi", lat: -5.386000, lng: 105.287773 },
    { name: "RS Hermina Lampung", address: "Jl. Tulang Bawang No.21-23, Enggal", lat: -5.417703, lng: 105.260845 },
    { name: "RS Budi Medika", address: "Jl. Yos Sudarso No.85, Bumi Waras", lat: -5.443612, lng: 105.279213 },
    { name: "RS Dr. A. Dadi Tjokrodipo", address: "Jl. Basuki Rahmat No.73, Sumur Putri", lat: -5.436275, lng: 105.253205 },
  ];
  const hospitals: Record<string, string> = {};
  for (const h of hospitalData) {
    const row = await prisma.hospital.upsert({
      where: { name_city: { name: h.name, city: "Bandar Lampung" } },
      update: { latitude: h.lat, longitude: h.lng },
      create: { name: h.name, address: h.address, city: "Bandar Lampung", latitude: h.lat, longitude: h.lng },
    });
    hospitals[h.name] = row.id;
  }

  const raihan = await prisma.user.findUniqueOrThrow({ where: { email: "raihan@demo.bloodconnect.id" } });
  const admin = await prisma.user.findUniqueOrThrow({ where: { email: "admin@demo.bloodconnect.id" } });

  // ── Riwayat donor Raihan (dashboard: Total Donor = 3, terakhir 15 Jun 2025 RS Advent) ──
  if ((await prisma.donation.count({ where: { donorId: donorProfileIds["raihan@demo.bloodconnect.id"] } })) === 0) {
    const rid = donorProfileIds["raihan@demo.bloodconnect.id"];
    await prisma.donation.createMany({
      data: [
        { donorId: rid, hospitalId: hospitals["RS Advent Bandar Lampung"], donatedAt: new Date("2025-06-15T09:00:00+07:00") },
        { donorId: rid, hospitalId: hospitals["RS Urip Sumoharjo"], donatedAt: new Date("2025-01-20T09:00:00+07:00") },
        { donorId: rid, hospitalId: hospitals["RS Bhayangkara"], donatedAt: new Date("2024-08-05T09:00:00+07:00") },
      ],
    });
  }

  // ── Data DEMO statistik: tanggal daftar dan riwayat donor tersebar 2024-2026 (hanya akun demo) ──
  // Penanda notes membuat bagian ini hanya berjalan sekali, jadi aman bila seed diulang.
  const DEMO_STAT = "Data demo statistik";
  if ((await prisma.donation.count({ where: { notes: DEMO_STAT } })) === 0) {
    const hosp = ["RS Advent Bandar Lampung", "RS Urip Sumoharjo", "RS Bhayangkara"];
    const history: Record<string, { joined: string; dates: string[] }> = {
      "raihan@demo.bloodconnect.id": { joined: "2024-06-10", dates: [] }, // riwayatnya sudah dibuat di atas
      "andi@demo.bloodconnect.id": { joined: "2024-11-03", dates: ["2024-12-15", "2025-04-02", "2025-08-20", "2025-12-05", "2026-02-10"] },
      "dina@demo.bloodconnect.id": { joined: "2025-02-14", dates: ["2025-03-10", "2025-07-01", "2025-10-18", "2026-01-24", "2026-04-22"] },
      "rizky@demo.bloodconnect.id": { joined: "2025-06-20", dates: ["2025-07-15", "2025-11-02", "2026-03-07", "2026-07-12", "2026-11-10"] },
      "siti@demo.bloodconnect.id": { joined: "2025-10-05", dates: ["2025-11-08", "2026-04-15"] },
      "budi@demo.bloodconnect.id": { joined: "2026-03-18", dates: ["2026-04-05", "2026-07-01", "2026-10-01"] },
    };
    let n = 0;
    for (const [email, h] of Object.entries(history)) {
      const id = donorProfileIds[email]!;
      const last = h.dates.at(-1);
      await prisma.donorProfile.update({
        where: { id },
        data: { createdAt: new Date(`${h.joined}T09:00:00+07:00`), ...(last ? { lastDonationDate: new Date(last) } : {}) },
      });
      if (h.dates.length) {
        await prisma.donation.createMany({
          data: h.dates.map((d, i) => ({
            donorId: id, hospitalId: hospitals[hosp[(n + i) % hosp.length]!], donatedAt: new Date(`${d}T09:00:00+07:00`), notes: DEMO_STAT,
          })),
        });
      }
      n++;
    }
  }

  // ── Permintaan darah ("Permintaan Terbaru") ──
  if ((await prisma.bloodRequest.count()) === 0) {
    const now = Date.now();
    await prisma.bloodRequest.createMany({
      data: [
        { requesterId: raihan.id, hospitalId: hospitals["UDD PMI Provinsi Lampung"], treatingHospital: "RS Advent Bandar Lampung", neededBy: new Date(now + 3 * 86400e3), patientName: "Pasien Demo 1", bloodType: "O_POS", unitsNeeded: 3, urgency: "URGENT", status: "PENDING", contactPhone: "081200000001", createdAt: new Date(now - 2 * 3600e3) },
        { requesterId: raihan.id, hospitalId: hospitals["UDD PMI Provinsi Lampung"], treatingHospital: "RS Urip Sumoharjo", neededBy: new Date(now + 5 * 86400e3), patientName: "Pasien Demo 2", bloodType: "A_NEG", unitsNeeded: 2, urgency: "NORMAL", status: "APPROVED", contactPhone: "081200000002", createdAt: new Date(now - 3 * 3600e3) },
        { requesterId: raihan.id, hospitalId: hospitals["UDD PMI Provinsi Lampung"], treatingHospital: "RS Bhayangkara", neededBy: new Date(now + 1 * 86400e3), patientName: "Pasien Demo 3", bloodType: "B_POS", unitsNeeded: 1, unitsFilled: 1, urgency: "NORMAL", status: "FULFILLED", contactPhone: "081200000003", createdAt: new Date(now - 5 * 3600e3) },
      ],
    });
  }

  // ── Kegiatan donor ──
  // Tiga kegiatan pertama = data demo lama (25 Nov, 06 Des, 13 Des 2026). Tiga berikutnya = kegiatan 2027
  // lengkap dengan koordinat, supaya tampil di halaman Peta. lat/lng bersifat opsional.
  const events: Array<{
    slug: string; title: string; organizer: string; locationName: string; address?: string;
    start: string; end: string; quota: number; lat?: number; lng?: number;
  }> = [
    { slug: "aksi-donor-darah-pmi-bandar-lampung-2026-11", title: "Aksi Donor Darah Bersama PMI Bandar Lampung", organizer: "PMI Bandar Lampung", locationName: "Gedung PMI Lampung", start: "2026-11-25T08:00:00+07:00", end: "2026-11-25T12:00:00+07:00", quota: 150 },
    { slug: "donor-darah-mall-kedaton-2026-12", title: "Donor Darah di Mall Kedaton", organizer: "PMI Bandar Lampung", locationName: "Mall Kedaton", start: "2026-12-06T10:00:00+07:00", end: "2026-12-06T16:00:00+07:00", quota: 100 },
    { slug: "gerakan-donor-darah-untuk-negeri-2026-12", title: "Gerakan Donor Darah Untuk Negeri", organizer: "Universitas Teknokrat Indonesia", locationName: "Universitas Teknokrat Indonesia", start: "2026-12-13T08:00:00+07:00", end: "2026-12-13T15:00:00+07:00", quota: 200 },
    { slug: "aksi-donor-darah-pmi-bandar-lampung-2027-01", title: "Aksi Donor Darah Bersama PMI Bandar Lampung", organizer: "PMI Bandar Lampung", locationName: "UDD PMI Provinsi Lampung", address: "Jl. Sam Ratulangi No.105, Penengahan", start: "2027-01-20T08:00:00+07:00", end: "2027-01-20T12:00:00+07:00", quota: 150, lat: -5.400737, lng: 105.257579 },
    { slug: "donor-darah-peduli-sesama-rs-advent-2027-01", title: "Donor Darah Peduli Sesama di RS Advent", organizer: "RS Advent Bandar Lampung", locationName: "RS Advent Bandar Lampung", address: "Jl. Teuku Umar No.48, Kedaton", start: "2027-01-27T09:00:00+07:00", end: "2027-01-27T14:00:00+07:00", quota: 100, lat: -5.391866, lng: 105.262238 },
    { slug: "donor-darah-akbar-rsud-abdul-moeloek-2027-02", title: "Donor Darah Akbar di RSUD Abdul Moeloek", organizer: "RSUD Dr. H. Abdul Moeloek", locationName: "RSUD Dr. H. Abdul Moeloek", address: "Jl. Dr. Rivai No.6, Penengahan", start: "2027-02-03T08:00:00+07:00", end: "2027-02-03T13:00:00+07:00", quota: 200, lat: -5.403039, lng: 105.258435 },
  ];
  for (const e of events) {
    await prisma.donationEvent.upsert({
      where: { slug: e.slug },
      // Koordinat hanya diperbarui untuk kegiatan yang memang punya; kegiatan lama dibiarkan apa adanya.
      update: e.lat != null && e.lng != null ? { latitude: e.lat, longitude: e.lng } : {},
      create: {
        slug: e.slug, title: e.title, organizer: e.organizer, locationName: e.locationName, address: e.address ?? null,
        city: "Bandar Lampung", startsAt: new Date(e.start), endsAt: new Date(e.end),
        quota: e.quota, status: "PUBLISHED", createdById: admin.id,
        latitude: e.lat ?? null, longitude: e.lng ?? null,
        description: "Mari ikut berpartisipasi dalam kegiatan donor darah untuk membantu sesama!",
      },
    });
  }

  // ── Penugasan petugas DEMO ke kegiatan pertama ──
  const firstEvent = await prisma.donationEvent.findUnique({ where: { slug: events[0]!.slug } });
  if (firstEvent) {
    for (const email of ["staff@demo.bloodconnect.id", "medis@demo.bloodconnect.id"]) {
      const u = await prisma.user.findUniqueOrThrow({ where: { email } });
      await prisma.eventAssignment.upsert({
        where: { eventId_userId: { eventId: firstEvent.id, userId: u.id } },
        update: {},
        create: { eventId: firstEvent.id, userId: u.id, createdById: admin.id },
      });
    }
  }

  // ── Tips kesehatan & notifikasi ──
  const tips = [
    { title: "Tips Menjaga Kesehatan", body: "Istirahat cukup, konsumsi makanan bergizi, dan perbanyak minum air putih sebelum dan sesudah donor." },
    { title: "Tidur Cukup Sebelum Donor", body: "Usahakan tidur yang cukup pada malam sebelum donor supaya badan segar." },
    { title: "Penuhi Zat Besi", body: "Konsumsi makanan kaya zat besi seperti daging tanpa lemak, bayam, dan kacang-kacangan." },
    { title: "Istirahat Setelah Donor", body: "Duduk dan beristirahat sekitar 10–15 menit setelah donor, sambil minum dan makan camilan." },
    { title: "Hindari Aktivitas Berat", body: "Jangan mengangkat beban berat atau berolahraga berat selama 24 jam setelah donor." },
  ];
  // Hanya menambah judul yang belum ada, jadi aman dijalankan ulang di database lama.
  for (const tip of tips) {
    if (!(await prisma.healthTip.findFirst({ where: { title: tip.title } }))) {
      await prisma.healthTip.create({ data: tip });
    }
  }
  if ((await prisma.notification.count({ where: { userId: raihan.id } })) === 0) {
    await prisma.notification.create({
      data: { userId: raihan.id, type: "EVENT", title: "Kegiatan donor baru di Bandar Lampung", body: "Aksi Donor Darah Bersama PMI — 25 Nov 2026." },
    });
  }

  console.log(`Seed DEMO selesai. Akun: admin@ / developer@ / staff@ / medis@ / raihan@demo.bloodconnect.id, password: ${DEMO_PASSWORD}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
