import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { ArrowRight, Lock, User2, ShieldCheck, GraduationCap, BookOpen } from "lucide-react";
import { OfpptLogo } from "@/components/OfpptLogo";
import { login, getCurrentUser } from "@/lib/auth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Connexion — OFPPT Espace Pédagogique IA" },
      { name: "description", content: "Accédez à votre espace pédagogique OFPPT assisté par IA." },
    ],
  }),
  component: LoginPage,
});

const schema = z.object({
  identifiant: z.string().trim().min(3, "Identifiant requis (min. 3 caractères)").max(64),
  password: z.string().min(4, "Mot de passe requis (min. 4 caractères)").max(128),
});

function LoginPage() {
  const navigate = useNavigate();
  const [identifiant, setIdentifiant] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ identifiant?: string; password?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  // Already logged in -> dashboard
  if (typeof window !== "undefined" && getCurrentUser()) {
    navigate({ to: "/dashboard" });
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ identifiant, password });
    if (!parsed.success) {
      const f = parsed.error.flatten().fieldErrors;
      setErrors({ identifiant: f.identifiant?.[0], password: f.password?.[0] });
      return;
    }
    setErrors({});
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 450));
    login(parsed.data.identifiant);
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* Left — Brand panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-surface px-12 py-10 lg:flex">
        <div className="absolute inset-0 -z-10 opacity-[0.35]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(10,25,47,0.08) 1px, transparent 0)",
            backgroundSize: "22px 22px",
          }}
        />
        <OfpptLogo />

        <div className="max-w-md">
          <h1 className="text-[34px] font-semibold leading-[1.15] tracking-tight text-foreground">
            L'excellence pédagogique,
            <br />
            <span className="text-primary">augmentée par l'IA.</span>
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
            Une plateforme institutionnelle dédiée aux stagiaires et formateurs OFPPT pour
            approfondir le développement logiciel, l'algorithmique et les fondamentaux du numérique.
          </p>

          <div className="mt-10 grid gap-3">
            {[
              { icon: GraduationCap, label: "Aligné sur le curriculum officiel OFPPT" },
              { icon: BookOpen, label: "Expertise C#, C++, Python & Algorithmique" },
              { icon: ShieldCheck, label: "Environnement sécurisé et conforme" },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 shadow-[var(--shadow-card)]">
                <div className="grid h-8 w-8 place-items-center rounded-md bg-accent text-primary">
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-sm font-medium text-foreground">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} Office de la Formation Professionnelle et de la Promotion du Travail
        </p>
      </aside>

      {/* Right — Form panel */}
      <main className="flex items-center justify-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 lg:hidden">
            <OfpptLogo />
          </div>

          <div className="mb-8">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Espace sécurisé
            </span>
            <h2 className="mt-4 text-[26px] font-semibold tracking-tight text-foreground">
              Accéder à votre Espace Pédagogique IA
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Identifiez-vous pour reprendre votre parcours d'apprentissage.
            </p>
          </div>

          <form onSubmit={onSubmit} noValidate className="space-y-5">
            <Field
              label="Identifiant (N° d'inscription)"
              icon={<User2 className="h-4 w-4" />}
              error={errors.identifiant}
            >
              <input
                type="text"
                autoComplete="username"
                value={identifiant}
                onChange={(e) => setIdentifiant(e.target.value)}
                placeholder="ex. 2024-DEV-04127"
                className="w-full bg-transparent text-[14px] text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
              />
            </Field>

            <Field
              label="Mot de passe"
              icon={<Lock className="h-4 w-4" />}
              error={errors.password}
              trailing={
                <a href="#" className="text-xs font-medium text-primary hover:underline">
                  Mot de passe oublié ?
                </a>
              }
            >
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••"
                className="w-full bg-transparent text-[14px] text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
              />
            </Field>

            <label className="flex items-center gap-2.5 text-sm text-foreground">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-[color:var(--primary)]"
              />
              <span className="text-muted-foreground">Se souvenir de moi sur cet appareil</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-[14px] font-semibold text-primary-foreground shadow-sm transition hover:bg-[color:var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-70"
            >
              {submitting ? "Connexion en cours…" : "Se connecter"}
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </button>

            <p className="text-center text-xs text-muted-foreground">
              En vous connectant, vous acceptez la charte d'usage de la plateforme OFPPT.
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}

function Field({
  label,
  icon,
  trailing,
  error,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  trailing?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label className="text-[12.5px] font-medium text-foreground">{label}</label>
        {trailing}
      </div>
      <div
        className={`flex items-center gap-2.5 rounded-md border bg-card px-3.5 py-2.5 shadow-[var(--shadow-card)] transition focus-within:border-primary focus-within:ring-2 focus-within:ring-[color:var(--primary)]/15 ${
          error ? "border-destructive" : "border-border"
        }`}
      >
        <span className="text-muted-foreground">{icon}</span>
        {children}
      </div>
      {error && <p className="mt-1.5 text-xs text-destructive">{error}</p>}
    </div>
  );
}
