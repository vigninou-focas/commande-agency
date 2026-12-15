const DEFAULT_API_URL = 'http://localhost:3000';

function readApiUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  const value = configured === undefined || configured === '' ? DEFAULT_API_URL : configured;
  return value.replace(/\/+$/, '');
}

export const env = {
  apiUrl: readApiUrl(),
} as const;
