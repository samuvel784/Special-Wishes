export default async function handler(req, res) {
  // --- CORS HEADERS ---
  res.setHeader("Access-Control-Allow-Origin", "https://special-wishes-kohl.vercel.app");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  // --- Handle Preflight ---
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  try {
    const body = typeof req.body === "string"
  ? JSON.parse(req.body)
  : req.body || {};

const { amount, customerName, customerEmail, customerPhone } = body;

    if (!amount || !customerEmail || !customerPhone) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const orderId = "order_" + Date.now();

    const response = await fetch("https://api.cashfree.com/pg/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": process.env.CASHFREE_APP_ID,
        "x-client-secret": process.env.CASHFREE_SECRET_KEY,
        "x-api-version": "2023-08-01"
      },
      body: JSON.stringify({
        order_id: orderId,
        order_amount: Number(amount),
        order_currency: "INR",
        customer_details: {
          customer_id: "cust_" + Date.now(),
          customer_name: customerName || "Customer",
          customer_email: customerEmail,
          customer_phone: customerPhone
        },
        order_meta: {
          return_url: "https://special-wishes-kohl.vercel.app/payment-status?order_id={order_id}"
        }
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        message: data.message || "Cashfree API error"
      });
    }
    console.log("ENV:", process.env.CASHFREE_APP_ID);

    return res.status(200).json({
      success: true,
      orderId: data.order_id,
      paymentSessionId: data.payment_session_id
    });

  } catch (error) {
    console.error("Create order error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}