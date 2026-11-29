// Auth: login, session cookies, logout and the Google-token middleware.
// Each test pins down behaviour that was once broken, so a regression shows up here first.
import { jest, describe, test, expect, beforeEach } from '@jest/globals';
import { makeRes, routeQueries, rows } from './helpers.js';

process.env.ACCESS_TOKEN_ENCRYPTION_KEY ??= 'test-key';

const queryMock = jest.fn();
const redisGet = jest.fn();
const redisSet = jest.fn();
const axiosGet = jest.fn();
const axiosPost = jest.fn();

jest.unstable_mockModule('../../data.js', () => ({ default: { query: queryMock, on: jest.fn() } }));
jest.unstable_mockModule('../../redis.js', () => ({ redis: { get: redisGet, set: redisSet } }));
jest.unstable_mockModule('axios', () => ({ default: { get: axiosGet, post: axiosPost, delete: jest.fn() } }));
jest.unstable_mockModule('@anthropic-ai/sdk', () => ({
    default: class { messages = { create: jest.fn() }; },
}));

const { createAccessToken, createRefreshToken, getGoogleDetails, logout } =
    await import('../../controllers/authController.js');
const { storeRefreshTokenData, storeRefreshGoogleData } = await import('../../data_access/authRepository.js');
const { googleAuthMiddleware } = await import('../../middleware/middleware.js');

beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
    routeQueries(queryMock, []);
});

describe('Login: minting session cookies', () => {
    // Loading.tsx posts the user_id that get-google-details returned. Nothing ties that id
    // to a completed Google login, so anyone who knows (or guesses) a user's id can sign in as them.
    test('create-access-token does not issue an access token for a bare user_id with no proof of login', async () => {
        const req = { body: { user_id: 'victim-user-id' }, cookies: {} };
        const res = makeRes();

        await createAccessToken(req, res);

        expect(res.cookie).not.toHaveBeenCalledWith('access_token', expect.anything(), expect.anything());
        expect(res.status).toHaveBeenCalledWith(401);
    });

    test('create-refresh-token does not issue a refresh token for a bare user_id with no proof of login', async () => {
        const req = { body: { user_id: 'victim-user-id' }, cookies: {} };
        const res = makeRes();

        await createRefreshToken(req, res);

        expect(res.cookie).not.toHaveBeenCalledWith('refresh_token', expect.anything(), expect.anything());
        expect(res.status).toHaveBeenCalledWith(401);
    });

    // If the INSERT fails the error is swallowed, so the browser gets a refresh cookie
    // that the server never stored, and the next /refresh logs the user out.
    test('storing a refresh token reports a database failure instead of pretending it succeeded', async () => {
        queryMock.mockRejectedValue(new Error('connection terminated'));

        await expect(storeRefreshTokenData('token', 'user-1', new Date())).rejects.toThrow();
    });

    // Login always uses prompt=consent, so Google hands out a new refresh token every time.
    // A plain INSERT either hits the unique key (and the new token is dropped) or piles up rows.
    test('logging in again replaces the stored Google refresh token', async () => {
        queryMock.mockImplementation(async (sql) => {
            if (/ON CONFLICT|UPDATE/i.test(sql)) return rows({ user_id: 'user-1' });
            throw Object.assign(new Error('duplicate key value violates unique constraint'), { code: '23505' });
        });

        await expect(storeRefreshGoogleData('user-1', 'new-google-refresh-token'))
            .resolves.toEqual({ user_id: 'user-1' });
    });

    // The controller sends `message: err`, and an Error serialises to {}, so the client never sees why.
    test('get-google-details returns a readable error when Google rejects the code', async () => {
        axiosPost.mockRejectedValue(Object.assign(new Error('Request failed with status code 400'), {
            response: { status: 400, data: { error: 'invalid_grant' } },
        }));
        const res = makeRes();

        await getGoogleDetails({ query: { code: 'used-code' } }, res);

        expect(res.status).toHaveBeenCalledWith(400);
        const body = JSON.parse(JSON.stringify(res.json.mock.calls[0][0]));
        expect(typeof body.message).toBe('string');
        expect(body.message.length).toBeGreaterThan(0);
    });
});

describe('Logout', () => {
    // The refresh cookie is set with path /api/auth/refresh. A browser only clears a cookie
    // when the path matches, so this one survives logout.
    test('clears the refresh_token cookie on the path it was set on', async () => {
        const res = makeRes();

        await logout({ user: { user_id: 'user-1' }, cookies: { refresh_token: 'rt' } }, res);

        expect(res.clearCookie).toHaveBeenCalledWith(
            'refresh_token',
            expect.objectContaining({ path: '/api/auth/refresh' })
        );
    });
});

describe('Google token middleware (every calendar and friend route)', () => {
    // Redis is a cache: the key can be evicted or was never written. The middleware destructures
    // null and throws, so the user gets a 500 instead of being sent to log in again.
    test('answers 401 when there is no cached Google session for the user', async () => {
        redisGet.mockResolvedValue(null);
        const res = makeRes();
        const next = jest.fn();

        await googleAuthMiddleware({ user: { user_id: 'user-1' } }, res, next).catch(() => {});

        expect(next).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(401);
    });

    // When Google refuses the refresh (revoked access, invalid_grant) the middleware logs
    // "SOMETHING WRONG" and calls next() with the expired token anyway.
    test('does not pass an expired Google token on when refreshing it fails', async () => {
        redisGet.mockResolvedValue({ access_token: 'expired', expiry_time: Date.now() - 1000, time_zone: 'Australia/Sydney' });
        routeQueries(queryMock, [[/google_tokens/, rows({ refresh_token: 'google-refresh' })]]);
        const fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
            ok: false,
            status: 400,
            json: async () => ({ error: 'invalid_grant' }),
        });
        const req = { user: { user_id: 'user-1' } };
        const res = makeRes();
        const next = jest.fn();

        await googleAuthMiddleware(req, res, next).catch(() => {});
        fetchSpy.mockRestore();

        expect(next).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(401);
    });
});
