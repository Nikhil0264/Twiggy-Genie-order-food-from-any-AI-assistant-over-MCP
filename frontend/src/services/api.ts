
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

if (!API_URL) {
  console.warn(
    "VITE_API_URL is not configured. Using http://localhost:5000/api"
  );
}

const api = axios.create({
  baseURL: API_URL || "http://localhost:5000/api",
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach the current user's authentication token.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("twiggy_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
  }

  return config;
});

export default api;

