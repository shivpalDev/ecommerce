const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('auth_token');
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const payload = await res.json().catch(() => ({
    success: false,
    message: 'Invalid server response',
    errors: [],
  }));

  if (!res.ok) {
    const firstError = payload.errors?.[0]?.message;
    const message = firstError || payload.message || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.errors = payload.errors || [];
    throw err;
  }

  return payload;
}
