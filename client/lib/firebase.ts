import {  initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCGEsk5zlHoerYfPyF1fUCivPpPpMwbNmc",
  authDomain: "festovate-69778.firebaseapp.com",
  databaseURL: "https://festovate-69778-default-rtdb.firebaseio.com",
  projectId: "festovate-69778",
  storageBucket: "festovate-69778.firebasestorage.app",
  messagingSenderId: "768880587637",
  appId: "1:768880587637:web:8e2470d04bc5430151993c"
};
export const firebaseEnabled = true;
export const usingMockData = !firebaseEnabled;
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const firestore = getFirestore(app);
export const realtimeDb = getDatabase(app);


