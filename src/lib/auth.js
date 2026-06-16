import { SignJWT, jwtVerify } from 'jose';

const rawSecret = process.env.JWT_SECRET || 'fallback-secret-key-12345';
const JWT_SECRET = rawSecret.trim().replace(/^["']|["']$/g, '');
const key = new TextEncoder().encode(JWT_SECRET);

export async function signJWT(payload) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('2h')
    .sign(key);
}

export async function verifyJWT(token) {
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ['HS256'],
    });
    return payload;
  } catch (error) {
    return null;
  }
}

export async function checkAdminAuth() {
  try {
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_session')?.value;
    if (!token) return false;
    const payload = await verifyJWT(token);
    return !!payload;
  } catch (error) {
    return false;
  }
}
