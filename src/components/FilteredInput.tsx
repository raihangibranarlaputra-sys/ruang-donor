"use client";

import { useState, type InputHTMLAttributes } from "react";

// Karakter yang DIBUANG saat mengetik atau menempel. Target TS proyek ini ES2017, jadi tanpa \p{L}:
// huruf = A-Z, a-z, dan huruf beraksen Latin (U+00C0-U+024F); nama juga boleh memakai spasi, titik, apostrof, dan strip.
const BLOCKED = {
  letters: /[^A-Za-z\u00C0-\u024F .'-]/g,
  digits: /[^0-9]/g,
} as const;

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange"> & {
  /** letters = hanya huruf (plus spasi . ' -), digits = hanya angka. */
  allow: keyof typeof BLOCKED;
};

/** Input teks yang langsung membuang karakter terlarang. Server tetap memeriksa ulang (lihat src/app/actions.ts). */
export default function FilteredInput({ allow, ...props }: Props) {
  const [value, setValue] = useState("");
  return <input {...props} value={value} onChange={(e) => setValue(e.target.value.replace(BLOCKED[allow], ""))} />;
}
