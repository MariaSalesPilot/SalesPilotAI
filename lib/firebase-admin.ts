import "server-only";

import {
  getApps,
  initializeApp,
  cert,
} from "firebase-admin/app";

import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(
  /\\n/g,
  "\n"
);

function obtenerFirebaseAdmin() {
  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      "Faltan las credenciales de Firebase Admin"
    );
  }

  const app =
    getApps()[0] ||
    initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });

  return app;
}

export function obtenerAdminAuth() {
  return getAuth(obtenerFirebaseAdmin());
}

export function obtenerAdminDb() {
  return getFirestore(obtenerFirebaseAdmin());
}