import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDocFromServer,
  initializeFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = initializeFirestore(
  app,
  { experimentalAutoDetectLongPolling: true },
  firebaseConfig.firestoreDatabaseId,
);
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

// Blueprint-aligned payload sanitization helpers (mirrors firebase-blueprint.json limits)
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function sanitizeBounded(value: string, maxLen: number, fallback = ''): string {
  const clean = value.replace(/[<>]/g, '').trim();
  if (!clean) return fallback;
  return clean.slice(0, maxLen);
}

export function isValidFirestoreId(id: string): boolean {
  return id.length >= 1 && id.length <= 128 && SAFE_ID_REGEX.test(id);
}

export async function syncFirebaseUserProfile(params: {
  name: string;
  email: string;
  city: string;
  area: string;
  institution?: string;
}): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified || !isValidFirestoreId(currentUser.uid)) {
    return;
  }

  const uid = currentUser.uid;
  const publicPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;

  const safeName = sanitizeBounded(params.name, 80, 'Student');
  const safeCity = sanitizeBounded(params.city, 60, 'Faisalabad');
  const safeArea = sanitizeBounded(params.area, 80, 'Peoples Colony');
  const safeInstitution = sanitizeBounded(params.institution ?? '', 140, '');
  const safeEmail = sanitizeBounded(params.email, 160, currentUser.email ?? '');

  try {
    await setDoc(
      doc(db, 'users', uid),
      {
        uid,
        name: safeName.length >= 2 ? safeName : 'Student',
        city: safeCity.length >= 2 ? safeCity : 'Faisalabad',
        area: safeArea.length >= 2 ? safeArea : 'Peoples Colony',
        institution: safeInstitution,
        verifiedStudent: false,
        verifiedTeacher: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: false },
    ).catch(async () => {
      await updateDoc(doc(db, 'users', uid), {
        name: safeName.length >= 2 ? safeName : 'Student',
        city: safeCity.length >= 2 ? safeCity : 'Faisalabad',
        area: safeArea.length >= 2 ? safeArea : 'Peoples Colony',
        updatedAt: serverTimestamp(),
      });
    });

    if (safeEmail.length >= 3) {
      await setDoc(doc(db, 'users', uid, 'private', 'info'), {
        uid,
        email: safeEmail,
        city: safeCity.length >= 2 ? safeCity : 'Faisalabad',
        area: safeArea.length >= 2 ? safeArea : 'Peoples Colony',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
      handleFirestoreError(error, OperationType.WRITE, `${publicPath} / ${privatePath}`);
    }
  }
}

export async function syncSavedBookmarkToFirestore(params: {
  listingId: string;
  title: string;
  pricePkr: number;
  city: string;
  saved: boolean;
}): Promise<void> {
  const currentUser = auth.currentUser;
  if (
    !currentUser ||
    !currentUser.emailVerified ||
    !isValidFirestoreId(currentUser.uid) ||
    !isValidFirestoreId(params.listingId)
  ) {
    return;
  }

  const uid = currentUser.uid;
  const bookmarkPath = `users/${uid}/saved/${params.listingId}`;
  try {
    if (params.saved) {
      await setDoc(doc(db, 'users', uid, 'saved', params.listingId), {
        uid,
        listingId: params.listingId,
        title: sanitizeBounded(params.title, 120, 'Book Listing'),
        pricePkr: Math.max(0, Math.min(200000, Math.round(params.pricePkr || 0))),
        city: sanitizeBounded(params.city, 60, 'Faisalabad'),
        savedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, 'users', uid, 'saved', params.listingId));
    }
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
      handleFirestoreError(error, params.saved ? OperationType.WRITE : OperationType.DELETE, bookmarkPath);
    }
  }
}
