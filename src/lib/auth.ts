const KEY = "ofppt_auth_user";

export type AuthUser = {
  identifiant: string;
  name: string;
  role: "Stagiaire" | "Formateur";
};

export function getCurrentUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function login(identifiant: string): AuthUser {
  const user: AuthUser = {
    identifiant,
    name: identifiant,
    role: "Stagiaire",
  };
  localStorage.setItem(KEY, JSON.stringify(user));
  window.dispatchEvent(new Event("ofppt-auth-change"));
  return user;
}

export function logout() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("ofppt-auth-change"));
}
