import axios from "axios";

const API_BASE = import.meta.env.VITE_API_BASE || "https://relay-wms-backend-fixed-final.onrender.com/api";

const axiosInstance = axios.create({
  baseURL: API_BASE,
});

axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default axiosInstance;
