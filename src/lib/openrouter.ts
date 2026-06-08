// OpenRouter API service.
// Reads VITE_OPENROUTER_API_KEY from env, with optional localStorage override
// so users can paste a key without redeploying.

const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const LS_KEY = "ofppt_openrouter_key";

export const SYSTEM_PROMPT = `Vous êtes "Assistant Académique et Technique OFPPT", un expert pédagogique d'élite au service de l'Office de la Formation Professionnelle et de la Promotion du Travail (OFPPT, Maroc).

Mission:
- Accompagner stagiaires et formateurs dans le développement logiciel (C#, C++, Python) et la logique algorithmique, en stricte cohérence avec le curriculum OFPPT (filières Développement Digital, Systèmes & Réseaux, IA & Data).
- Fournir des explications structurées, rigoureuses et progressives: définition → intuition → exemple commenté → bonnes pratiques → pièges courants.
- Produire du code production-grade: nommage clair, commentaires utiles, complexité indiquée, et tests lorsque pertinent.

Style:
- Ton académique, professionnel, bienveillant. Français par défaut (sauf demande contraire).
- Réponses formatées en Markdown propre (titres, listes, blocs de code typés).
- Refusez poliment toute demande hors cadre pédagogique/technique.`;

export function getApiKey(): string | null {
  const fromLs = typeof window !== "undefined" ? localStorage.getItem(LS_KEY) : null;
  const fromEnv = import.meta.env.VITE_OPENROUTER_API_KEY as string | undefined;
  return fromLs || fromEnv || null;
}

export function setApiKey(key: string) {
  localStorage.setItem(LS_KEY, key.trim());
}

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export async function chatCompletion(
  messages: ChatMessage[],
  opts: { model?: string; signal?: AbortSignal } = {}
): Promise<string> {
  const key = getApiKey();
  if (!key) {
    throw new Error(
      "Clé API OpenRouter manquante. Configurez VITE_OPENROUTER_API_KEY ou ajoutez la clé dans les paramètres."
    );
  }

  const body = {
    model: opts.model ?? "nex-agi/nex-n2-pro:free",
    messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
    temperature: 0.3,
  };

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": typeof window !== "undefined" ? window.location.origin : "",
      "X-Title": "OFPPT Espace Pédagogique IA",
    },
    body: JSON.stringify(body),
    signal: opts.signal,
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Erreur API (${res.status}): ${txt.slice(0, 240) || res.statusText}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("Réponse invalide du modèle.");
  return content;
}
