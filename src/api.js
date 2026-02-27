// src/lib/api.js (or wherever you keep api.js)

// Get the backend URL from .env
const API_BASE = import.meta.env.VITE_API_BASE;

if (!API_BASE) {
  throw new Error(
    "VITE_API_BASE is not defined. Make sure your frontend .env has VITE_API_BASE set to your backend URL."
  );
}

// ─── Create a Greeting ─────────────────────────────
export async function createGreeting(payload) {
  const res = await fetch(`${API_BASE}/api/greeting/create`, { // <-- note /api/
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`createGreeting failed: ${errorText}`);
  }

  return res.json();
}

// ─── Get a Greeting by ID ──────────────────────────
export async function getGreeting(id) {
  const res = await fetch(`${API_BASE}/api/greeting/${id}`); // <-- note /api/

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`getGreeting failed: ${errorText}`);
  }

  return res.json();
}

// ─── Create a Payment ──────────────────────────────
export async function createPayment(payload) {
  const res = await fetch(`${API_BASE}/api/payment/create-order`, { // <-- note /api/
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload ? JSON.stringify(payload) : undefined,
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`createPayment failed: ${errorText}`);
  }

  return res.json();
}

// ─── Verify a Payment ──────────────────────────────
export async function verifyPayment(payload) {
  const res = await fetch(`${API_BASE}/api/payment/verify`, { // <-- note /api/
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`verifyPayment failed: ${errorText}`);
  }

  return res.json();
}