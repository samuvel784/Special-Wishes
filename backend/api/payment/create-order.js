export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");


  AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA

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

    console.log("BACKEND VERSION WITH RETURN_URL ACTIVE");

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
          order_meta: {
            return_url:
              "https://special-wishes-kohl.vercel.app/premiumsuccess?order_id={order_id}",
            notify_url:
              "https://specialwishes-backend.vercel.app/api/payment/webhook",
          },
        }),
      }
    );

    const data = await cashfreeResponse.json();

    console.log("Cashfree HTTP Status:", cashfreeResponse.status);
    console.log("Cashfree Full Response:", JSON.stringify(data, null, 2));
    console.log("Payment Session ID:", data.payment_session_id);

    if (!cashfreeResponse.ok) {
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