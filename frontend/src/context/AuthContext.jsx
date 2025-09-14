import React, { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { doc, onSnapshot, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';
import LoadingSpinner from '../components/LoadingSpinner'; // Import LoadingSpinner

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function telegramLogin() {
    console.log('[AuthContext] Starting telegramLogin...\n'); // Added newline
    try {
      const userCredential = await signInAnonymously(auth);
      const user = userCredential.user;
      console.log('[AuthContext] Signed in anonymously. User UID:', user.uid, '\n'); // Added newline
      
      const userRef = doc(db, 'users', user.uid);
      console.log('[AuthContext] Checking for user document in Firestore...\n'); // Added newline
      const docSnap = await getDoc(userRef);

      if (!docSnap.exists()) {
        console.log('[AuthContext] User document does not exist. Creating new one...\n'); // Added newline
        const tgUser = { id: user.uid, first_name: 'New', username: 'user' };
        const newUser = {
            telegramId: tgUser.id,
            firstName: tgUser.first_name,
            username: tgUser.username,
            balance: 100,
            reputation: 100,
            completedTasks: 0,
            createdAt: serverTimestamp(),
            lastActive: serverTimestamp(),
        };
        await setDoc(userRef, newUser);
        console.log('[AuthContext] New user document created successfully.\n'); // Added newline
      } else {
        console.log('[AuthContext] User document already exists.\n'); // Added newline
      }
      return user;
    } catch (error) {
      console.error("[AuthContext] ERROR in telegramLogin:", error);
      throw error;
    }
  }

  useEffect(() => {
    console.log('[AuthContext] Setting up onAuthStateChanged listener...\n'); // Added newline
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        console.log('[AuthContext] onAuthStateChanged: User detected with UID:', user.uid, '\n'); // Added newline
        const userRef = doc(db, 'users', user.uid);
        const unsubDoc = onSnapshot(userRef, (docSnap) => {
          if (docSnap.exists()) {
            console.log('[AuthContext] onSnapshot: Received user profile data.\n'); // Added newline
            setCurrentUser({ uid: user.uid, ...docSnap.data() });
          } else {
            console.log('[AuthContext] onSnapshot: User document not found yet.\n'); // Added newline
          }
          setLoading(false);
        });
        return () => unsubDoc();
      } else {
        console.log('[AuthContext] onAuthStateChanged: No user detected.\n'); // Added newline
        setCurrentUser(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const value = {
    currentUser,
    loading,
    telegramLogin
  };

  return (
    <AuthContext.Provider value={value}>
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', flexDirection: 'column', gap: '1rem' }}>
          <LoadingSpinner size={50} color="var(--primary-green)" />
          <p style={{ color: 'var(--text-primary)' }}>Loading application...</p>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}