// redis.js writes "foo" to Upstash as soon as it is imported, so every server start,
// and every test that imports any controller, makes a network call to production Redis.
import { jest, test, expect } from '@jest/globals';

const set = jest.fn();
const get = jest.fn();

jest.unstable_mockModule('@upstash/redis', () => ({
    Redis: { fromEnv: jest.fn(() => ({ get, set })) },
}));

test('importing the Redis client has no side effects', async () => {
    await import('../../redis.js');

    expect(set).not.toHaveBeenCalled();
    expect(get).not.toHaveBeenCalled();
});
