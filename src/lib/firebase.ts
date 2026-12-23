import { getApp, getApps, initializeApp, type FirebaseOptions } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type Auth,
} from "firebase/auth";

let authPromise: Promise<Auth> | null = null;
const googleAuthProvider = new GoogleAuthProvider();

function isValidFirebaseConfig(value: unknown): value is FirebaseOptions {
  if (!value || typeof value !== "object") return false;
  const cfg = value as Record<string, unknown>;
  return (
    typeof cfg["projectId"] === "string" &&
    cfg["projectId"].length > 0 &&
    typeof cfg["apiKey"] === "string" &&
    cfg["apiKey"].length > 0 &&
    typeof cfg["authDomain"] === "string" &&
    cfg["authDomain"].length > 0 &&
    typeof cfg["appId"] === "string" &&
    cfg["appId"].length > 0
  );
}

export async function getFirebaseAuth(): Promise<Auth> {
  if (!authPromise) {
    authPromise = (async () => {
      const response = await fetch("/api/auth/config", {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error("Could not load sign-in configuration from server.");
      }
      const config: unknown = await response.json();
      if (!isValidFirebaseConfig(config)) {
        throw new Error("Incomplete sign-in configuration received from server.");
      }
      const app = getApps().length ? getApp() : initializeApp(config);
      return getAuth(app);
    })().catch((err) => {
      // Allow retrying on transient failures instead of caching a rejected promise
      authPromise = null;
      throw err;
    });
  }
  return authPromise;
}

export async function signInWithGoogle() {
  const auth = await getFirebaseAuth();
  return signInWithPopup(auth, googleAuthProvider);
}

export async function logOut() {
  const auth = await getFirebaseAuth();
  return signOut(auth);
}

export async function authFetch(
  input: string,
  init: RequestInit = {},
): Promise<Response> {
  const auth = await getFirebaseAuth();
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error("User must be signed in.");
  }
  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (typeof init.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return fetch(input, { ...init, headers });
}
