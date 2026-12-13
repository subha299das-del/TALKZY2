import { Account, Client, ID } from 'react-native-appwrite';

export const APPWRITE_ENDPOINT =
  process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT || 'https://sgp.cloud.appwrite.io/v1';
export const APPWRITE_PROJECT_ID =
  process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID || 'talkzy-backup';

const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID)
  .setPlatform('com.talkzy.app');

export const appwriteAccount = new Account(client);

/**
 * Appwrite auth primitives for the Supabase-to-Appwrite migration.
 * Appwrite sessions are persisted by the React Native SDK; callers must
 * obtain a short-lived JWT before authenticating requests to the TALKZY API.
 */
export async function appwriteSignUp(email, password, name) {
  return appwriteAccount.create({ userId: ID.unique(), email: email.trim().toLowerCase(), password, name: name || '' });
}

export async function appwriteSignIn(email, password) {
  return appwriteAccount.createEmailPasswordSession({ email: email.trim().toLowerCase(), password });
}

export async function appwriteGetCurrentUser() {
  return appwriteAccount.get();
}

export async function appwriteCreateJwt() {
  const result = await appwriteAccount.createJWT();
  return result.jwt;
}

export async function appwriteSignOut() {
  return appwriteAccount.deleteSession({ sessionId: 'current' });
}
