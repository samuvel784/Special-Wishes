import admin from "firebase-admin";
import "dotenv/config";

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.applicationDefault(),
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET
  });
}

export const firebaseAdmin = admin;
export const bucket = admin.storage().bucket();
