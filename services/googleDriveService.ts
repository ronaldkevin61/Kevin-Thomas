import {
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { auth, driveAuth } from '../firebase';

const getActiveDriveAuth = () => driveAuth || auth;

export const GOOGLE_DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
];

export interface GoogleDriveItem {
  id: string;
  name: string;
  mimeType: string;
  isFolder: boolean;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
  thumbnailLink?: string;
  iconLink?: string;
  parents?: string[];
}

export interface DriveFileRecord {
  id: string;
  name: string;
  mimeType: string;
  size?: number;
  webViewLink: string;
  thumbnailLink?: string;
  iconLink?: string;
  modifiedTime?: string;
}

const driveProvider = new GoogleAuthProvider();
GOOGLE_DRIVE_SCOPES.forEach(scope => driveProvider.addScope(scope));
driveProvider.setCustomParameters({ prompt: 'select_account' });

// Access token cached strictly in memory (never in localStorage or sessionStorage)
let isSigningIn = false;
let cachedDriveAccessToken: string | null = null;
let cachedDriveUserEmail: string | null = null;

export const initDriveAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  const activeAuth = getActiveDriveAuth();
  if (!activeAuth) {
    if (onAuthFailure) onAuthFailure();
    return () => {};
  }
  return onAuthStateChanged(activeAuth, (user: User | null) => {
    if (user) {
      if (cachedDriveAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedDriveAccessToken);
      } else if (!isSigningIn) {
        cachedDriveAccessToken = null;
        cachedDriveUserEmail = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedDriveAccessToken = null;
      cachedDriveUserEmail = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const signInWithGoogleDrive = async (): Promise<{
  user: User;
  accessToken: string;
  email: string;
}> => {
  const activeAuth = getActiveDriveAuth();
  if (!activeAuth) {
    throw new Error('Firebase authentication is not initialized.');
  }
  try {
    isSigningIn = true;
    const result = await signInWithPopup(activeAuth, driveProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Google Drive access token.');
    }
    cachedDriveAccessToken = credential.accessToken;
    cachedDriveUserEmail = result.user.email || '';
    return {
      user: result.user,
      accessToken: cachedDriveAccessToken,
      email: cachedDriveUserEmail,
    };
  } finally {
    isSigningIn = false;
  }
};

export const getDriveAccessToken = (): string | null => cachedDriveAccessToken;
export const getDriveConnectedEmail = (): string | null => cachedDriveUserEmail;

export const disconnectGoogleDrive = () => {
  cachedDriveAccessToken = null;
  cachedDriveUserEmail = null;
};

// Backwards-compatible aliases used by Settings & InAppChatHub
export const connectPersonalGoogleDrive = signInWithGoogleDrive;
export const disconnectPersonalGoogleDrive = disconnectGoogleDrive;
export const getCachedDriveAccessToken = getDriveAccessToken;
export const getSavedDriveConnectedEmail = getDriveConnectedEmail;

export const extractDriveFolderIdFromUrl = (input: string): string => {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  const folderMatch = trimmed.match(/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch?.[1]) return folderMatch[1];
  const idMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idMatch?.[1]) return idMatch[1];
  if (/^[a-zA-Z0-9_-]{12,}$/.test(trimmed)) return trimmed;
  return '';
};

export const listGoogleDriveItems = async (options?: {
  folderId?: string;
  searchQuery?: string;
  foldersOnly?: boolean;
  pageSize?: number;
}): Promise<GoogleDriveItem[]> => {
  const token = cachedDriveAccessToken;
  if (!token) {
    throw new Error('NEEDS_AUTH');
  }

  const parts: string[] = ['trashed = false'];
  if (options?.folderId) {
    const safeParent = options.folderId.replace(/'/g, "\\'");
    parts.push(`'${safeParent}' in parents`);
  }
  if (options?.foldersOnly) {
    parts.push(`mimeType = 'application/vnd.google-apps.folder'`);
  }
  if (options?.searchQuery && options.searchQuery.trim()) {
    const safeQ = options.searchQuery.trim().replace(/'/g, "\\'");
    parts.push(`name contains '${safeQ}'`);
  }

  const params = new URLSearchParams({
    q: parts.join(' and '),
    fields:
      'files(id,name,mimeType,size,modifiedTime,webViewLink,thumbnailLink,iconLink,parents)',
    orderBy: 'folder,modifiedTime desc',
    pageSize: String(options?.pageSize || 50),
  });

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (res.status === 401 || res.status === 403) {
    cachedDriveAccessToken = null;
    throw new Error('NEEDS_AUTH');
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(errText || `Google Drive request failed (${res.status})`);
  }

  const data = await res.json();
  const files: any[] = Array.isArray(data?.files) ? data.files : [];
  return files.map(f => ({
    id: f.id,
    name: f.name,
    mimeType: f.mimeType || '',
    isFolder: f.mimeType === 'application/vnd.google-apps.folder',
    size: f.size,
    modifiedTime: f.modifiedTime,
    webViewLink:
      f.webViewLink ||
      (f.mimeType === 'application/vnd.google-apps.folder'
        ? `https://drive.google.com/drive/folders/${f.id}`
        : `https://drive.google.com/file/d/${f.id}/view`),
    thumbnailLink: f.thumbnailLink,
    iconLink: f.iconLink,
    parents: f.parents,
  }));
};

export const listPersonalDriveFiles = async (
  queryText?: string
): Promise<DriveFileRecord[]> => {
  const items = await listGoogleDriveItems({
    searchQuery: queryText,
    pageSize: 40,
  });
  return items
    .filter(item => !item.isFolder)
    .map(item => ({
      id: item.id,
      name: item.name,
      mimeType: item.mimeType,
      size: item.size ? Number(item.size) : undefined,
      webViewLink: item.webViewLink || `https://drive.google.com/file/d/${item.id}/view`,
      thumbnailLink: item.thumbnailLink,
      iconLink: item.iconLink,
      modifiedTime: item.modifiedTime,
    }));
};

export const uploadFileToPersonalDrive = async (
  file: File
): Promise<DriveFileRecord> => {
  const token = cachedDriveAccessToken;
  if (!token) {
    throw new Error('Connect your Google Drive account first.');
  }
  const metadata = { name: file.name, mimeType: file.type || 'application/octet-stream' };
  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', file);

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,webViewLink,thumbnailLink,iconLink,modifiedTime',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(errText || `Upload failed (${res.status})`);
  }

  const data = await res.json();
  return {
    id: data.id,
    name: data.name || file.name,
    mimeType: data.mimeType || file.type,
    size: data.size ? Number(data.size) : file.size,
    webViewLink: data.webViewLink || `https://drive.google.com/file/d/${data.id}/view`,
    thumbnailLink: data.thumbnailLink,
    iconLink: data.iconLink,
    modifiedTime: data.modifiedTime,
  };
};

export const syncChatMessageToPersonalDrive = async (
  _conversationTitle: string,
  _message: unknown
): Promise<void> => {
  // Optional background sync hook; no-op when Drive read-only scope is active
  if (!cachedDriveAccessToken) return;
};
