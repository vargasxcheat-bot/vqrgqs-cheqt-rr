import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  Sparkles,
  LayoutGrid,
  BookOpen,
  Code2,
  GraduationCap,
  History,
  Settings,
  LogOut,
} from "lucide-react";
import { OfpptLogo } from "./OfpptLogo";
import { logout, type AuthUser } from "@/lib/auth";

const items = [
  { to: "/dashboard", label: "Assistant IA", icon: Sparkles },
  { to: "/dashboard", label: "Mes cours", icon: BookOpen, disabled: true },
  { to: "/dashboard", label: "Ateliers code", icon: Code2, disabled: true },
  { to: "/dashboard", label: "Évaluations", icon: GraduationCap, disabled: true },
  { to: "/dashboard", label: "Historique", icon: History, disabled: true },
  { to: "/dashboard", label: "Tableau de bord", icon: LayoutGrid, disabled: true },
];

export function Sidebar({ user }: { user: AuthUser }) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const onLogout = () => {
    logout();
    navigate({ to: "/login" });
  };

  return (
    <aside className="flex h-screen w-[256px] flex-col border-r border-border bg-surface">
      <div className="px-5 pb-5 pt-6">
        <OfpptLogo />
      </div>

      <div className="px-3">
        <div className="px-2 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Espace de travail
        </div>
        <nav className="flex flex-col gap-0.5">
          {items.map((it, i) => {
            const active = i === 0 && pathname === "/dashboard";
            const Icon = it.icon;
            return (
              <Link
                key={it.label}
                to={it.to}
                className={`group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13.5px] font-medium transition ${
                  active
                    ? "bg-card text-foreground shadow-[var(--shadow-card)] border border-border"
                    : "text-muted-foreground hover:bg-card hover:text-foreground"
                } ${it.disabled ? "cursor-not-allowed opacity-60" : ""}`}
                onClick={(e) => it.disabled && e.preventDefault()}
              >
                <Icon
                  className={`h-4 w-4 ${active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"}`}
                  strokeWidth={1.75}
                />
                <span>{it.label}</span>
                {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto p-3">
        <button
          className="mb-2 flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium text-muted-foreground transition hover:bg-card hover:text-foreground"
        >
          <Settings className="h-4 w-4" strokeWidth={1.75} />
          Paramètres
        </button>

        <div className="rounded-lg border border-border bg-card p-3 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-accent text-[12px] font-semibold text-primary">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-semibold text-foreground">{user.name}</div>
              <div className="truncate text-[11px] text-muted-foreground">
                {user.role} · OFPPT
              </div>
            </div>
            <button
              onClick={onLogout}
              title="Se déconnecter"
              className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground transition hover:bg-surface hover:text-foreground"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
