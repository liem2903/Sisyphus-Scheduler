import { afterEach, describe, expect, jest, test } from '@jest/globals'

process.env.ACCESS_TOKEN_ENCRYPTION_KEY ??= 'test-key';

const getGoogleTokenDataMock = jest.fn();
const getGoogleDataAccessMock = jest.fn();
const getUserDataMock = jest.fn();
const createUserDataMock = jest.fn();
const storeRefreshGoogleDataMock = jest.fn();
const storeRefreshTokenDataMock = jest.fn();
const rotateRefreshTokenDataMock = jest.fn();
const logoutDataMock = jest.fn();
const getTimezoneDataMock = jest.fn();
const redisSet = jest.fn();
const redisGet = jest.fn();

jest.unstable_mockModule("../../data_access/authRepository.js", () => ({
  getGoogleTokenData: getGoogleTokenDataMock,
  getGoogleDataAccess: getGoogleDataAccessMock,
  getUserData: getUserDataMock,
  createUserData: createUserDataMock,
  storeRefreshGoogleData: storeRefreshGoogleDataMock,
  storeRefreshTokenData: storeRefreshTokenDataMock,
  rotateRefreshTokenData: rotateRefreshTokenDataMock,
  logoutData: logoutDataMock,
  getTimezoneData: getTimezoneDataMock,
}));

jest.unstable_mockModule("../../redis.js", () => ({
    redis: ({
        set: redisSet,
        get: redisGet,
    })
}))

const { getGoogleDetails, createRefreshToken, createAccessToken } = await import('../../controllers/authController.js');
const { createLoginTicket, createAccessTokenBusiness } = await import('../../business/authBusiness.js');

const makeRes = () => ({
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
    cookie: jest.fn().mockReturnThis(),
    clearCookie: jest.fn().mockReturnThis(),
});

// A request from a browser that has just finished the Google login for this user.
const ticketRequest = (user_id) => ({ cookies: { login_ticket: createLoginTicket(user_id) }, body: {} });

describe("Integration Tests for Auth", () => {
    afterEach(() => {
        jest.resetAllMocks();
    })

    describe("Testing getGoogleDetails", () => {
        test("creates a new user and issues a login ticket", async () => {
            const req = { query: {code: "test_code"} };
            const res = makeRes();

            getGoogleTokenDataMock.mockResolvedValue({access_token: "access_token", expires_in: 3600, refresh_token: "refresh_token"})
            getGoogleDataAccessMock.mockResolvedValue({id: "12345", email: "hello@gmail.com", name: "Jacob"});
            getTimezoneDataMock.mockResolvedValue("Australia/Sydney");
            createUserDataMock.mockResolvedValue({id: "test_user_id"});
            await getGoogleDetails(req, res)

            expect(createUserDataMock).toHaveBeenCalledTimes(1);
            expect(storeRefreshGoogleDataMock).toHaveBeenCalledTimes(1);
            expect(redisSet).toHaveBeenCalledWith("google:access:test_user_id", expect.objectContaining({access_token: "access_token"}));
            expect(res.cookie).toHaveBeenCalledWith("login_ticket", expect.any(String), expect.objectContaining({httpOnly: true, path: "/api/auth"}));
            expect(res.status).toHaveBeenCalledWith(200);
        });

        test("reuses an existing user and skips storing a missing Google refresh token", async () => {
            const req = { query: {code: "test_code"} };
            const res = makeRes();

            getGoogleTokenDataMock.mockResolvedValue({access_token: "access_token", expires_in: 3600})
            getGoogleDataAccessMock.mockResolvedValue({id: "12345", email: "hello@gmail.com", name: "Jacob"});
            getTimezoneDataMock.mockResolvedValue("Australia/Sydney");
            getUserDataMock.mockResolvedValue({id: "test_user_id"});
            await getGoogleDetails(req, res)

            expect(storeRefreshGoogleDataMock).toHaveBeenCalledTimes(0);
            expect(createUserDataMock).toHaveBeenCalledTimes(0);
            expect(res.cookie).toHaveBeenCalledWith("login_ticket", expect.any(String), expect.anything());
            expect(res.status).toHaveBeenCalledWith(200);
        });

        test("rejects a request with no code", async () => {
            const req = { query: {code: null} };
            const res = makeRes();

            await getGoogleDetails(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.cookie).not.toHaveBeenCalled();
        });
    })

    describe("create refresh token", () => {
        test("stores a refresh token for the user named in the login ticket", async () => {
            const res = makeRes();

            await createRefreshToken(ticketRequest("12345"), res);

            expect(storeRefreshTokenDataMock).toHaveBeenCalledWith(expect.any(String), "12345", expect.any(Date));
            expect(res.cookie).toHaveBeenCalledWith("refresh_token", expect.any(String), {
                httpOnly: true,
                secure: false,
                sameSite: "lax",
                path: "/api/auth/refresh",
                maxAge: 30 * 24 * 60 * 60 * 1000
            });
            expect(res.status).toHaveBeenCalledWith(201);
        })

        test("refuses without a login ticket, even if a user_id is sent", async () => {
            const res = makeRes();

            await createRefreshToken({ cookies: {}, body: { user_id: "12345" } }, res);

            expect(res.status).toHaveBeenCalledWith(401);
            expect(storeRefreshTokenDataMock).not.toHaveBeenCalled();
            expect(res.cookie).not.toHaveBeenCalled();
        })
    })

    describe("create access token", () => {
        test("issues an access token and spends the login ticket", async () => {
            const res = makeRes();

            await createAccessToken(ticketRequest("12345"), res);

            expect(res.cookie).toHaveBeenCalledWith("access_token", expect.any(String), {
                httpOnly: true,
                secure: false,
                sameSite: "lax",
                path: "/",
                maxAge: 30 * 24 * 60 * 60 * 1000
            });
            expect(res.clearCookie).toHaveBeenCalledWith("login_ticket", expect.objectContaining({path: "/api/auth"}));
            expect(res.status).toHaveBeenCalledWith(201);
        })

        test("refuses a forged ticket", async () => {
            const res = makeRes();
            // An access token is signed with a different key, so it can't pass as a login ticket.
            const forged = await createAccessTokenBusiness("12345");

            await createAccessToken({ cookies: { login_ticket: forged }, body: {} }, res);

            expect(res.status).toHaveBeenCalledWith(401);
            expect(res.cookie).not.toHaveBeenCalled();
        })
    })
})
