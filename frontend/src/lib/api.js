import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API });

export const getAdminPassword = () => localStorage.getItem("fm_admin_pwd") || "";

export const adminHeaders = () => ({ "X-Admin-Password": getAdminPassword() });

export const getCurrentUser = () => {
  try {
    const raw = localStorage.getItem("fm_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setCurrentUser = (user) => {
  if (user) localStorage.setItem("fm_user", JSON.stringify(user));
  else localStorage.removeItem("fm_user");
};

export const photoUrl = (photoId) => `${API}/photos/file/${photoId}`;
