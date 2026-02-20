
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000/api";

export async function createGreeting(payload) {
  const res = await fetch(`${API_BASE}/greeting/create`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function getGreeting(id) {
  const res = await fetch(`${API_BASE}/greeting/${id}`);
  return res.json();
}

export async function createPayment() {
  const res = await fetch(`${API_BASE}/payment/create`, { method: "POST" });
  return res.json();
}
