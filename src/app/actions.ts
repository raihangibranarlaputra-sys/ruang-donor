"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireAdmin, requireUser } from "@/lib/auth";
import { DISTRICTS, STATUS_LABEL, isDistrict } from "@/lib/blood";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { isLetterKeyOf } from "@/lib/files";
import { readImage } from "@/lib/storage";
import { UDD_NAME } from "@/lib/udd";

const go = (path: string, key: "ok" | "error", msg: string): never =>
  redirect(`${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(msg)}`);

const wib = (v: string) => new Date(v.length === 16 ? `${v}:00+07:00` : v); // input datetime-local = WIB
const str = (fd: FormData, k: string) => (fd.get(k) ?? "").toString().trim();

const BLOOD = z.enum(["A_POS", "A_NEG", "B_POS", "B_NEG", "AB_POS", "AB_NEG", "O_POS", "O_NEG"]);

// ───────────────────────── Permintaan darah ─────────────────────────
const requestSchema = z.object({
  treatingHospital: z.string().trim().max(200, "Nama rumah sakit maksimal 200 karakter").optional(),
  letterKey: z.string().min(1, "Unggah foto surat permintaan darah dulu."),
  patientName: z.string().min(2, "Nama pasien wajib diisi").regex(/^[A-Za-z\u00C0-\u024F .'-]+$/, "Nama pasien hanya boleh berisi huruf.").max(120),
  bloodType: BLOOD,
  unitsNeeded: z.coerce.number().int().min(1, "Minimal 1 kantong").max(20, "Maksimal 20 kantong"),
  urgency: z.enum(["NORMAL", "URGENT", "CRITICAL"]),
    // hanya angka; bentuk nomor (08xxxxxxxxxx, atau 62xxxxxxxxxxx yang diubah jadi 08...) diperiksa setelah dinormalkan (isValidPhone) di createBloodRequest
  contactPhone: z.string().trim().regex(/^[0-9]+$/, "Nomor HP hanya boleh berisi angka.").min(8, "Nomor HP tidak valid (contoh 081234567890)").max(24, "Nomor HP tidak valid (contoh 081234567890)"),
  neededBy: z.string().min(1, "Isi tanggal dibutuhkan sebelum."),
  notes: z.string().max(1000).optional(),
});

export async function createBloodRequest(fd: FormData) {
  const user = await requireUser();
  const parsed = requestSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) go("/permintaan-darah/baru", "error", parsed.error.issues[0]!.message);
  const d = parsed.data!;
  const contactPhone = normalizePhone(d.contactPhone);
  if (!isValidPhone(contactPhone)) go("/permintaan-darah/baru", "error", "Nomor HP tidak valid (contoh 081234567890)");
  // Surat harus hasil unggahan pengguna ini sendiri dan filenya benar-benar ada.
  if (!isLetterKeyOf(user.id, d.letterKey) || !(await readImage(d.letterKey))) go("/permintaan-darah/baru", "error", "Foto surat tidak valid. Unggah ulang suratnya.");
  // Lokasi tetap: UDD PMI Provinsi Lampung (pemohon tidak memilih lokasi).
  const udd = await prisma.hospital.findFirst({ where: { name: UDD_NAME }, select: { id: true } });
  if (!udd) go("/permintaan-darah/baru", "error", "Lokasi UDD belum tersedia. Hubungi admin.");
  const neededBy = wib(d.neededBy);
  if (Number.isNaN(neededBy.getTime())) go("/permintaan-darah/baru", "error", "Tanggal dibutuhkan tidak valid.");
  if (neededBy < new Date()) go("/permintaan-darah/baru", "error", "Tanggal dibutuhkan tidak boleh di masa lalu.");

  await prisma.bloodRequest.create({
    data: {
      requesterId: user.id, hospitalId: udd!.id, patientName: d.patientName, bloodType: d.bloodType,
      unitsNeeded: d.unitsNeeded, urgency: d.urgency, contactPhone,
      neededBy, notes: d.notes || null, letterKey: d.letterKey, treatingHospital: d.treatingHospital || null,
    },
  });
  revalidatePath("/permintaan-darah");
  revalidatePath("/admin", "layout");
  go("/permintaan-darah", "ok", "Permintaan darah berhasil dikirim dan menunggu verifikasi admin.");
}

/** Pendonor menawarkan bantuan untuk sebuah permintaan. */
export async function offerHelp(fd: FormData) {
  const user = await requireUser();
  if (user.role !== "USER") go("/permintaan-darah", "error", "Hanya akun pendonor yang dapat menawarkan bantuan.");
  const profile = await prisma.donorProfile.findUnique({ where: { userId: user.id } });
  if (!profile) go("/dashboard/profil", "error", "Lengkapi profil pendonor dulu untuk menawarkan bantuan.");
  const requestId = z.string().uuid().safeParse(str(fd, "requestId"));
  if (!requestId.success) go("/permintaan-darah", "error", "Permintaan darah tidak ditemukan.");
  const request = await prisma.bloodRequest.findUnique({ where: { id: requestId.data }, select: { requesterId: true, status: true } });
  if (!request || !["PENDING", "APPROVED"].includes(request.status)) go("/permintaan-darah", "error", "Permintaan darah ini sudah tidak membutuhkan bantuan.");
  if (request!.requesterId === user.id) go("/permintaan-darah", "error", "Kamu tidak bisa menawarkan bantuan untuk permintaanmu sendiri.");
  await prisma.bloodRequestResponse.upsert({
    where: { requestId_donorId: { requestId: requestId.data!, donorId: user.id } },
    update: {},
    create: { requestId: requestId.data!, donorId: user.id },
  });
  revalidatePath("/permintaan-darah");
  go("/permintaan-darah", "ok", "Terima kasih! Tawaran bantuanmu sudah dicatat.");
}

/** Pemohon membatalkan permintaannya sendiri, hanya selama masih Pending atau Disetujui. */
export async function cancelBloodRequest(fd: FormData) {
  const user = await requireUser();
  const back = "/dashboard/permintaan";
  const id = z.string().uuid().safeParse(str(fd, "id"));
  if (!id.success) go(back, "error", "Permintaan darah tidak ditemukan.");
  // Pemilik dan status diperiksa di query yang sama, jadi permintaan orang lain tidak bisa dibatalkan.
  const result = await prisma.bloodRequest.updateMany({
    where: { id: id.data!, requesterId: user.id, status: { in: ["PENDING", "APPROVED"] } },
    data: { status: "CANCELLED" },
  });
  if (result.count === 0) go(back, "error", "Permintaan ini tidak bisa dibatalkan.");
  await prisma.auditLog.create({ data: { actorId: user.id, action: "REQUEST_CANCEL", entity: "blood_requests", entityId: id.data! } });
  revalidatePath("/permintaan-darah");
  revalidatePath("/admin", "layout");
  go(back, "ok", "Permintaan darah dibatalkan.");
}

// ───────────────────────── Kegiatan ─────────────────────────
export async function registerForEvent(fd: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/masuk?next=/kegiatan");
  if (user.mustChangePassword) redirect("/ganti-password");
  if (user.role !== "USER") go("/kegiatan", "error", "Akun admin dan petugas tidak dapat mendaftar sebagai peserta donor.");
  const parsedId = z.string().uuid().safeParse(str(fd, "eventId"));
  if (!parsedId.success) go("/kegiatan", "error", "Kegiatan tidak tersedia.");
  const eventId = parsedId.data!;
  // Sudah terdaftar (atau sudah hadir/selesai donor)? Jangan didaftarkan ulang: status ATTENDED tidak boleh turun jadi REGISTERED.
  const existing = await prisma.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId: user.id } }, select: { status: true } });
  if (existing && existing.status !== "CANCELLED") go("/kegiatan", "ok", "Kamu sudah terdaftar di kegiatan ini.");
  // Baris kegiatan dikunci selama cek kuota dan simpan pendaftaran: dua pendaftar bersamaan tidak bisa sama-sama lolos saat sisa kuota tinggal satu.
  const outcome = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM donation_events WHERE id = ${eventId}::uuid FOR UPDATE`;
    const event = await tx.donationEvent.findUnique({
      where: { id: eventId },
      include: { _count: { select: { registrations: { where: { status: { not: "CANCELLED" } } } } } },
    });
    if (!event || event.status !== "PUBLISHED" || event.endsAt < new Date()) return "unavailable" as const;
    if (event.quota && event._count.registrations >= event.quota) return "full" as const;
    await tx.eventRegistration.upsert({
      where: { eventId_userId: { eventId, userId: user.id } },
      update: { status: "REGISTERED" },
      create: { eventId, userId: user.id },
    });
    return "ok" as const;
  });
  if (outcome === "unavailable") go("/kegiatan", "error", "Kegiatan tidak tersedia.");
  if (outcome === "full") go("/kegiatan", "error", "Kuota kegiatan sudah penuh.");
  revalidatePath("/kegiatan");
  go("/kegiatan", "ok", "Kamu berhasil terdaftar. Sampai jumpa di lokasi!");
}

export async function cancelRegistration(fd: FormData) {
  const user = await requireUser();
  const parsedId = z.string().uuid().safeParse(str(fd, "eventId"));
  if (!parsedId.success) go("/kegiatan", "error", "Pendaftaran tidak ditemukan.");
  const eventId = parsedId.data!;
  const reg = await prisma.eventRegistration.findUnique({
    where: { eventId_userId: { eventId, userId: user.id } },
    select: { status: true, ticket: { select: { checkedInAt: true } } },
  });
  if (!reg || reg.status === "CANCELLED") go("/kegiatan", "error", "Pendaftaran tidak ditemukan atau sudah dibatalkan.");
  // Setelah check-in atau donor selesai, pendaftaran adalah riwayat: tidak boleh dibatalkan.
  if (reg!.status === "ATTENDED" || reg!.ticket?.checkedInAt) go("/kegiatan", "error", "Pendaftaran tidak bisa dibatalkan karena kamu sudah check-in di lokasi.");
  await prisma.eventRegistration.updateMany({ where: { eventId, userId: user.id, status: "REGISTERED" }, data: { status: "CANCELLED" } });
  revalidatePath("/kegiatan");
  go("/kegiatan", "ok", "Pendaftaran dibatalkan.");
}

// ───────────────────────── Profil pendonor ─────────────────────────
const profileSchema = z.object({
  name: z.string().min(2).max(120),
  // spasi/tanda boleh diketik; bentuk nomor diperiksa setelah dinormalkan (isValidPhone) di bawah
  phone: z.string().trim().min(8, "Nomor HP tidak valid (contoh 081234567890)").max(24, "Nomor HP tidak valid (contoh 081234567890)"),
  bloodType: BLOOD,
  gender: z.enum(["MALE", "FEMALE"]),
  birthDate: z.string().min(1, "Tanggal lahir wajib diisi"),
  weightKg: z.coerce.number().min(45, "Berat badan minimal 45 kg untuk donor").max(250),
  district: z.string().refine(isDistrict, "Pilih kecamatan"),
});

export async function saveDonorProfile(fd: FormData) {
  const user = await requireUser();
  if (user.role !== "USER") go("/", "error", "Hanya akun pendonor yang dapat mengisi profil pendonor.");
  const parsed = profileSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) go("/dashboard/profil", "error", parsed.error.issues[0]!.message);
  const d = parsed.data!;

  const birth = new Date(d.birthDate);
  const age = (Date.now() - birth.getTime()) / (365.25 * 24 * 3600 * 1000);
  if (Number.isNaN(age) || age < 17 || age > 65) go("/dashboard/profil", "error", "Usia pendonor harus 17–65 tahun.");

  const phone = normalizePhone(d.phone);
  if (!isValidPhone(phone)) go("/dashboard/profil", "error", "Nomor HP tidak valid (contoh 081234567890)");
  const taken = await prisma.user.findFirst({ where: { phone, NOT: { id: user.id } }, select: { id: true } });
  if (taken) go("/dashboard/profil", "error", "Nomor HP itu sudah dipakai akun lain.");

  const geo = DISTRICTS[d.district]!;
  const data = {
    bloodType: d.bloodType, gender: d.gender, birthDate: birth, weightKg: d.weightKg,
    city: "Bandar Lampung", district: d.district, latitude: geo.lat, longitude: geo.lng,
    isAvailable: fd.get("isAvailable") === "on",
  };
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { name: d.name, phone } }),
    prisma.donorProfile.upsert({ where: { userId: user.id }, update: data, create: { userId: user.id, ...data } }),
  ]);
  revalidatePath("/", "layout");
  go("/dashboard/profil", "ok", "Profil pendonor tersimpan.");
}

// ───────────────────────── Admin ─────────────────────────
export async function setRequestStatus(fd: FormData) {
  const admin = await requireAdmin();
  const idP = z.string().uuid().safeParse(str(fd, "id"));
  if (!idP.success) go("/admin/permintaan", "error", "Data tidak valid.");
  const id = idP.data!;
  const statusP = z.enum(["PENDING", "APPROVED", "FULFILLED", "REJECTED", "CANCELLED"]).safeParse(str(fd, "status"));
  if (!statusP.success) go("/admin/permintaan", "error", "Status tidak valid.");
  const status = statusP.data!;
   const req = await prisma.bloodRequest.findUniqueOrThrow({ where: { id } });
  // FULFILLED mengisi unitsFilled penuh; keluar dari FULFILLED harus mengembalikannya ke 0.
  if (req.status === status) go("/admin/permintaan", "ok", "Status permintaan tidak berubah.");
  const unitsFilled = status === "FULFILLED" ? req.unitsNeeded : req.status === "FULFILLED" ? 0 : undefined;
  await prisma.$transaction([
    prisma.bloodRequest.update({
      where: { id },
      data: { status, ...(unitsFilled !== undefined ? { unitsFilled } : {}) },
    }),
    prisma.notification.create({
      data: { userId: req.requesterId, type: "BLOOD_REQUEST", title: "Status permintaan darah diperbarui", body: `Permintaanmu kini berstatus ${STATUS_LABEL[status]}.`, link: "/dashboard/permintaan" },
    }),
    prisma.auditLog.create({ data: { actorId: admin.id, action: "REQUEST_STATUS", entity: "blood_requests", entityId: id, metadata: { from: req.status, to: status } } }),
  ]);
  revalidatePath("/admin", "layout");
  revalidatePath("/permintaan-darah");
  go("/admin/permintaan", "ok", "Status permintaan diperbarui.");
}

const eventSchema = z.object({
  title: z.string().min(5, "Judul minimal 5 karakter").max(200),
  organizer: z.string().max(150).optional(),
  locationName: z.string().min(3, "Lokasi wajib diisi").max(200),
  address: z.string().max(255).optional(),
  startsAt: z.string().min(1, "Waktu mulai wajib diisi"),
  endsAt: z.string().min(1, "Waktu selesai wajib diisi"),
  quota: z.coerce.number().int().min(1).max(100000).optional(),
  description: z.string().max(2000).optional(),
});

export async function createEvent(fd: FormData) {
  const admin = await requireAdmin();
  const raw = Object.fromEntries(fd);
  if (!raw.quota) delete raw.quota;
  const parsed = eventSchema.safeParse(raw);
  if (!parsed.success) go("/admin/kegiatan", "error", parsed.error.issues[0]!.message);
  const d = parsed.data!;
  const startsAt = wib(d.startsAt), endsAt = wib(d.endsAt);
  if (!(endsAt > startsAt)) go("/admin/kegiatan", "error", "Waktu selesai harus setelah waktu mulai.");

  const slug = `${d.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 150)}-${randomBytes(2).toString("hex")}`;
  const ev = await prisma.donationEvent.create({
    data: {
      slug, title: d.title, organizer: d.organizer || null, locationName: d.locationName, address: d.address || null,
      city: "Bandar Lampung", startsAt, endsAt, quota: d.quota ?? null, description: d.description || null,
      status: "PUBLISHED", createdById: admin.id,
    },
  });
  await prisma.auditLog.create({ data: { actorId: admin.id, action: "EVENT_CREATE", entity: "donation_events", entityId: ev.id } });
  // Penugasan petugas langsung saat kegiatan dibuat: hanya akun Staff/Petugas Medis yang aktif.
  const wanted = fd.getAll("crew").map(String).filter((v) => z.string().uuid().safeParse(v).success);
  let assigned = 0;
  if (wanted.length) {
    const ok = await prisma.user.findMany({ where: { id: { in: wanted }, role: { in: ["STAFF", "MEDIC"] }, status: "ACTIVE" }, select: { id: true } });
    if (ok.length) {
      const r = await prisma.eventAssignment.createMany({ data: ok.map((u) => ({ eventId: ev.id, userId: u.id, createdById: admin.id })), skipDuplicates: true });
      assigned = r.count;
      await prisma.auditLog.create({ data: { actorId: admin.id, action: "EVENT_ASSIGN", entity: "event_assignments", entityId: null, metadata: { eventId: ev.id, count: assigned } } });
    }
  }
  revalidatePath("/kegiatan");
  revalidatePath("/");
  go("/admin/kegiatan", "ok", `Kegiatan dipublikasikan${assigned ? `, ${assigned} petugas ditugaskan` : ". Belum ada petugas yang ditugaskan: atur di menu Kelola Petugas agar tiketnya bisa dipindai"}. Gambar kegiatan bisa ditambahkan lewat tombol Upload Gambar pada kegiatan di daftar.`);
}

export async function setEventStatus(fd: FormData) {
  const admin = await requireAdmin();
  const idP = z.string().uuid().safeParse(str(fd, "id"));
  if (!idP.success) go("/admin/kegiatan", "error", "Data tidak valid.");
  const id = idP.data!;
  const statusP = z.enum(["PUBLISHED", "CANCELLED", "FINISHED"]).safeParse(str(fd, "status"));
  if (!statusP.success) go("/admin/kegiatan", "error", "Status tidak valid.");
  const status = statusP.data!;
  await prisma.donationEvent.update({ where: { id }, data: { status } });
  await prisma.auditLog.create({ data: { actorId: admin.id, action: "EVENT_STATUS", entity: "donation_events", entityId: id, metadata: { status } } });
  revalidatePath("/kegiatan");
  revalidatePath("/");
  go("/admin/kegiatan", "ok", "Status kegiatan diperbarui.");
}

export async function setUserStatus(fd: FormData) {
  const admin = await requireAdmin();
  const idP = z.string().uuid().safeParse(str(fd, "id"));
  if (!idP.success) go("/admin/pengguna", "error", "Data tidak valid.");
  const id = idP.data!;
  const statusP = z.enum(["ACTIVE", "SUSPENDED"]).safeParse(str(fd, "status"));
  if (!statusP.success) go("/admin/pengguna", "error", "Status tidak valid.");
  const status = statusP.data!;
  if (id === admin.id) go("/admin/pengguna", "error", "Kamu tidak bisa menonaktifkan akunmu sendiri.");
  const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  if (!target || !["USER", "STAFF", "MEDIC"].includes(target.role)) go("/admin/pengguna", "error", "Admin hanya dapat mengelola akun pengguna, staff, dan petugas medis.");
  await prisma.user.update({ where: { id }, data: { status } });
  if (status === "SUSPENDED") await prisma.session.deleteMany({ where: { userId: id } });
  await prisma.auditLog.create({ data: { actorId: admin.id, action: "USER_STATUS", entity: "users", entityId: id, metadata: { status } } });
  revalidatePath("/admin/pengguna");
  go("/admin/pengguna", "ok", "Status pengguna diperbarui.");
}

export async function verifyDonor(fd: FormData) {
  const admin = await requireAdmin();
  const idP = z.string().uuid().safeParse(str(fd, "id"));
  if (!idP.success) go("/admin/pengguna", "error", "Data tidak valid.");
  const id = idP.data!;
  const verified = str(fd, "verified") === "1";
  await prisma.donorProfile.update({ where: { id }, data: { isVerified: verified } });
  await prisma.auditLog.create({ data: { actorId: admin.id, action: "DONOR_VERIFY", entity: "donor_profiles", entityId: id, metadata: { verified } } });
  revalidatePath("/admin/pengguna");
  go("/admin/pengguna", "ok", verified ? "Pendonor terverifikasi." : "Verifikasi dicabut.");
}

export async function markNotificationsRead() {
  const user = await requireUser();
  await prisma.notification.updateMany({ where: { userId: user.id, isRead: false }, data: { isRead: true } });
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

// ───────────────────────── Tips kesehatan ─────────────────────────
const tipSchema = z.object({
  title: z.string().trim().min(5, "Judul minimal 5 karakter").max(200),
  body: z.string().trim().min(10, "Isi minimal 10 karakter").max(2000),
});

export async function createHealthTip(fd: FormData) {
  const admin = await requireAdmin();
  const parsed = tipSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) go("/admin/tips", "error", parsed.error.issues[0]!.message);
  const tip = await prisma.healthTip.create({ data: parsed.data! });
  await prisma.auditLog.create({ data: { actorId: admin.id, action: "TIP_CREATE", entity: "health_tips", entityId: tip.id } });
  revalidatePath("/dashboard");
  go("/admin/tips", "ok", "Tips ditambahkan.");
}

export async function setHealthTipActive(fd: FormData) {
  const admin = await requireAdmin();
  const idP = z.string().uuid().safeParse(str(fd, "id"));
  if (!idP.success) go("/admin/tips", "error", "Data tidak valid.");
  const id = idP.data!;
  const isActive = str(fd, "active") === "1";
  await prisma.healthTip.update({ where: { id }, data: { isActive } });
  await prisma.auditLog.create({ data: { actorId: admin.id, action: "TIP_STATUS", entity: "health_tips", entityId: id, metadata: { isActive } } });
  revalidatePath("/dashboard");
  go("/admin/tips", "ok", isActive ? "Tips diaktifkan." : "Tips dinonaktifkan.");
}
