import Image from "next/image";
import Link from "next/link";
import { LOGO_SRC } from "@/lib/config";

/** The logo file has white corners, so it is zoomed slightly inside a rounded crop. */
export function Logo() {
  return (
    <Link href="/" className="flex min-h-11 items-center gap-2 text-lg font-semibold text-white">
      <span className="size-9 overflow-hidden rounded-lg">
        <Image src={LOGO_SRC} alt="" width={72} height={72} className="size-full scale-125" />
      </span>
      SyncUp
    </Link>
  );
}

export function Section({ id, title, intro, children }: {
  id: string; title: string; intro?: string; children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={id + "-title"} className="scroll-mt-6">
      <h2 id={id + "-title"} className="text-2xl font-bold sm:text-3xl">{title}</h2>
      {intro && <p className="mt-2 max-w-2xl text-muted">{intro}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function ErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="card flex flex-col items-start gap-4 p-6">
      <p>{message}</p>
      <button type="button" className="btn" onClick={onRetry}>Try again</button>
    </div>
  );
}

/** A number that moves slightly when it changes. */
export function LiveNumber({ value }: { value: number | string }) {
  return <span key={value} className="bump tabular-nums">{value}</span>;
}
