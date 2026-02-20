
import express from "express";
import admin from "firebase-admin";
const router = express.Router();

router.post("/verify", async (req,res)=>{
  try{
    const { token } = req.body;
    const decoded = await admin.auth().verifyIdToken(token);
    res.json({ uid: decoded.uid, email: decoded.email });
  }catch(e){
    res.status(401).json({ error: "Invalid token" });
  }
});

export default router;
