export default async function handler(req, res) {
  // ==============================
  // CORS CONFIGURATION
  // ==============================
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  try {
    // ==============================
    // SAFE BODY PARSE
    // ==============================
    const body =
      typeof req.body === "string"
        ? JSON.parse(req.body)
        : req.body || {};

    const { amount, customerName, customerEmail, customerPhone } = body;

    // ==============================
    // VALIDATION
    // ==============================
    if (!amount || !customerEmail || !customerPhone) {
      return res.status(400).json({
        message: "Amount, email and phone are required",
      });
    }

    const numericAmount = Number(amount);

    if (isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        message: "Invalid amount value",
      });
    }

    if (!process.env.CASHFREE_APP_ID || !process.env.CASHFREE_SECRET_KEY) {
      return res.status(500).json({
        message: "Cashfree environment variables not configured",
      });
    }

    // ==============================
    // CREATE UNIQUE ORDER
    // ==============================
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
          order_amount: numericAmount,
          order_currency: "INR",
          customer_details: {
            customer_id: "cust_" + Date.now(),
            customer_name: customerName || "Customer",
            customer_email: customerEmail,
            customer_phone: customerPhone,
          },
          order_meta: {
            return_url:
              "https://special-wishes-kohl.vercel.app/premium-success?order_id={order_id}",
          },
        }),
      }
    );

    const data = await cashfreeResponse.json();

    // ==============================
    // HANDLE CASHFREE ERROR
    // ==============================
    if (!cashfreeResponse.ok) {
      console.error("Cashfree API Error:", data);
      return res.status(cashfreeResponse.status).json({
        success: false,
        message: data.message || "Cashfree API error",
      });
    }

    // ==============================
    // SUCCESS
    // ==============================
    return res.status(200).json({
      success: true,
      orderId: data.order_id,
      paymentSessionId: data.payment_session_id,
    });
  } catch (error) {
    console.error("Create Order Internal Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}