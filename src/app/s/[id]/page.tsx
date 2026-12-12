import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";

import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CANVAS } from "@/config/frame";
import { EVENT } from "@/config/event";
import { getStripMeta } from "@/lib/server/strip-store";

export const metadata: Metadata = {
  title: `Strip kamu · ${EVENT.short} Photobooth`,
  description: `Foto hasil photobooth ${EVENT.group} di ${EVENT.school}.`,
  robots: { index: false, follow: false },
};

const EXPIRY = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

export default function SharePage({ params }: PageProps<"/s/[id]">) {
  return (
    <main className="flex flex-1 flex-col items-center gap-4 px-4 py-6">
      <header className="w-full max-w-md">
        <p className="text-sm font-bold">
          {EVENT.group} · {EVENT.village}
        </p>
        <h1 className="font-display text-2xl font-extrabold leading-tight">
          Strip kamu sudah jadi
        </h1>
      </header>

      <Suspense
        fallback={
          <Card className="w-full max-w-md p-5">
            <p className="font-display text-lg font-extrabold">
              Menyiapkan foto…
            </p>
            <p className="text-sm">Sebentar, foto lagi dimuat.</p>
          </Card>
        }
      >
        {params.then(({ id }) => (
          <StripView id={id} />
        ))}
      </Suspense>

      <p className="w-full max-w-md text-center text-xs">
        {EVENT.tagline}
      </p>
    </main>
  );
}

async function StripView({ id }: { id: string }) {
  // Tunggu request masuk dulu: SQLite sinkron + Date.now() tidak boleh ikut
  // terprerender ke dalam shell statis.
  await connection();

  const meta = await getStripMeta(id);

  if (!meta) {
    return (
      <Card tone="pink" className="flex w-full max-w-md flex-col gap-2 p-5">
        <p className="font-display text-xl font-extrabold">
          Link-nya sudah habis
        </p>
        <p className="text-sm">
          Foto cuma disimpan 24 jam, lalu dihapus otomatis. Minta lagi ke panitia
          ya.
        </p>
      </Card>
    );
  }

  return (
    <>
      <Card className="w-full max-w-md overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/share/${id}`}
          alt={`Strip photobooth ${EVENT.short}`}
          width={CANVAS.width}
          height={CANVAS.height}
          decoding="async"
          className="block h-auto w-full"
        />
      </Card>

      <div className="flex w-full max-w-md flex-col gap-3">
        <a
          href={`/api/share/${id}?download=1`}
          download={meta.filename}
          className={buttonClass({ size: "lg", block: true })}
        >
          Unduh foto
        </a>
        <p className="text-center text-sm">
          Link ini aktif sampai{" "}
          <strong>{EXPIRY.format(meta.expiresAt)} WIB</strong>. Setelah itu foto
          otomatis dihapus.
        </p>
      </div>
    </>
  );
}
