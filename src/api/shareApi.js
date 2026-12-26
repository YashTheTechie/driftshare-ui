import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:9050';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Text or Code share (JSON)
export async function createTextShare({
  contentType,
  textContent,
  codeLanguage,
  password,
  oneTimeView,
  expiryMinutes,
  customCode,
}) {
  const { data } = await api.post('/api/share', {
    contentType,
    textContent,
    codeLanguage: codeLanguage || null,
    password: password || null,
    oneTimeView: Boolean(oneTimeView),
    expiryMinutes: expiryMinutes || null,
    customCode: customCode?.trim() || null,
  });
  return data;
}

// File / Image / Mixed share (multipart/form-data)
export async function createFileShare({
  contentType,
  textContent,
  codeLanguage,
  password,
  oneTimeView,
  expiryMinutes,
  customCode,
  files,
}) {
  const formData = new FormData();
  formData.append('contentType', contentType);
  if (textContent) formData.append('textContent', textContent);
  if (codeLanguage) formData.append('codeLanguage', codeLanguage);
  if (password) formData.append('password', password);
  formData.append('oneTimeView', String(Boolean(oneTimeView)));
  if (expiryMinutes) formData.append('expiryMinutes', String(expiryMinutes));
  if (customCode?.trim()) formData.append('customCode', customCode.trim().toUpperCase());
  if (files?.length) {
    files.forEach((file) => formData.append('files', file));
  }

  const { data } = await api.post('/api/share/upload', formData);
  return data;
}

// Retrieve share by 4-digit code or custom alias (with optional password header)
export async function getShare(code, password) {
  const normalized = encodeURIComponent(code.trim().toUpperCase());
  const headers = password ? { 'X-Share-Password': password } : {};
  const { data } = await api.get(`/api/share/${normalized}`, { headers });
  return data;
}

// Delete share manually
export async function deleteShare(code) {
  const normalized = encodeURIComponent(code.trim().toUpperCase());
  await api.delete(`/api/share/${normalized}`);
}

// Fetch latest clipboard content when joining a live room
export async function getClipboardState(roomCode) {
  const { data } = await api.get(`/api/clipboard/${roomCode}`);
  return data;
}