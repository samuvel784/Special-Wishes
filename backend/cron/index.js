const express = require("express");
const cors = require("cors");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// -----------------------------
// CREATE ORDER ROUTE
// -----------------------------
app.post("/api/payment/create-order", async (req, res) => {
  try {
    const { amount } = req.body;

    if (!amount) {
      return res.status(400).json({
        success: false,
        message: "Amount is required",
      });
    }

    // 🔴 TODO: Replace this with real Cashfree order creation logic
    const orderId = "order_" + Date.now();

    return res.status(200).json({
      success: true,
      orderId,
      amount,
    });
  } catch (error) {
    console.error("Create Order Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create order",
    });
  }
});

// -----------------------------
// VERIFY PAYMENT ROUTE
// -----------------------------
app.post("/api/payment/verify", async (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required",
      });
    }

    // 🔴 TODO: Replace this with real payment gateway verification
    const paymentStatus = "SUCCESS"; // Mock status

    if (paymentStatus === "SUCCESS") {
      return res.status(200).json({
        success: true,
        message: "Payment verified successfully",
      });
    }

    return res.status(400).json({
      success: false,
      message: "Payment not verified",
    });
  } catch (error) {
    console.error("Verify Payment Error:", error);
    return res.status(500).json({
      success: false,
      message: "Verification failed",
    });
  }
});

// -----------------------------
// SERVER START
// -----------------------------
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Backend running on ${PORT}`);
});