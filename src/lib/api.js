const API_BASE = import.meta.env.VITE_API_BASE; 
// Must be: https://your-backend.vercel.app

if (!API_BASE) {
  throw new Error("VITE_API_BASE is not defined");
}

// Create a greeting
export async function createGreeting(payload) {
  const res = await fetch(`${API_BASE}/api/greeting/create`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error("Invalid JSON response from greeting API");
  }

  if (!res.ok || !data.success) {
    throw new Error(data?.message || "Failed to create greeting");
  }

  return data;
}

// Create payment
export async function createPayment(payload) {
  const res = await fetch(`${API_BASE}/api/payment/create-order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error("Invalid JSON response from payment API");
  }

  if (!res.ok || !data.success) {
    throw new Error(data?.message || "Failed to create payment order");
  }

  return data;
}