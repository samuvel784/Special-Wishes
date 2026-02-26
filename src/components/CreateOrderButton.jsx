import React from "react";

export default function CreateOrderButton() {
  const handleCreateOrder = async () => {
    try {
      const BACKEND_URL = "https://<backend-vercel-domain>.vercel.app";
      const response = await fetch(`${BACKEND_URL}/api/payment/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: 100 })
      });
      const data = await response.json();
      console.log("Order Response:", data);
    } catch (error) {
      console.error("Error creating order:", error);
    }
  };

  return <button onClick={handleCreateOrder}>Create Order</button>;
}