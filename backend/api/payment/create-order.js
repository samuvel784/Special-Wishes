export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method Not Allowed",
    });
  }

  try {
    const { amount, customerName, customerEmail, customerPhone } = req.body;

    if (!amount || !customerEmail || !customerPhone) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    // 🔍 DEBUG: Check which key is being used
    const secretKeyPreview = process.env.CASHFREE_SECRET_KEY
      ? process.env.CASHFREE_SECRET_KEY.substring(0, 20)
      : "NOT FOUND";

    console.log("Using CASHFREE_SECRET_KEY (preview):", secretKeyPreview);

    const orderId = "order_" + Date.now();

    const cashfreeResponse = await fetch(
      "https://api.cashfree.com/pg/orders",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-client-id": process.env.CASHFREE_APP_ID,
          "x-client-secret": process.env.CASHFREE_SECRET_KEY,
          "x-api-version": "2023-08-01",
        },
        body: JSON.stringify({
          order_id: orderId,
          order_amount: amount,
          order_currency: "INR",
          customer_details: {
            customer_id: "cust_" + Date.now(),
            customer_name: customerName || "Customer",
            customer_email: customerEmail,
            customer_phone: customerPhone,
          },
        }),
      }
    );

    const data = await cashfreeResponse.json();

    // 🔍 DEBUG: Log full response
    console.log("Cashfree HTTP Status:", cashfreeResponse.status);
    console.log("Cashfree Full Response:", JSON.stringify(data, null, 2));
    console.log("Payment Session ID:", data.payment_session_id);

    if (!cashfreeResponse.ok) {
      console.error("Cashfree error:", data);
      return res.status(500).json({
        success: false,
        message: data.message || "Cashfree order creation failed",
      });
    }

    return res.status(200).json({
      success: true,
      orderId: data.order_id,
      paymentSessionId: data.payment_session_id,
    });

  } catch (error) {
    console.error("Create Order Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while creating order",
    });
  }
}