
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

export async function createUserSession(profile: UserProfile) {
  const response = await api.post("/eval/token", profile);

  const token = response.data.token;

  if (!token) {
    throw new Error("Backend did not return an authentication token.");
  }

  localStorage.setItem("twiggy_token", token);

  return response.data;
}

export function logoutUser() {
  localStorage.removeItem("twiggy_token");
}

export function isAuthenticated() {
  return Boolean(localStorage.getItem("twiggy_token"));
}
