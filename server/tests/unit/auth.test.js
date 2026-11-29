import { createRefreshTokenLogic } from '../../business/authBusiness.js'

describe("Unit Tests for Auth", () => {
  describe("Creating refresh token", () => {
    test("returns a random 128-character hex code", async () => {
      const { code } = await createRefreshTokenLogic();
      expect(code).toMatch(/^[0-9a-f]{128}$/);
    })

    test("returns a different code each time", async () => {
      const first = await createRefreshTokenLogic();
      const second = await createRefreshTokenLogic();
      expect(first.code).not.toBe(second.code);
    })

    test("expires in about a month", async () => {
      const { expiresAt } = await createRefreshTokenLogic();
      const days = (expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
      expect(expiresAt).toBeInstanceOf(Date);
      expect(days).toBeGreaterThanOrEqual(27);
      expect(days).toBeLessThanOrEqual(32);
    })
  })
})
