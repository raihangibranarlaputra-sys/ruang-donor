// Kuesioner screening (ringkas, bahasa sederhana). Keputusan akhir TETAP di tangan petugas medis.
export type Q = { id: string; text: string; riskWhen: "yes" | "no"; femaleOnly?: boolean };

export const QUESTIONS: Q[] = [
  { id: "sehat", text: "Apakah kamu merasa sehat hari ini?", riskWhen: "no" },
  { id: "tidur", text: "Apakah tidurmu semalam cukup (minimal 5 jam)?", riskWhen: "no" },
  { id: "makan", text: "Apakah kamu sudah makan dalam 4 jam terakhir?", riskWhen: "no" },
  { id: "demam", text: "Apakah kamu demam, batuk, atau pilek dalam 7 hari terakhir?", riskWhen: "yes" },
  { id: "obat", text: "Apakah kamu sedang minum obat (misalnya antibiotik) atau baru selesai dalam 7 hari terakhir?", riskWhen: "yes" },
  { id: "gigi", text: "Apakah kamu mencabut gigi atau menjalani operasi dalam 6 bulan terakhir?", riskWhen: "yes" },
  { id: "tato", text: "Apakah kamu membuat tato, tindik, atau akupunktur dalam 6 bulan terakhir?", riskWhen: "yes" },
  { id: "vaksin", text: "Apakah kamu divaksin dalam 4 minggu terakhir?", riskWhen: "yes" },
  { id: "alkohol", text: "Apakah kamu minum alkohol dalam 24 jam terakhir?", riskWhen: "yes" },
  { id: "penyakit", text: "Apakah kamu pernah atau sedang punya kondisi seperti penyakit jantung, tekanan darah tidak normal, diabetes, epilepsi, kanker, hepatitis, HIV, atau malaria?", riskWhen: "yes" },
  { id: "hamil", text: "Apakah kamu sedang hamil, menyusui, atau sedang haid?", riskWhen: "yes", femaleOnly: true },
];

export type ScreeningPayload = { v: 1; answers: Record<string, "yes" | "no">; complaint: string };

export const questionsFor = (gender: "MALE" | "FEMALE" | null | undefined) =>
  QUESTIONS.filter((q) => !q.femaleOnly || gender === "FEMALE");

export function parseScreeningForm(
  fd: FormData,
  gender: "MALE" | "FEMALE" | null | undefined,
): { ok: true; data: ScreeningPayload; needsMedical: boolean } | { ok: false; error: string } {
  const answers: Record<string, "yes" | "no"> = {};
  let needsMedical = false;
  for (const q of questionsFor(gender)) {
    const v = fd.get(`q_${q.id}`);
    if (v !== "yes" && v !== "no") return { ok: false, error: "Semua pertanyaan wajib dijawab." };
    answers[q.id] = v;
    if (v === q.riskWhen) needsMedical = true;
  }
  const complaint = (fd.get("complaint") ?? "").toString().trim().slice(0, 500);
  if (complaint) needsMedical = true;
  return { ok: true, data: { v: 1, answers, complaint }, needsMedical };
}
