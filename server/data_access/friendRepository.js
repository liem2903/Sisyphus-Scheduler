import dotenv from 'dotenv';
dotenv.config();
import pool from '../data.js';
import axios from 'axios';
import { DateTime } from 'luxon';

// User input in a LIKE pattern: make % and _ match themselves, not anything.
const escapeLike = (text) => String(text ?? '').replace(/[\\%_]/g, '\\$&');

export async function getFriendsData(user_id) {
    const data = await pool.query('SELECT friend_id FROM public.friendships WHERE user_id = $1', [user_id]);
    return data.rows;
}

export async function postFriendRequestData(user_id, friend_id) {
    const result = await pool.query(
        'INSERT INTO public.friend_requests (from_user, status, to_user) VALUES ($1, $2, $3)',
        [user_id, "Pending", friend_id]
    );

    if (result.rowCount === 0) {
        throw new Error("Code not valid");
    }
}

// Answers a pending request addressed to `to_user`, and returns it. Matching on the recipient
// means nobody can answer a request sent to someone else.
export async function setFriendRequestData(status, id, to_user) {
    const result = await pool.query(
        `UPDATE public.friend_requests SET status = $1 WHERE id = $2 AND to_user = $3 AND status = 'Pending' RETURNING from_user, to_user`,
        [status, id, to_user]
    );

    if (result.rowCount === 0) {
        throw new Error("Friend request not found");
    }

    return result.rows[0];
}

export async function getFriendRequestsData(user_id) {
    const data = await pool.query(`SELECT * FROM public.friend_requests WHERE to_user = $1 AND status = $2`, [user_id, "Pending"]);
    return data.rows;
}

export async function deleteFriendRequestData(id) {
    await pool.query(`DELETE FROM public.friend_requests WHERE id = $1`, [id]);
}

export async function createFriend(friend_id, id, friend_name) {
    await pool.query(`INSERT INTO public.friendships (user_id, friend_id, friend_name) VALUES ($1, $2, $3)`, [id, friend_id, friend_name]);
}

// Whether user_id may send a request to the owner of `code`. On success also returns their id.
export async function isFriendedData(user_id, code) {
    const target = await pool.query(`SELECT id FROM public.users WHERE friend_code = $1`, [code]);

    if (target.rowCount == 0) {
        return { exists: true, message: "Friend code does not exist." };
    }

    const friend_id = target.rows[0].id;

    if (friend_id === user_id) {
        return { exists: true, message: "That's your own friend code." };
    }

    const friendship = await pool.query(
        `SELECT 1 FROM public.friendships WHERE user_id = $1 AND friend_id = $2`, [user_id, friend_id]
    );

    if (friendship.rowCount > 0) {
        return { exists: true, message: "You're already friends." };
    }

    // A pending request in either direction: never open a second one.
    const pending = await pool.query(
        `SELECT from_user FROM public.friend_requests WHERE status = 'Pending' AND ((from_user = $1 AND to_user = $2) OR (from_user = $2 AND to_user = $1))`,
        [user_id, friend_id]
    );

    if (pending.rowCount > 0) {
        return {
            exists: true,
            message: pending.rows[0].from_user === user_id
                ? "Already sent."
                : "They've already sent you a request. Accept it instead."
        };
    }

    return { exists: false, friend_id };
}

export async function getChangedUserName(user_id, friend_id) {
    const data = await pool.query(`SELECT friend_name FROM friendships WHERE user_id = $1 AND friend_id = $2`, [user_id, friend_id]);
    return data.rows[0]?.friend_name;
}

export async function changeFriendNameRepository(user_id, id, name) {
    const result = await pool.query(`UPDATE public.friendships SET friend_name = $1 WHERE user_id = $2 AND friend_id = $3`, [name, user_id, id]);

    if (result.rowCount === 0) {
        throw new Error("Friend not found");
    }
}

// True when no *other* friend of user_id already has this name, ignoring case.
export async function checkUniqueName(user_id, name, friend_id) {
    const data = await pool.query(
        `SELECT 1 FROM public.friendships WHERE user_id = $1 AND LOWER(friend_name) = LOWER($2) AND friend_id <> $3`,
        [user_id, name, friend_id]
    );

    return data.rowCount === 0;
}

export async function getLastSeen(name, access_token, time_max) {
    try {
        // singleEvents expands recurring events and is required for orderBy=startTime.
        // Results come back oldest-first, so the most recent match is on the last page.
        const url = new URL("https://www.googleapis.com/calendar/v3/calendars/primary/events");
        url.searchParams.set("q", name.toLowerCase());
        url.searchParams.set("timeMax", time_max);
        url.searchParams.set("singleEvents", "true");
        url.searchParams.set("orderBy", "startTime");
        url.searchParams.set("maxResults", "2500");

        let event;
        let pageToken;

        do {
            if (pageToken) url.searchParams.set("pageToken", pageToken);

            const data = await axios.get(url.toString(), {
                headers: {
                    Authorization: `Bearer ${access_token}`
                },
            });

            const items = data.data.items ?? [];
            if (items.length > 0) event = items[items.length - 1];
            pageToken = data.data.nextPageToken;
        } while (pageToken);

        const startStr = event?.start?.dateTime ?? event?.start?.date;

        if (!startStr) {
            return {
                status: false
            }
        }

        return {status: true, start: startStr};
    } catch (err) {
        console.log(err.response?.status);
        console.log(err.response?.data);
        return { status: false };
    }
}

export async function isFriends(user_id, friend_id) {
    const id = await pool.query('SELECT * FROM public.friendships WHERE user_id = $1 AND friend_id = $2', [user_id, friend_id]);

    if (id.rowCount == 0) {
        throw new Error("They are not friends");
    }

    return id.rows;
}

export async function getBusyPeriods(access_token, time_zone, start_date, end_date) {
    try {
        let url = new URL('https://www.googleapis.com/calendar/v3/freeBusy');

        const body = {
            timeMin: start_date,
            timeMax: end_date, 
            items: [{ id: "primary" }],
        };

        let data = await axios.post(url.toString(), body, {
            headers: {
                Authorization: `Bearer ${access_token}`
            },
        });

        let new_dates = data.data.calendars.primary.busy;
        let actual_dates = []
       
        for (const { start, end } of new_dates) {
           actual_dates.push({start: DateTime.fromISO(start).setZone(time_zone), end: DateTime.fromISO(end).setZone(time_zone)});
        }

        return actual_dates;
    } catch (err) {
        console.log(err.message);
        throw new Error(err.response?.data?.error?.message || err.message);
    }
}

export async function getFriendFromNameData(my_id, name) {
    const data = await pool.query(
        'SELECT friend_name, friend_id FROM public.friendships WHERE user_id = $1 AND friend_name ILIKE $2',
        [my_id, `${escapeLike(name)}%`]
    );
    return data.rows;
}

export async function getExactFriendFromName(my_id, name) {
    const data = await pool.query(
        'SELECT friend_name, friend_id FROM public.friendships WHERE user_id = $1 AND friend_name ILIKE $2',
        [my_id, escapeLike(name)]
    );

    if (data.rowCount == 0) return {status: false}
    else return {status: true, data: data.rows}
}

export async function checkGroupId(groupId) {
    const data = await pool.query(`SELECT * FROM public.group WHERE group_id = $1`, [groupId]);

    if (data.rowCount == 0) return true;
    else return false;
}

// One statement for every member, so a group is created whole or not at all.
export async function createFriendGroupData(groupName, members, myId, groupId) {
    const values = [];
    const params = [];

    members.forEach(({ friend_name, friend_id }) => {
        const n = params.length;
        values.push(`($${n + 1}, $${n + 2}, $${n + 3}, $${n + 4}, $${n + 5})`);
        params.push(groupName, friend_name, friend_id, myId, groupId);
    });

    return pool.query(
        `INSERT INTO public.group (group_name, friend_name, friend_id, group_owner, group_id) VALUES ${values.join(', ')}`,
        params
    );
}

// Ends the friendship both ways, clears the requests between them, and takes each out of
// the other's groups (group availability requires every member to be a friend).
export async function unfriendRepository(id, friend_id) {
    try {
        await pool.query('DELETE FROM public.friendships WHERE (user_id = $1 AND friend_id = $2) OR (user_id = $2 AND friend_id = $1)', [id, friend_id]);
        await pool.query('DELETE FROM public.friend_requests WHERE (from_user = $1 AND to_user = $2) OR (from_user = $2 AND to_user = $1)', [id, friend_id]);
        await pool.query('DELETE FROM public.group WHERE (group_owner = $1 AND friend_id = $2) OR (group_owner = $2 AND friend_id = $1)', [id, friend_id]);
    } catch (err) {
        console.error(err.stack);
        throw new Error(err.message);
    }
}
