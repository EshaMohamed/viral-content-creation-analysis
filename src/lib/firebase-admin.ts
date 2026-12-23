import { initializeApp, getApps, getApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import firebaseConfig from "../../firebase-applet-config.json";

const adminApp = getApps().length
  ? getApp()
  : initializeApp({
      projectId: process.env["FIREBASE_PROJECT_ID"] || firebaseConfig.projectId,
    });

export const adminAuth = getAuth(adminApp);

export function getPublicFirebaseClientConfig() {
  return {
    projectId: process.env["FIREBASE_PROJECT_ID"] || firebaseConfig.projectId,
    appId: process.env["FIREBASE_APP_ID"] || firebaseConfig.appId,
    apiKey: process.env["FIREBASE_API_KEY"] || firebaseConfig.apiKey,
    authDomain: process.env["FIREBASE_AUTH_DOMAIN"] || firebaseConfig.authDomain,
    storageBucket:
      process.env["FIREBASE_STORAGE_BUCKET"] || firebaseConfig.storageBucket,
    messagingSenderId:
      process.env["FIREBASE_MESSAGING_SENDER_ID"] ||
      firebaseConfig.messagingSenderId,
  };
}
