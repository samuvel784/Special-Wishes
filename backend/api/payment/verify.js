import { supabase } from "../../services/supabaseClient.js";

export default async function handler(req, res) {
  
  // ============================================
  // CORS HEADERS - CRITICAL FIX
  // ============================================
  // Set CORS headers FIRST, before any logic
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );

  // Handle OPTIONS request (CRITICAL for CORS)
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({ 
      success: false, 
      message: 'Method not allowed' 
    });
  }

  try {
    // ============================================
    // PARSE REQUEST BODY
    // ============================================
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { orderId, userId } = body;

    console.log('📋 Payment verification started');
    console.log('📋 Order ID:', orderId);
    console.log('📋 User ID:', userId);

    // ============================================
    // VALIDATE INPUTS
    // ============================================
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: 'Order ID is required',
      });
    }

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required',
      });
    }

    // ============================================
    // CHECK ENVIRONMENT VARIABLES
    // ============================================
    if (!process.env.CASHFREE_APP_ID || !process.env.CASHFREE_SECRET_KEY) {
      console.error('❌ Missing Cashfree credentials');
      return res.status(500).json({
        success: false,
        message: 'Server configuration error - Cashfree not configured',
      });
    }

    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error('❌ Missing Supabase credentials');
      return res.status(500).json({
        success: false,
        message: 'Server configuration error - Supabase not configured',
      });
    }

    // ============================================
    // VERIFY PAYMENT WITH CASHFREE
    // ============================================
    console.log('🔍 Verifying payment with Cashfree...');
    
    const cashfreeResponse = await fetch(
      `https://api.cashfree.com/pg/orders/${orderId}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'x-client-id': process.env.CASHFREE_APP_ID,
          'x-client-secret': process.env.CASHFREE_SECRET_KEY,
          'x-api-version': '2023-08-01',
        },
      }
    );

    if (!cashfreeResponse.ok) {
      const errorText = await cashfreeResponse.text();
      console.error('❌ Cashfree API error:', errorText);
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed with Cashfree',
      });
    }

    const cashfreeData = await cashfreeResponse.json();
    console.log('✅ Cashfree response:', cashfreeData.order_status);
    console.log('💰 Amount:', cashfreeData.order_amount);

    // ============================================
    // CHECK PAYMENT STATUS
    // ============================================
    if (cashfreeData.order_status !== 'PAID') {
      console.log('⚠️ Payment not completed:', cashfreeData.order_status);
      return res.status(400).json({
        success: false,
        message: `Payment not completed. Status: ${cashfreeData.order_status}`,
      });
    }

    // ============================================
    // CALCULATE TOKENS
    // ============================================
    const amount = parseFloat(cashfreeData.order_amount);
    let tokensToAdd = 0;

    if (amount === 5) {
      tokensToAdd = 110; // Starter Plan
    } else if (amount === 20) {
      tokensToAdd = 450; // Pro Plan
    } else {
      tokensToAdd = Math.floor(amount * 100); // Fallback
    }

    console.log('💰 Tokens to add:', tokensToAdd);

    // ============================================
    // CHECK FOR DUPLICATE PROCESSING
    // ============================================
    console.log('🔍 Checking for existing payment...');
    
    const { data: existingPayment, error: checkError } = await supabase
      .from('payments')
      .select('id, payment_status')
      .eq('order_id', orderId)
      .maybeSingle();

    if (checkError) {
      console.error('⚠️ Error checking payment:', checkError);
    }

    if (existingPayment && existingPayment.payment_status === 'success') {
      console.log('⚠️ Payment already processed');
      return res.status(200).json({
        success: true,
        message: 'Tokens already added for this payment',
        tokensAdded: tokensToAdd,
        alreadyProcessed: true,
      });
    }

    // ============================================
    // ADD TOKENS TO USER ACCOUNT
    // ============================================
    console.log('💳 Adding tokens to user account...');
    
    const { data: rpcResult, error: tokenError } = await supabase
      .rpc('add_tokens_after_payment', {
        p_user_id: userId,
        p_tokens: tokensToAdd,
        p_order_id: orderId,
      });

    if (tokenError) {
      console.error('❌ Failed to add tokens:', tokenError);
      return res.status(500).json({
        success: false,
        message: `Failed to add tokens: ${tokenError.message}`,
        errorCode: tokenError.code,
        errorDetails: tokenError.details,
      });
    }

    console.log('✅ Tokens added successfully!');

    // ============================================
    // CREATE PAYMENT RECORD
    // ============================================
    console.log('📝 Creating payment record...');
    
    const { error: paymentError } = await supabase
      .from('payments')
      .upsert(
        {
          user_id: userId,
          order_id: orderId,
          amount: amount,
          tokens_purchased: tokensToAdd,
          payment_status: 'success',
          payment_gateway: 'cashfree',
          verified_at: new Date().toISOString(),
        },
        {
          onConflict: 'order_id',
        }
      );

    if (paymentError) {
      console.error('⚠️ Payment record error:', paymentError);
      // Don't fail here - tokens are already added
    } else {
      console.log('✅ Payment record created');
    }

    // ============================================
    // GET UPDATED BALANCE
    // ============================================
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('tokens')
      .eq('id', userId)
      .single();

    if (profileError) {
      console.error('⚠️ Profile fetch error:', profileError);
    }

    const newBalance = profile?.tokens || null;
    console.log('🎉 Payment verification complete!');
    console.log('🎉 New balance:', newBalance);

    // ============================================
    // RETURN SUCCESS
    // ============================================
    return res.status(200).json({
      success: true,
      message: 'Payment verified and tokens added successfully',
      tokensAdded: tokensToAdd,
      newBalance: newBalance,
      amount: amount,
    });

  } catch (error) {
    // ============================================
    // ERROR HANDLING
    // ============================================
    console.error('💥 Payment verification error:', error);
    console.error('💥 Error stack:', error.stack);
    
    return res.status(500).json({
      success: false,
      message: error.message || 'Internal server error',
      error: error.toString(),
    });
  }
}
