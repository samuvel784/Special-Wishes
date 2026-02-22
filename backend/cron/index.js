// Example Backend Logic (Node/Express)
app.post('/api/payment/verify', async (req, res) => {
  const { orderId } = req.body;

  // 1. Check with Cashfree/Stripe if orderId is actually 'PAID'
  const paymentStatus = await checkStatusFromGateway(orderId);

  if (paymentStatus === 'SUCCESS') {
    // 2. CHECK IF ALREADY PROCESSED (to prevent double adding)
    const orderExists = await db.collection('orders').findOne({ orderId, status: 'completed' });
    
    if (!orderExists) {
        // 3. ADD TOKENS TO USER
        await db.collection('users').updateOne(
          { userId: req.user.id },
          { $inc: { tokens: 50 } } // Add 50 tokens
        );

        // 4. Mark order as completed
        await db.collection('orders').insertOne({ orderId, status: 'completed', processedAt: new Date() });
    }

    return res.json({ success: true });
  }

  res.json({ success: false, message: "Payment not verified" });
});