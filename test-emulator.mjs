import { initializeApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  setDoc,
  updateDoc,
  serverTimestamp,
  getDocs,
  collection,
  query,
  where,
  deleteDoc,
} from "firebase/firestore/lite";
import assert from "node:assert/strict";
const app = initializeApp({
  projectId: "demo-beachmood",
  apiKey: "demo",
  appId: "demo",
});
const db = getFirestore(app),
  auth = getAuth(app);
connectFirestoreEmulator(db, "127.0.0.1", 8080);
connectAuthEmulator(auth, "http://127.0.0.1:9099");
const email = Date.now() + "@example.com";
const {
  user: { uid },
} = await createUserWithEmailAndPassword(auth, email, crypto.randomUUID());
const profile = doc(db, "users", uid),
  beach = doc(db, "beaches", uid);
await setDoc(profile, {
  email,
  role: "user",
  displayName: "",
  createdAt: serverTimestamp(),
});
const denied = (p) => assert.rejects(p, { code: "permission-denied" });
await denied(updateDoc(profile, { role: "admin" }));
const b = {
  name: "Test",
  locality: "Test",
  description: "",
  beachType: "Amenajată",
  active: true,
  latitude: 44,
  longitude: 28,
};
await denied(setDoc(beach, b));
const admin = await fetch(
  "http://127.0.0.1:8080/v1/projects/demo-beachmood/databases/(default)/documents/users/" +
    uid,
  {
    method: "PATCH",
    headers: {
      Authorization: "Bearer owner",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ fields: { role: { stringValue: "admin" } } }),
  },
);
assert(admin.ok);
await setDoc(beach, b);
await setDoc(doc(db, "facilities", uid), { beachId: uid, bar: true });
const fav = doc(db, "favorites", uid + "_" + uid);
await setDoc(fav, { userId: uid, beachId: uid, createdAt: serverTimestamp() });
await deleteDoc(fav);
const review = doc(db, "reviews", uid);
const r = {
  userId: uid,
  beachId: uid,
  createdAt: serverTimestamp(),
  status: "published",
  rating: 5,
  text: "test",
};
await denied(setDoc(review, { ...r, rating: 6 }));
await setDoc(review, r);
await updateDoc(review, { status: "hidden" });
await signOut(auth);
await denied(updateDoc(beach, { active: false }));
await getDocs(query(collection(db, "beaches"), where("active", "==", true)));
console.log("Rules OK");
