
import api from "./api";

export type UserProfile = {
  diet: "veg" | "nonveg" | "jain" | "eggetarian";
  allergens: string[];
  city: string;
  budget: number;
  address: string;
  latitude?: number;
  longitude?: number;
};

type SessionResponse = {
  token: string;
  [key: string]: unknown;
};

export async function createUserSession(profile: UserProfile) {
  const response = await api.post<SessionResponse>(
    "/eval/token",
    profile
  );

  const token = response.data?.token;

  if (typeof token !== "string" || !token.trim()) {
    throw new Error(
      "Backend did not return a valid authentication token."
    );
  }

  localStorage.setItem("twiggy_token", token);
  localStorage.setItem("twiggy_profile", JSON.stringify(profile));

  return response.data;
}

export function logoutUser(): void {
  localStorage.removeItem("twiggy_token");
  localStorage.removeItem("twiggy_profile");
  localStorage.removeItem("twiggy_chat_history");
}

export function isAuthenticated(): boolean {
  return Boolean(localStorage.getItem("twiggy_token"));
}


export function getStoredUserProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem("twiggy_profile");
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<UserProfile>;
    if (
      typeof value.city !== "string" ||
      typeof value.address !== "string" ||
      typeof value.budget !== "number" ||
      !["veg", "nonveg", "jain", "eggetarian"].includes(String(value.diet))
    ) return null;
    return {
      diet: value.diet as UserProfile["diet"],
      allergens: Array.isArray(value.allergens) ? value.allergens.filter((x): x is string => typeof x === "string") : [],
      city: value.city,
      address: value.address,
      budget: value.budget,
      latitude: typeof value.latitude === "number" ? value.latitude : undefined,
      longitude: typeof value.longitude === "number" ? value.longitude : undefined,
    };
  } catch {
    return null;
  }
}
