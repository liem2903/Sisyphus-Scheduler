import { redis } from '../redis.js';
import { getRefreshToken, refreshAccessToken } from '../data_access/authRepository.js';
import { getTimeZoneRepository } from '../data_access/userRepository.js';

// The user's Google session can't be used: they need to sign in with Google again.
export class GoogleSessionError extends Error {
    constructor(message) {
        super(message);
        this.name = 'GoogleSessionError';
    }
}

// A working Google access token and time zone for a user. Redis is only a cache, so a missing
// or expired entry is rebuilt from the stored Google refresh token.
export async function getGoogleAccess(user_id) {
    const key = `google:access:${user_id}`;
    const cached = await redis.get(key);

    if (cached?.access_token && Date.now() < cached.expiry_time) {
        return { access_token: cached.access_token, time_zone: cached.time_zone };
    }

    const refresh_token = await getRefreshToken(user_id);
    if (!refresh_token) {
        throw new GoogleSessionError('Google calendar is not connected');
    }

    let refreshed;
    try {
        refreshed = await refreshAccessToken(refresh_token);
    } catch (err) {
        throw new GoogleSessionError(err.message);
    }

    const time_zone = cached?.time_zone ?? (await getTimeZoneRepository(user_id))?.time_zone;
    const access_token = refreshed.access_token;
    const expiry_time = Date.now() + refreshed.expires_in * 1000;

    await redis.set(key, { access_token, expiry_time, time_zone });

    return { access_token, time_zone };
}
