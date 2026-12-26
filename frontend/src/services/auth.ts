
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

  return response.data;
}

export function logoutUser(): void {
  localStorage.removeItem("twiggy_token");
}

export function isAuthenticated(): boolean {
  return Boolean(localStorage.getItem("twiggy_token"));
}
