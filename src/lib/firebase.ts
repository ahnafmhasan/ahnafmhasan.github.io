import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { OWNER_EMAIL } from '../data/seedData';
import { CloudinarySettings } from '../types/portfolio';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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
  path: string | null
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
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration — Firestore client is offline.');
    }
  }
}

export function isVerifiedOwner(
  user: { uid: string; email: string | null; emailVerified: boolean } | null
): boolean {
  if (!user || !user.emailVerified) return false;
  const envOwnerUid = import.meta.env.VITE_OWNER_UID?.trim();
  if (envOwnerUid && user.uid === envOwnerUid) return true;
  return (user.email || '').toLowerCase() === OWNER_EMAIL.toLowerCase();
}

export async function uploadImageToCloudinary(
  file: File,
  settings: CloudinarySettings,
  options?: { allowVideo?: boolean }
): Promise<string> {
  const cloudName = settings.cloudName.trim() || import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim() || '';
  const uploadPreset =
    settings.uploadPreset.trim() || import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim() || '';

  if (!cloudName || !uploadPreset) {
    throw new Error(
      'Set your Cloudinary Cloud Name and Unsigned Upload Preset in Cloudinary Settings (or paste a direct image URL below).'
    );
  }

  const isImage = file.type.startsWith('image/');
  const isVideo = Boolean(options?.allowVideo && file.type.startsWith('video/'));

  if (!isImage && !isVideo) {
    throw new Error(
      options?.allowVideo
        ? 'Only image or video files can be uploaded here.'
        : 'Only image files can be uploaded to Cloudinary.'
    );
  }

  const MAX_BYTES = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
  if (file.size > MAX_BYTES) {
    throw new Error(
      isVideo
        ? 'Video exceeds the 50 MB upload limit. Please trim/compress it or paste a YouTube link.'
        : 'Image exceeds the 10 MB upload limit. Please compress or resize it first.'
    );
  }

  const resourceType = isVideo ? 'video' : 'image';
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Cloudinary upload failed (${response.status}): ${errText.slice(0, 140)}`);
  }

  const payload = (await response.json()) as { secure_url?: string };
  if (!payload.secure_url) {
    throw new Error('Cloudinary did not return a media URL.');
  }
  return payload.secure_url;
}
