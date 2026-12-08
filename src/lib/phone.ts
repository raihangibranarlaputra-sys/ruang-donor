// Nomor HP Indonesia. Disimpan dalam bentuk ternormalisasi: 08xxxxxxxxxx (tanpa spasi/tanda, tanpa +62).
// Aman dipakai di server maupun client.
const HP = /^08[0-9]{8,12}$/;

export function normalizePhone(input: string): string {
  let v = input.replace(/[^0-9+]/g, "");
  if (/^\+?62/.test(v)) v = "0" + v.replace(/^\+?62/, "");
  return v;
}

export const isValidPhone = (normalized: string) => HP.test(normalized);

/** Untuk wa.me: 08xx -> 628xx */
export const toWaNumber = (normalized: string) => "62" + normalized.replace(/^0/, "");
