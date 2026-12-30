import { Account, Client, ID, OAuthProvider, Storage, Permission, Role } from 'react-native-appwrite';
import * as WebBrowser from 'expo-web-browser';

export const APPWRITE_ENDPOINT =
  process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT || 'https://sgp.cloud.appwrite.io/v1';
export const APPWRITE_PROJECT_ID =
  process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID || 'talkzy-backup';
export const TALKZY_API_URL =
  (process.env.EXPO_PUBLIC_API_BASE_URL || 'https://talkzy-api.talkzy.workers.dev').replace(/\/+$/, '');

const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID)
  .setPlatform('com.talkzy.app');

export const appwriteAccount = new Account(client);
export const appwriteStorage = new Storage(client);
export const APPWRITE_PROFILE_BUCKET_ID = 'talkzy_backup_media';
export const APPWRITE_PROFILE_FOLDER_ID = 'profiles';
export const appwriteUniqueId = () => ID.unique();

export function appwriteProfileFileUrl(fileId) {
  return `${APPWRITE_ENDPOINT}/storage/buckets/${APPWRITE_PROFILE_BUCKET_ID}/files/${encodeURIComponent(fileId)}/view?project=${encodeURIComponent(APPWRITE_PROJECT_ID)}`;
}

export function appwriteProfileFilePermissions(appwriteUserId) {
  return [
    Permission.read(Role.any()),
    Permission.update(Role.user(appwriteUserId)),
    Permission.delete(Role.user(appwriteUserId)),
  ];
}

let cachedTalkzyJwt = null;
let cachedTalkzyJwtExpiresAt = 0;
let pendingTalkzyJwtRequest = null;

// Appwrite JWTs are valid for 15 minutes. Reuse each token for 10 minutes
// instead of creating a new JWT for every TALKZY API request.
function clearCachedTalkzyJwt() {
  cachedTalkzyJwt = null;
  cachedTalkzyJwtExpiresAt = 0;
  pendingTalkzyJwtRequest = null;
}

export async function appwriteCreateJwt() {
  if (cachedTalkzyJwt && Date.now() < cachedTalkzyJwtExpiresAt) {
    return cachedTalkzyJwt;
  }
  if (pendingTalkzyJwtRequest) return pendingTalkzyJwtRequest;

  pendingTalkzyJwtRequest = appwriteAccount.createJWT()
    .then(result => {
      cachedTalkzyJwt = result.jwt;
      cachedTalkzyJwtExpiresAt = Date.now() + 10 * 60 * 1000;
      return cachedTalkzyJwt;
    })
    .finally(() => {
      pendingTalkzyJwtRequest = null;
    });

  return pendingTalkzyJwtRequest;
}

async function makeTalkzySession() {
  const [appwriteUser, jwt] = await Promise.all([
    appwriteAccount.get(),
    appwriteCreateJwt(),
  ]);
  const response = await fetch(`${TALKZY_API_URL}/api/auth/me`, {
    headers: { Authorization: `Bearer ${jwt}` },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.user?.id) {
    throw new Error(payload.error || 'TALKZY could not link this Appwrite account to its profile.');
  }
  return {
    access_token: jwt,
    token_type: 'bearer',
    user: {
      id: payload.user.id,
      appwrite_id: appwriteUser.$id,
      email: appwriteUser.email,
      user_metadata: { name: appwriteUser.name },
    },
  };
}

export async function appwriteSignUp(email, password, name) {
  clearCachedTalkzyJwt();
  await appwriteAccount.create({
    userId: ID.unique(),
    email: email.trim().toLowerCase(),
    password,
    name: name || email.split('@')[0],
  });
  await appwriteAccount.createEmailPasswordSession({
    email: email.trim().toLowerCase(),
    password,
  });
  return makeTalkzySession();
}

export async function appwriteSignIn(email, password) {
  clearCachedTalkzyJwt();
  await appwriteAccount.createEmailPasswordSession({
    email: email.trim().toLowerCase(),
    password,
  });
  return makeTalkzySession();
}

export async function appwriteGetCurrentSession() {
  try {
    return await makeTalkzySession();
  } catch (error) {
    if (error?.code === 401 || error?.code === 404) return null;
    throw error;
  }
}

export async function appwriteSignInWithGoogle() {
  // Appwrite's React Native OAuth callback must use the appwrite-callback-<PROJECT_ID> scheme
  // and localhost as the URL host. Keep the callback at the root to match Appwrite's Expo flow.
  const redirectUrl = `appwrite-callback-${APPWRITE_PROJECT_ID}://localhost/`;
  const redirectScheme = `appwrite-callback-${APPWRITE_PROJECT_ID}://`;
  const loginUrl = await appwriteAccount.createOAuth2Token({
    provider: OAuthProvider.Google,
    success: redirectUrl,
    failure: redirectUrl,
  });
  const result = await WebBrowser.openAuthSessionAsync(String(loginUrl), redirectScheme);
  if (result.type === 'cancel' || result.type === 'dismiss') return null;
  if (result.type !== 'success' || !result.url) {
    throw new Error('Google sign-in was not completed.');
  }
  const callback = new URL(result.url);
  const error = callback.searchParams.get('error') || callback.searchParams.get('error_description');
  if (error) throw new Error(error);
  const userId = callback.searchParams.get('userId');
  const secret = callback.searchParams.get('secret');
  if (!userId || !secret) throw new Error('Appwrite did not return the Google sign-in credentials.');
  clearCachedTalkzyJwt();
  await appwriteAccount.createSession({ userId, secret });
  return makeTalkzySession();
}

export async function appwriteSignOut() {
  await appwriteAccount.deleteSession({ sessionId: 'current' });
  clearCachedTalkzyJwt();
}


export async function appwriteUploadMedia(uri, fileName, contentType = 'image/jpeg', maxBytes = 10 * 1024 * 1024) {
  if (!uri) throw new Error('A media file is required.');
  const account = await appwriteAccount.get();
  const response = await fetch(uri);
  if (!response.ok) throw new Error('Could not read the selected media file.');
  const blob = await response.blob();
  if (!blob?.size) throw new Error('The selected media file is empty.');
  if (blob.size > maxBytes) throw new Error('The selected media file is too large.');
  const safeName = String(fileName || 'talkzy-media').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
  const fileId = appwriteUniqueId();
  await appwriteStorage.createFile({
    bucketId: APPWRITE_PROFILE_BUCKET_ID,
    fileId,
    file: { name: safeName, type: contentType, size: blob.size, uri },
    permissions: appwriteProfileFilePermissions(account.$id),
  });
  return appwriteProfileFileUrl(fileId);
}

export async function appwriteDeleteMedia(fileUrl) {
  const match = String(fileUrl || '').match(/\/files\/([^/?]+)\/view/);
  if (!match) return;
  await appwriteStorage.deleteFile({ bucketId: APPWRITE_PROFILE_BUCKET_ID, fileId: decodeURIComponent(match[1]) });
}
