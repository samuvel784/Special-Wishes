const API_BASE = import.meta.env.VITE_API_BASE; // must point to deployed backend

// Create a greeting
export async function createGreeting(payload) {
  const res = await fetch(`${API_BASE}/greeting/create`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// Create payment
export async function createPayment(payload) {
  const res = await fetch(`${API_BASE}/api/payment/create-order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}