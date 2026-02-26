// src/components/CreateOrderButton.jsx
import React from "react";

const CreateOrderButton = ({ createOrder }) => {
  const handleClick = async () => {
    const order = await createOrder(100); // Amount = 100 as example
    if (order?.success) {
      alert(`Order Created! ID: ${order.orderId}`);
    } else {
      alert("Failed to create order");
    }
  };

  return (
    <button
      onClick={handleClick}
      style={{
        padding: "10px 20px",
        background: "#f472b6",
        color: "#fff",
        border: "none",
        borderRadius: "8px",
        cursor: "pointer",
      }}
    >
      Create Order
    </button>
  );
};

export default CreateOrderButton;