// Global API Base URL for ALL frontend requests
// Works in localhost & production builds

export const API_BASE =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1"
    ? "http://localhost:10000"
    : "https://your-production-domain.com"; // change when needed
