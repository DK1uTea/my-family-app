const API_BASE_URL =
  process.env.API_BASE_URL?.trim() ||
  process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ||
  "http://localhost:3001";
const API_VERSION = process.env.NEXT_PUBLIC_API_VERSION?.trim() || "v1";

export const API_URL = `${API_BASE_URL.replace(/\/+$/, "")}/api/${API_VERSION}`;
