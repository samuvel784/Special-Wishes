const API_BASE = import.meta.env.VITE_API_BASE; // use the deployed backend URL

if (!API_BASE) {
  throw new Error(
    "VITE_API_BASE is not defined. Make sure your frontend .env has VITE_API_BASE set to your backend URL."
  );
}

// Create a greeting
export async function createGreeting(payload) {
  const res = await fetch(`${API_BASE}/greeting/create`, {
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

// Get a greeting by ID
export async function getGreeting(id) {
  const res = await fetch(`${API_BASE}/greeting/${id}`);

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`getGreeting failed: ${errorText}`);
  }

  return res.json();
}

// Create a payment
export async function createPayment(payload) {
  const res = await fetch(`${API_BASE}/payment/create`, {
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