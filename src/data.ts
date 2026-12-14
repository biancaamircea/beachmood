import { initializeApp } from "firebase/app";
import {
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  connectAuthEmulator,
} from "firebase/auth";
import {
  collection,
  getDocs,
  getDoc,
  getFirestore,
  query,
  where,
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
  writeBatch,
  serverTimestamp,
  connectFirestoreEmulator,
} from "firebase/firestore/lite";
import { firebaseConfig } from "./firebase.config";
import { options, Beach, demo } from "./beaches";

export interface Review {
  id: string;
  beachId: string;
  rating: number;
  text: string;
}
export interface Snapshot {
  places: Beach[];
  reviews: Review[];
  favorites: string[];
}
export interface Profile {
  uid: string;
  email: string;
  admin: boolean;
}
export const local = !firebaseConfig.projectId;
const emulated = firebaseConfig.projectId === "demo-beachmood";
const app = local ? null : initializeApp(firebaseConfig);
const db = app ? getFirestore(app) : null;
const auth = app ? getAuth(app) : null;
if (emulated) {
  if (!["localhost", "127.0.0.1"].includes(location.hostname))
    throw Error("Doar localhost");
  connectFirestoreEmulator(db!, "127.0.0.1", 8080);
  connectAuthEmulator(auth!, "http://127.0.0.1:9099", {
    disableWarnings: true,
  });
}
export function watch(cb: (u: Profile | null) => void) {
  if (!auth) return () => {};
  let seq = 0;
  return onAuthStateChanged(auth, async (user) => {
    const key = ++seq;
    cb(null);
    if (!user) return;
    const ref = doc(db!, "users", user.uid);
    let admin = false;
    try {
      const profile = await getDoc(ref);
      if (!profile.exists())
        await setDoc(ref, {
          email: user.email,
          role: "user",
          displayName: "",
          createdAt: serverTimestamp(),
        });
      else admin = profile.data()?.["role"] === "admin";
    } catch {
      console.warn("Profil indisponibil");
    }
    if (key === seq) cb({ uid: user.uid, email: user.email || "", admin });
  });
}
export async function login(
  email: string,
  password: string,
  register: boolean,
) {
  await (
    register ? createUserWithEmailAndPassword : signInWithEmailAndPassword
  )(auth!, email, password);
}
export const logout = () => signOut(auth!);
const store = "beachmood.local.v2";
function read(): Snapshot {
  return (
    JSON.parse(localStorage.getItem(store) || "null") ?? {
      places: demo,
      reviews: [],
      favorites: [],
    }
  );
}
function change(fn: (s: Snapshot) => void) {
  const s = read();
  fn(s);
  localStorage.setItem(store, JSON.stringify(s));
}
const keys = [
  "bar",
  "restaurant",
  "sunbeds",
  "umbrellas",
  "showers",
  "toilets",
  "lifeguard",
  "sports",
];
export async function load(user: Profile | null): Promise<Snapshot> {
  if (!db) {
    const s = read();
    return user ? s : { ...s, favorites: [] };
  }
  const [places, reviews, favorites] = await Promise.all([
    getDocs(query(collection(db, "beaches"), where("active", "==", true))),
    getDocs(
      query(collection(db, "reviews"), where("status", "==", "published")),
    ),
    user
      ? getDocs(
          query(collection(db, "favorites"), where("userId", "==", user.uid)),
        )
      : null,
  ]);
  // Regulile verifică plaja asociată fiecărei facilități.
  const ids = places.docs.map((place) => place.id);
  const requests = [];
  for (let i = 0; i < ids.length; i += 8) {
    requests.push(
      getDocs(
        query(
          collection(db, "facilities"),
          where("beachId", "in", ids.slice(i, i + 8)),
        ),
      ),
    );
  }
  const facilities = (await Promise.all(requests)).flatMap((group) =>
    group.docs.map((f) => f.data()),
  );
  return {
    places: places.docs.flatMap((d) => {
      const {
        latitude,
        longitude,
        name,
        locality,
        description,
        beachType,
        musicLevel,
      } = d.data();
      if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        Math.abs(latitude) > 90 ||
        Math.abs(longitude) > 180 ||
        typeof name !== "string"
      )
        return [];
      const rows = facilities.filter((f) => f.beachId === d.id);
      const music =
        typeof musicLevel === "string" ? musicLevel.trim().toLowerCase() : "";
      const tags = keys.flatMap((k, i) =>
        rows.some((r) => r[k] === true) ? [options[i + 5]] : [],
      );
      if (musicLevel === true || music === options[3].toLowerCase())
        tags.unshift(options[3]);
      if (musicLevel === false || music === options[4].toLowerCase())
        tags.unshift(options[4]);
      return [
        {
          id: d.id,
          name,
          latitude,
          longitude,
          locality: locality || "Localitate necunoscută",
          description: description || "",
          beachType:
            options
              .slice(0, 3)
              .find(
                (t) =>
                  t.toLowerCase() === String(beachType).trim().toLowerCase(),
              ) ||
            beachType ||
            "Tip necunoscut",
          tags,
        },
      ];
    }),
    reviews: reviews.docs.map((d) => ({ ...d.data(), id: d.id }) as Review),
    favorites: favorites?.docs.map((f) => f.data()["beachId"]) || [],
  };
}
export async function favorite(u: Profile, id: string, add: boolean) {
  if (!db)
    return change(
      (s) =>
        (s.favorites = add
          ? [...s.favorites, id]
          : s.favorites.filter((x) => x !== id)),
    );
  const ref = doc(db, "favorites", u.uid + "_" + id);
  if (add)
    await setDoc(ref, {
      userId: u.uid,
      beachId: id,
      createdAt: serverTimestamp(),
    });
  else await deleteDoc(ref);
}
export async function review(
  u: Profile,
  beachId: string,
  rating: number,
  text: string,
) {
  if (!db)
    return change((s) =>
      s.reviews.unshift({ id: crypto.randomUUID(), beachId, rating, text }),
    );
  await setDoc(doc(collection(db, "reviews")), {
    userId: u.uid,
    beachId,
    rating,
    text,
    status: "published",
    createdAt: serverTimestamp(),
  });
}
export async function hide(id: string) {
  if (!db)
    return change((s) => (s.reviews = s.reviews.filter((r) => r.id !== id)));
  await updateDoc(doc(db, "reviews", id), { status: "hidden" });
}
export async function deactivate(id: string) {
  if (!db)
    return change((s) => (s.places = s.places.filter((b) => b.id !== id)));
  await updateDoc(doc(db, "beaches", id), { active: false });
}
export async function save(b: Beach) {
  if (!db)
    return change((s) => {
      s.places = [
        ...s.places.filter((x) => x.id !== b.id),
        { ...b, id: b.id || crypto.randomUUID() },
      ];
    });
  const { id, tags, ...fields } = b;
  const ref = id ? doc(db, "beaches", id) : doc(collection(db, "beaches"));
  const rows = await getDocs(
    query(collection(db, "facilities"), where("beachId", "==", ref.id)),
  );
  if (rows.size > 1) throw Error("multiple facilities");
  const batch = writeBatch(db);
  batch.set(
    ref,
    {
      ...fields,
      active: true,
      musicLevel: tags.find((t) => options.slice(3, 5).includes(t)) ?? null,
    },
    { merge: true },
  );
  batch.set(
    rows.docs[0]?.ref ?? doc(collection(db, "facilities")),
    {
      beachId: ref.id,
      ...Object.fromEntries(
        keys.map((k, i) => [k, tags.includes(options[i + 5])]),
      ),
    },
    { merge: true },
  );
  await batch.commit();
}
export function restoreDemo() {
  if (local) localStorage.removeItem(store);
}
