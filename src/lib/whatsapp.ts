// Tautan WhatsApp (wa.me) dengan teks yang sudah terisi.
// Hanya membuat tautan: tidak ada pesan yang terkirim otomatis, Admin yang menekan "kirim" sendiri.
// Dipakai Admin untuk menghubungi pemohon bila suratnya perlu ditanyakan. Nomor pendonor tidak pernah ditampilkan.
import type { BloodType, UrgencyLevel } from "@prisma/client";
import { BLOOD_LABEL } from "@/lib/blood";
import { isValidPhone, normalizePhone, toWaNumber } from "@/lib/phone";

export type RequestInfo = { bloodType: BloodType; unitsNeeded: number; urgency: UrgencyLevel; hospitalName: string };

/** Tautan WhatsApp ke nomor itu, atau null kalau nomornya kosong / bentuknya salah. */
export function waLink(phone: string | null | undefined, text: string): string | null {
  if (!phone) return null;
  const n = normalizePhone(phone);
  if (!isValidPhone(n)) return null;
  return `https://wa.me/${toWaNumber(n)}?text=${encodeURIComponent(text)}`;
}

/** Pesan ke pemohon yang membuat permintaan darah. */
export function requesterMessage(requesterName: string, r: RequestInfo): string {
  return (
    `Halo ${requesterName}, kami dari Ruang Donor terkait permintaan darah golongan ${BLOOD_LABEL[r.bloodType]} ` +
    `sebanyak ${r.unitsNeeded} kantong di ${r.hospitalName}. ` +
    `Kami ingin mengonfirmasi data permintaanmu sebelum diumumkan ke pendonor.`
  );
}
