// Peran & halaman beranda tiap peran. Aman dipakai di server maupun client (tanpa import server-only).
export type RoleName = "USER" | "ADMIN" | "STAFF" | "MEDIC" | "DEVELOPER";

export const ROLE_LABEL: Record<RoleName, string> = {
  USER: "Pengguna",
  ADMIN: "Administrator",
  STAFF: "Staff Lapangan",
  MEDIC: "Petugas Medis",
  DEVELOPER: "Developer",
};

export const ROLE_HOME: Record<RoleName, string> = {
  USER: "/dashboard",
  ADMIN: "/admin",
  STAFF: "/staff",
  MEDIC: "/medis",
  DEVELOPER: "/developer",
};

export const homeFor = (role: RoleName) => ROLE_HOME[role] ?? "/dashboard";
