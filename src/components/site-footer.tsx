import { Instagram, Facebook, MapPin, Phone } from "lucide-react";

import { EnergyLogo } from "@/components/energy-logo";
import { BRAND } from "@/lib/brand";

export function SiteFooter({
  phones = BRAND.phones as unknown as string[],
  branches = BRAND.branches as unknown as string[],
}: {
  phones?: string[];
  branches?: string[];
}) {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-3 md:px-6">
        <div>
          <EnergyLogo size={52} />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {BRAND.nameAr} — قوّتك بتتبني بالعِلم. مفتوح ٢٤ ساعة في كفر الشيخ.
          </p>
          <p dir="ltr" className="mt-5 text-end font-display text-sm font-black tracking-widest text-primary italic">
            {BRAND.tagline}
          </p>
        </div>

        <div>
          <h3 className="slash-accent ps-4 text-base font-black">الفروع</h3>
          <ul className="mt-5 space-y-3">
            {branches.map((b) => (
              <li key={b} className="flex gap-2 text-sm text-muted-foreground">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="slash-accent ps-4 text-base font-black">اتصل بينا</h3>
          <ul className="mt-5 space-y-3">
            {phones.map((p) => (
              <li key={p}>
                <a
                  href={`tel:${p}`}
                  dir="ltr"
                  className="flex items-center justify-end gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
                >
                  <span>{p}</span>
                  <Phone className="size-4 shrink-0 text-primary" />
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex gap-3">
            <a
              href={BRAND.instagram}
              target="_blank"
              rel="noreferrer"
              aria-label="إنستجرام"
              className="inline-flex size-10 items-center justify-center rounded-sm border border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <Instagram className="size-4" />
            </a>
            <a
              href={BRAND.facebook}
              target="_blank"
              rel="noreferrer"
              aria-label="فيسبوك"
              className="inline-flex size-10 items-center justify-center rounded-sm border border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <Facebook className="size-4" />
            </a>
            <span className="inline-flex items-center px-2 text-sm font-bold text-muted-foreground">
              {BRAND.social}
            </span>
          </div>
        </div>
      </div>

      <div className="border-t border-border/70 py-5 text-center text-xs text-muted-foreground">
        <p>© {new Date().getFullYear()} {BRAND.name} — كل الحقوق محفوظة</p>
        <p className="mt-1.5">
          تصميم وتطوير{" "}
          <a
            href="https://omarelhaq.site"
            target="_blank"
            rel="noreferrer"
            className="font-black text-primary underline-offset-4 transition-colors hover:underline"
          >
            Omar Elhaq
          </a>
        </p>
      </div>

    </footer>
  );
}
