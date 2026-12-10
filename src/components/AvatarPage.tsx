import ImageUploader from "@/components/ImageUploader";
import { fileUrl } from "@/lib/files";

/** Halaman "Foto Profil" untuk peran petugas (Admin, Staff, Petugas Medis). Unggah, ganti, atau hapus foto sendiri. */
export default function AvatarPage({ name, avatarUrl, roleLabel }: { name: string; avatarUrl: string | null; roleLabel: string }) {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-1 text-2xl font-extrabold">Foto Profil</h1>
      <p className="mb-4 text-sm text-muted">
        {name} • {roleLabel}. Foto tampil di menu samping akunmu. Format JPG, PNG, atau WebP.
      </p>
      <section className="card p-6" aria-labelledby="foto-profil">
        <h2 id="foto-profil" className="mb-3 text-lg font-extrabold">Ganti foto</h2>
        <ImageUploader kind="avatar" endpoint="/api/me/avatar" current={fileUrl(avatarUrl)} name={name} />
      </section>
    </div>
  );
}
