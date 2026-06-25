import { after, before, beforeEach, test } from "node:test";
import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";

const projectId = "klubbmvp";
const aliceClaims = { email: "alice@example.com" };
const adminClaims = { email: "admin@example.com" };
let testEnv;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId,
    firestore: {
      rules: readFileSync("firestore.rules", "utf8"),
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "users", "alice"), {
      email: aliceClaims.email,
      displayName: "Alice",
      role: "user",
      wishlist: [],
      createdAt: new Date(),
    });
    await setDoc(doc(db, "users", "admin"), {
      email: adminClaims.email,
      displayName: "Admin",
      role: "admin",
      wishlist: [],
      createdAt: new Date(),
    });
  });
});

after(async () => {
  await testEnv.cleanup();
});

test("a user can create only their own normal account", async () => {
  const db = testEnv.authenticatedContext("bob", {
    email: "bob@example.com",
  }).firestore();

  await assertSucceeds(setDoc(doc(db, "users", "bob"), {
    email: "bob@example.com",
    displayName: "Bob",
    role: "user",
    wishlist: [],
    createdAt: new Date(),
  }));
});

test("a user cannot create an admin account", async () => {
  const db = testEnv.authenticatedContext("bob", {
    email: "bob@example.com",
  }).firestore();

  await assertFails(setDoc(doc(db, "users", "bob"), {
    email: "bob@example.com",
    displayName: "Bob",
    role: "admin",
    wishlist: [],
    createdAt: new Date(),
  }));
});

test("a user cannot add privileged fields during registration", async () => {
  const db = testEnv.authenticatedContext("bob", {
    email: "bob@example.com",
  }).firestore();

  await assertFails(setDoc(doc(db, "users", "bob"), {
    email: "bob@example.com",
    displayName: "Bob",
    role: "user",
    organizerId: "some-organizer",
    wishlist: [],
    createdAt: new Date(),
  }));
});

test("a user cannot promote their existing account", async () => {
  const db = testEnv.authenticatedContext("alice", aliceClaims).firestore();
  await assertFails(updateDoc(doc(db, "users", "alice"), { role: "admin" }));
});

test("a user can update safe profile fields", async () => {
  const db = testEnv.authenticatedContext("alice", aliceClaims).firestore();
  const ref = doc(db, "users", "alice");

  await assertSucceeds(updateDoc(ref, {
    displayName: "Alice Updated",
    wishlist: ["event-1"],
  }));

  const snapshot = await assertSucceeds(getDoc(ref));
  if (snapshot.data()?.role !== "user") {
    throw new Error("The role changed unexpectedly");
  }
});

test("a user cannot edit another user's account", async () => {
  const db = testEnv.authenticatedContext("alice", aliceClaims).firestore();
  await assertFails(updateDoc(doc(db, "users", "admin"), {
    displayName: "Compromised",
  }));
});

test("an admin can manage roles", async () => {
  const db = testEnv.authenticatedContext("admin", adminClaims).firestore();
  await assertSucceeds(updateDoc(doc(db, "users", "alice"), {
    role: "organizer",
    organizerId: "admin",
  }));
});
