/**
 * MyHaven — Firebase Configuration (Phase 4: RTDB + Auth + Storage)
 * -----------------------------------------------------------------
 * รองรับ:
 * - Realtime Database (Arcade, Watch Party, Chat, Clipboard, Vault Metadata)
 * - Firebase Storage (Quick File Drop และ Memories Media)
 * - Firebase Auth (Google / Email / Anonymous พร้อมโครง Allowlist)
 */
(function () {
  const firebaseConfig = {
    apiKey: "AIzaSyBvdzMcyps05UFrOgQ6spcbzzqSXPdgAS0",
    authDomain: "myhaven-45ce4.firebaseapp.com",
    databaseURL: "https://myhaven-45ce4-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "myhaven-45ce4",
    storageBucket: "myhaven-45ce4.firebasestorage.app",
    messagingSenderId: "919957805571",
    appId: "1:919957805571:web:7d6ec0c43a432b50a80c36",
    measurementId: "G-QYX5GPG1G7"
  };

  // รายชื่ออีเมลหรือ UID ที่อนุญาตเข้าถึงพื้นที่ส่วนตัว (เว้นว่าง [] = อนุญาตทุกคนที่ล็อกอิน)
  const ACCESS_CONTROL = {
    allowedEmails: [],
    allowedUids: [],
    // รายชื่ออีเมล/UID แอดมินสำรอง (ควรตั้งค่าหลักใน RTDB path admins/{uid}: true ด้วย)
    adminEmails: [],
    adminUids: []
  };

  function hasRealConfig(cfg) {
    if (!cfg || typeof cfg !== "object") return false;
    const required = ["apiKey", "databaseURL", "projectId"];
    return required.every((key) => {
      const val = String(cfg[key] || "").trim();
      return val.length > 0 && !val.includes("YOUR_");
    });
  }

  let db = null;
  let auth = null;
  let storage = null;
  let isConfigured = false;
  let initError = null;
  let currentUser = null;

  if (hasRealConfig(firebaseConfig)) {
    if (typeof window.firebase === "undefined") {
      initError = "ไม่สามารถโหลด Firebase SDK ได้ (อาจออฟไลน์อยู่)";
    } else {
      try {
        if (!window.firebase.apps || window.firebase.apps.length === 0) {
          window.firebase.initializeApp(firebaseConfig);
        }
        if (typeof window.firebase.database === "function") {
          db = window.firebase.database();
          isConfigured = true;
        }
        if (typeof window.firebase.auth === "function") {
          auth = window.firebase.auth();
          auth.onAuthStateChanged((user) => {
            currentUser = user || null;
          });
        }
        if (typeof window.firebase.storage === "function") {
          storage = window.firebase.storage();
        }
      } catch (err) {
        initError = err && err.message ? err.message : "Firebase init error";
      }
    }
  }

  function isAuthorizedUser(user) {
    if (!user) return false;
    const { allowedEmails, allowedUids } = ACCESS_CONTROL;
    if (allowedEmails.length === 0 && allowedUids.length === 0) return true;
    const emailMatch = user.email && allowedEmails.includes(user.email.toLowerCase());
    const uidMatch = allowedUids.includes(user.uid);
    return Boolean(emailMatch || uidMatch);
  }

  window.MyHavenFirebase = {
    config: firebaseConfig,
    accessControl: ACCESS_CONTROL,
    isConfigured,
    db,
    auth,
    storage,
    error: initError,
    getCurrentUser() {
      return (auth && auth.currentUser) || currentUser;
    },
    isAuthorizedUser,
    onAuthStateChanged(cb) {
      if (!auth) {
        cb(null);
        return () => {};
      }
      return auth.onAuthStateChanged(cb);
    },
    async signInWithGoogle() {
      if (!auth) throw new Error("Firebase Auth ยังไม่พร้อมใช้งาน");
      const provider = new window.firebase.auth.GoogleAuthProvider();
      return auth.signInWithPopup(provider);
    },
    async signInWithEmail(email, password) {
      if (!auth) throw new Error("Firebase Auth ยังไม่พร้อมใช้งาน");
      return auth.signInWithEmailAndPassword(email, password);
    },
    async signUpWithEmail(email, password) {
      if (!auth) throw new Error("Firebase Auth ยังไม่พร้อมใช้งาน");
      return auth.createUserWithEmailAndPassword(email, password);
    },
    async signInAnonymously() {
      if (!auth) throw new Error("Firebase Auth ยังไม่พร้อมใช้งาน");
      return auth.signInAnonymously();
    },
    async signOut() {
      if (!auth) return;
      return auth.signOut();
    },
    getRoomRef(roomId) {
      if (!db || !roomId) return null;
      return db.ref(`rooms/${roomId}`);
    },
    getGameRef(roomId) {
      if (!db || !roomId) return null;
      return db.ref(`rooms/${roomId}/game`);
    },
    getWatchPartyRef(roomId) {
      if (!db || !roomId) return null;
      return db.ref(`watchParties/${roomId}`);
    },
    getChatRef(channelId) {
      if (!db || !channelId) return null;
      return db.ref(`chats/${channelId}`);
    },
    getVaultRef(subpath = "") {
      if (!db) return null;
      return subpath ? db.ref(`vault/${subpath}`) : db.ref("vault");
    },
    getAdminsRef(uid = "") {
      if (!db) return null;
      return uid ? db.ref(`admins/${uid}`) : db.ref("admins");
    },
    getAdminConfigRef(subpath = "") {
      if (!db) return null;
      return subpath ? db.ref(`adminConfig/${subpath}`) : db.ref("adminConfig");
    },
    getGlobalGiftsRef(giftId = "") {
      if (!db) return null;
      return giftId ? db.ref(`globalGifts/${giftId}`) : db.ref("globalGifts");
    },
    getUserRef(uid, subpath = "") {
      if (!db || !uid) return null;
      return subpath ? db.ref(`users/${uid}/${subpath}`) : db.ref(`users/${uid}`);
    }
  };
})();
