// src/components/CreateOrderButton.tsx
import React from "react";

// Get backend URL from .env
const BACKEND_URL = import.meta.env.VITE_API_BASE;

if (!BACKEND_URL) {
  throw new Error(
    "VITE_API_BASE is not defined. Please add it to your frontend .env file."
  );
}

export default function CreateOrderButton() {
  const handleCreateOrder = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/payment/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: 100 }), // Replace 100 with dynamic value if needed
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Create order failed: ${errorText}`);
      }

      const data = await response.json();
      console.log("Order Response:", data);
      alert(`Order created! ID: ${data.orderId}, Amount: ${data.amount}`);
    } catch (error) {
      console.error("Error creating order:", error);
      alert(`Failed to create order: ${error}`);
    }
  };

  return (
    <button
      onClick={handleCreateOrder}
      style={{
        padding: "10px 20px",
        fontSize: "1rem",
        borderRadius: "8px",
        background: "#7c3aed",
        color: "#fff",
        border: "none",
        cursor: "pointer",
      }}
    >
      Create Order
    </button>
  );
}