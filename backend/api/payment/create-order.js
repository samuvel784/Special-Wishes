// backend/api/payment/create-order.js
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  try {
    // Parse JSON body
    const { amount } = req.body;

    if (!amount) {
      return res.status(400).json({
        success: false,
        message: "Amount is required"
      });
    }

    // Generate a simple order ID
    const orderId = "order_" + Date.now();

    // Respond with order details
    return res.status(200).json({
      success: true,
      orderId,
      amount
    });

  } catch (error) {
    console.error("Create Order Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create order"
    });
  }
}