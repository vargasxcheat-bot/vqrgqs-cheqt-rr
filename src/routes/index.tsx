import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { getCurrentUser } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "OFPPT — Espace Pédagogique IA" },
      { name: "description", content: "Plateforme d'apprentissage assistée par IA pour stagiaires et formateurs OFPPT." },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  useEffect(() => {
    const user = getCurrentUser();
    navigate({ to: user ? "/dashboard" : "/login", replace: true });
  }, [navigate]);

  return (
    <div className="grid min-h-screen place-items-center bg-surface">
      <div className="text-sm text-muted-foreground">Chargement…</div>
    </div>
  );
}
