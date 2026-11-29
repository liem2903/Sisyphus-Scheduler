// Friends and groups: requests, renaming, unfriending, search, groups and shared availability.
import { jest, describe, test, expect, beforeEach } from '@jest/globals';
import { makeRes, routeQueries, rows, queriesMatching, ilike } from './helpers.js';

const queryMock = jest.fn();
const redisGet = jest.fn();
const redisSet = jest.fn();
const axiosGet = jest.fn();
const axiosPost = jest.fn();

jest.unstable_mockModule('../../data.js', () => ({ default: { query: queryMock, on: jest.fn() } }));
jest.unstable_mockModule('../../redis.js', () => ({ redis: { get: redisGet, set: redisSet } }));
jest.unstable_mockModule('axios', () => ({ default: { get: axiosGet, post: axiosPost, delete: jest.fn() } }));

const {
    postFriendRequest,
    acceptFriendRequest,
    declineFriendRequest,
    changeFriendName,
    unfriend,
    getFriendFromName,
    createFriendGroup,
    getAvailabilities,
} = await import('../../controllers/friendController.js');
const { changeGroupName } = await import('../../controllers/groupController.js');

const ME = '11111111-1111-1111-1111-111111111111';
const THEM = '22222222-2222-2222-2222-222222222222';
const STRANGER = '33333333-3333-3333-3333-333333333333';
const asMe = (extra) => ({ user: { user_id: ME }, ...extra });
const statusOf = (res) => res.status.mock.calls[0]?.[0];

beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
    routeQueries(queryMock, []);
});

describe('Sending a friend request', () => {
    // isFriendedData doesn't exclude your own code; the INSERT then inserts nothing and
    // *returns* (not throws) an Error, which nothing reads, so the client is told it worked.
    test('sending a request to your own friend code is rejected', async () => {
        routeQueries(queryMock, [
            [/FROM public\.users WHERE friend_code/i, rows({ id: ME })],
            [/INSERT INTO public\.friend_requests/i, { rows: [], rowCount: 0 }],
        ]);
        const res = makeRes();

        await postFriendRequest(asMe({ body: { code: 'MY-OWN-CODE' } }), res);

        expect(statusOf(res)).toBe(400);
    });
});

describe('Answering a friend request', () => {
    const request = { id: 7, from_user: THEM, to_user: ME, status: 'Pending' };

    // The request id comes from the body and is never checked against the signed-in user, so
    // anyone can accept any pending request, or one that doesn't exist.
    test('accepting a request that is not addressed to you creates no friendship', async () => {
        routeQueries(queryMock, [
            [/friend_requests/i, { rows: [], rowCount: 0 }],
            [/SELECT name FROM public\.users/i, rows({ name: 'Someone' })],
        ]);
        const res = makeRes();

        await acceptFriendRequest(asMe({ body: { id: 7, from_user: THEM } }), res);

        expect(queriesMatching(queryMock, /INSERT INTO public\.friendships/i)).toHaveLength(0);
        expect(statusOf(res)).toBe(400);
    });

    // from_user is taken from the body, not from the request row, so accepting any request with
    // a different from_user befriends that person without their consent.
    test('the friendship is made with whoever actually sent the request, not the from_user in the body', async () => {
        routeQueries(queryMock, [
            [/friend_requests/i, rows(request)],
            [/SELECT name FROM public\.users/i, rows({ name: 'Someone' })],
        ]);
        const res = makeRes();

        await acceptFriendRequest(asMe({ body: { id: 7, from_user: STRANGER } }), res);

        const inserts = queriesMatching(queryMock, /INSERT INTO public\.friendships/i);
        expect(inserts.flatMap(([, params]) => params)).not.toContain(STRANGER);
    });

    // setFriendRequestBusiness doesn't await the update and catches everything, so the API
    // reports success even when nothing was written.
    test('accepting reports failure when the database is down', async () => {
        queryMock.mockRejectedValue(new Error('connection terminated'));
        const res = makeRes();

        await acceptFriendRequest(asMe({ body: { id: 7, from_user: THEM } }), res);

        expect(statusOf(res)).toBe(400);
    });

    test('declining a request that is not addressed to you is rejected', async () => {
        routeQueries(queryMock, [[/friend_requests/i, { rows: [], rowCount: 0 }]]);
        const res = makeRes();

        await declineFriendRequest(asMe({ body: { id: 7 } }), res);

        expect(statusOf(res)).toBe(400);
    });
});

describe('Renaming a friend', () => {
    test('a blank nickname is rejected', async () => {
        const res = makeRes();

        await changeFriendName(asMe({ body: { id: THEM, name: '   ' } }), res);

        expect(statusOf(res)).toBe(400);
    });

    // The UPDATE's row count is ignored, so renaming someone who isn't your friend "succeeds".
    test('renaming someone who is not your friend is rejected', async () => {
        routeQueries(queryMock, [[/UPDATE public\.friendships/i, { rows: [], rowCount: 0 }]]);
        const res = makeRes();

        await changeFriendName(asMe({ body: { id: STRANGER, name: 'bob' } }), res);

        expect(statusOf(res)).toBe(400);
    });
});

describe('Unfriending', () => {
    // unfriendBusiness `return err`s instead of throwing, so the controller always says 200.
    test('reports failure when the database is down', async () => {
        queryMock.mockRejectedValue(new Error('connection terminated'));
        const res = makeRes();

        await unfriend(asMe({ params: { unfriendId: THEM } }), res);

        expect(statusOf(res)).toBe(400);
    });

    // The ex-friend stays in your groups. Group availability checks isFriends for every member,
    // so the whole group's calendar then fails with "They are not friends".
    test('removes the ex-friend from your groups', async () => {
        routeQueries(queryMock, [[/./, { rows: [], rowCount: 1 }]]);
        const res = makeRes();

        await unfriend(asMe({ params: { unfriendId: THEM } }), res);

        expect(queriesMatching(queryMock, /DELETE FROM public\.group\b/i).length).toBeGreaterThan(0);
    });
});

describe('Searching friends by name', () => {
    // A fake friendships table that answers LIKE / ILIKE the way Postgres would.
    const myFriends = [
        { friend_name: 'alice', friend_id: THEM },
        { friend_name: 'bob', friend_id: STRANGER },
    ];
    beforeEach(() => {
        routeQueries(queryMock, [[/FROM public\.friendships/i, (sql, params) => {
            const term = params[1];
            const matched = /LIKE/i.test(sql)
                ? myFriends.filter((f) => ilike(f.friend_name, term))
                : myFriends.filter((f) => f.friend_name.toLowerCase() === String(term).toLowerCase());
            return rows(...matched);
        }]]);
    });

    // User input goes straight into ILIKE, so "%" is a wildcard: an exact search for "%"
    // matches every friend, and the add-to-group flow treats it as a real name.
    test('an exact search for "%" matches no one', async () => {
        const res = makeRes();

        await getFriendFromName(asMe({ query: { name: '%', exact: 'true' } }), res);

        expect(statusOf(res)).toBe(400);
    });

    test('a prefix search for "_" matches no one', async () => {
        const res = makeRes();

        await getFriendFromName(asMe({ query: { name: '_', exact: 'false' } }), res);

        expect(res.json.mock.calls[0][0].friends).toEqual([]);
    });
});

describe('Creating a group', () => {
    const notFriends = () => routeQueries(queryMock, [[/FROM public\.friendships/i, { rows: [], rowCount: 0 }]]);
    const allFriends = () => routeQueries(queryMock, [[/FROM public\.friendships/i, (sql, params) => rows({ user_id: ME, friend_id: params[1] })]]);

    // Members come straight from the request body and are never checked against your friends.
    test('a group cannot include someone who is not your friend', async () => {
        notFriends();
        const res = makeRes();

        await createFriendGroup(asMe({ body: { groupName: 'Climbing', friend: [{ friend_id: STRANGER, friend_name: 'x' }] } }), res);

        expect(queriesMatching(queryMock, /INSERT INTO public\.group/i)).toHaveLength(0);
        expect(statusOf(res)).toBe(400);
    });

    // Groups exist only as member rows, so an empty group is never stored but the API says 200.
    test('a group with no members is rejected', async () => {
        allFriends();
        const res = makeRes();

        await createFriendGroup(asMe({ body: { groupName: 'Climbing', friend: [] } }), res);

        expect(statusOf(res)).toBe(400);
    });

    test('a group with a blank name is rejected', async () => {
        allFriends();
        const res = makeRes();

        await createFriendGroup(asMe({ body: { groupName: '  ', friend: [{ friend_id: THEM, friend_name: 'alice' }] } }), res);

        expect(statusOf(res)).toBe(400);
    });
});

describe('Renaming a group', () => {
    test('a blank group name is rejected', async () => {
        routeQueries(queryMock, [[/UPDATE public\.group/i, { rows: [], rowCount: 1 }]]);
        const res = makeRes();

        await changeGroupName(asMe({ body: { id: 'group-1', name: '' } }), res);

        expect(statusOf(res)).toBe(400);
    });
});

describe('Shared availability', () => {
    // Every failure inside getAvailabilitiesBusiness is rethrown as "They are not friends",
    // so a friend whose Google session isn't cached is told you aren't friends.
    test('a friend whose calendar cannot be read is not reported as "not friends"', async () => {
        routeQueries(queryMock, [[/FROM public\.friendships/i, rows({ user_id: ME, friend_id: THEM })]]);
        redisGet.mockResolvedValue(null);
        const res = makeRes();

        await getAvailabilities({
            user: { user_id: ME },
            access_token: 'my-google-token',
            query: { friend_id: THEM, start_date: '2026-12-01T00:00:00Z', end_date: '2026-12-08T00:00:00Z' },
        }, res);

        expect(statusOf(res)).toBe(400);
        expect(res.json.mock.calls[0][0].error).not.toBe('They are not friends');
    });
});
