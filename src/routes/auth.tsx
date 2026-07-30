import * as React from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { EnergyLogo } from "@/components/energy-logo";
import { useAuth } from "@/hooks/use-auth";
import { normalizePhone, phoneToEmail } from "@/lib/brand";
import { toArabicError } from "@/lib/error-messages";

import { registerMember } from "@/lib/energy.functions";
import { getFirebaseAuth } from "@/lib/firebase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "دخول الأعضاء | إنرچي فيتنس سنتر" },
      {
        name: "description",
        content: "سجّل دخولك أو اعمل حساب جديد في إنرچي فيتنس سنتر عشان تحجز تمارينك وتتابع اشتراكك.",
      },
      { property: "og:title", content: "دخول الأعضاء | إنرچي فيتنس سنتر" },
      { property: "og:description", content: "حسابك في إنرچي فيتنس سنتر — احجز وتابع اشتراكك." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { user, configured } = useAuth();
  const [mode, setMode] = React.useState<"login" | "signup">("login");
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (user) navigate({ to: "/dashboard" });
  }, [user, navigate]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const cleanPhone = normalizePhone(phone);
    if (!/^01\d{9}$/.test(cleanPhone)) {
      toast.error("اكتب رقم موبايل مصري صحيح");
      return;
    }
    if (password.length < 6) {
      toast.error("الباسورد لازم ٦ حروف على الأقل");
      return;
    }
    if (mode === "signup" && name.trim().length < 2) {
      toast.error("اكتب اسمك");
      return;
    }

    setBusy(true);
    try {
      const auth = getFirebaseAuth();
      const email = phoneToEmail(cleanPhone);

      if (mode === "signup") {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: name.trim() });
        const idToken = await cred.user.getIdToken(true);
        await registerMember({ data: { idToken, name: name.trim(), phone: cleanPhone } });
        toast.success("أهلاً بيك في إنرچي 💪");
      } else {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const idToken = await cred.user.getIdToken(true);
        await registerMember({
          data: { idToken, name: cred.user.displayName || cleanPhone, phone: cleanPhone },
        });
        toast.success("نوّرت تاني");
      }
      navigate({ to: "/dashboard" });
    } catch (error) {
      toast.error(toArabicError(error));

    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16 md:py-24">
      <div className="self-center">
        <EnergyLogo size={56} />
      </div>

      <div className="mt-10 border border-border bg-card p-7">
        <div className="grid grid-cols-2 gap-px bg-border">
          {(["login", "signup"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`py-3 text-sm font-black transition-colors ${
                mode === m
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {m === "login" ? "تسجيل دخول" : "حساب جديد"}
            </button>
          ))}
        </div>

        {!configured ? (
          <p className="mt-6 border border-destructive/40 bg-destructive/10 p-4 text-xs leading-relaxed text-foreground">
            الاتصال بالسيرفر مش مفعّل لسه. لازم تتضاف مفاتيح Firebase عشان الدخول والحجز يشتغلوا.
          </p>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          {mode === "signup" ? (
            <div>
              <label htmlFor="name" className="text-xs font-black text-muted-foreground">
                الاسم
              </label>
              <input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="اسمك بالكامل"
                className="mt-2 w-full border border-input bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
              />
            </div>
          ) : null}

          <div>
            <label htmlFor="phone" className="text-xs font-black text-muted-foreground">
              رقم الموبايل
            </label>
            <input
              id="phone"
              dir="ltr"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01xxxxxxxxx"
              className="mt-2 w-full border border-input bg-background px-4 py-3 text-start text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label htmlFor="password" className="text-xs font-black text-muted-foreground">
              الباسورد
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="٦ حروف على الأقل"
              className="mt-2 w-full border border-input bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <button
            type="submit"
            disabled={busy || !configured}
            className="inline-flex w-full items-center justify-center gap-2 bg-primary px-5 py-3.5 text-sm font-black text-primary-foreground disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : null}
            {mode === "login" ? "دخول" : "إنشاء الحساب"}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
        الحجز بيتخصم من رصيد تمارين اشتراكك. لو محتاج تجدّد كلّم الاستقبال.
      </p>
    </div>
  );
}
