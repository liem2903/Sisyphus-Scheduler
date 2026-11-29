
import {
    getFriendsData,
    postFriendRequestData,
    setFriendRequestData,
    getFriendRequestsData,
    createFriend,
    isFriendedData,
    changeFriendNameRepository,
    getChangedUserName,
    checkUniqueName,
    getLastSeen,
    isFriends,
    getBusyPeriods,
    getFriendFromNameData,
    getExactFriendFromName,
    checkGroupId,
    createFriendGroupData,
    unfriendRepository
} from '../data_access/friendRepository.js'
import { getUserName } from '../data_access/userRepository.js';
import { getGoogleAccess, GoogleSessionError } from './googleAccessBusiness.js';
import { DateTime } from 'luxon';
import crypto from 'crypto';

async function assertFriends(my_id, friend_id) {
    try {
        return await isFriends(my_id, friend_id);
    } catch (err) {
        throw new Error("They are not friends");
    }
}

// A friend's Google access, with an error that says whose calendar is the problem.
async function getFriendGoogleAccess(friend_id) {
    try {
        return await getGoogleAccess(friend_id);
    } catch (err) {
        if (err instanceof GoogleSessionError) {
            throw new Error("Couldn't read your friend's calendar: they need to sign in again");
        }
        throw err;
    }
}

export async function getFriendsBusiness(user_id, google_id, time_zone) {
    try {        
        const id = await getFriendsData(user_id);
        
        const friendNames = await Promise.all(id.map(async (user) => {
            return getFriendsHelper(user, google_id, time_zone, user_id);
        }));

        return friendNames;
    } catch (err) {
        console.log(err.message);
        throw new Error("Error in data-base");
    }
}

export async function getLastSeenBusiness(change_friend_name, google_id, time_zone) {
    let time_max = DateTime.now().setZone(time_zone).toISO();
    let last_seen = await getLastSeen(change_friend_name, google_id, time_max);    
    
    if (!last_seen.status) {
        return {
            last_seen: "Untracked",
            status: "Red"
        }
    }

    last_seen = get_date(last_seen);
    let status = get_status_code(last_seen);
    
    return {
        last_seen: last_seen.toString(),
        status
    }
}

export function get_date(last_seen) {
    let regex = /([0-9]{4})-([0-9]{2})-([0-9]{2})/
    let date = last_seen.start.toString().match(regex);
    let year = parseInt(date[1]);
    let month = parseInt(date[2].toString());
    let day = parseInt(date[3]);

    let date_time = DateTime.fromObject({day: day, year: year, month: month});
    return Math.floor(DateTime.now().diff(date_time).as('days'));
}

export function get_status_code(last_seen) {
    if (last_seen > 30) {
        return "Red";
    } else if (last_seen > 14) {
        return "Orange";
    } else {
        return "Green";
    }
}

async function getFriendsHelper(user, google_id, time_zone, user_id) {    
    let friends = await getUserName(user.friend_id);
    let change_friend_name = await getChangedUserName(user_id, user.friend_id);
    let time_max = DateTime.now().setZone(time_zone).toISO();

    let last_seen = await getLastSeen(change_friend_name, google_id, time_max);
    let regex = /([0-9]{4})-([0-9]{2})-([0-9]{2})/
    
    if (!last_seen.status) {
        return {
            name: friends.name,
            id: user.friend_id,
            changed_name: change_friend_name,
            last_seen: "Untracked",
            status: "Red"
        }
    }

    let date = last_seen.start.toString().match(regex);
    let year = parseInt(date[1]);
    let month = parseInt(date[2].toString());
    let day = parseInt(date[3]);

    let date_time = DateTime.fromObject({day: day, year: year, month: month});
    last_seen = Math.floor(DateTime.now().diff(date_time).as('days'));
    
    let status = get_status_code(last_seen);
    
    return {
        name: friends.name,
        id: user.friend_id,
        changed_name: change_friend_name,
        last_seen: last_seen.toString(),
        status
    }
}

export async function postFriendRequestBusiness(user_id, code) {
    let isFriended = await isFriendedData(user_id, code);

    if (isFriended.exists) {
        throw new Error(isFriended.message);
    }

    return postFriendRequestData(user_id, isFriended.friend_id);
}

// Answers a request addressed to current_user. The new friend is whoever sent the stored
// request, never a user named by the client.
export async function setFriendRequestBusiness(status, id, current_user) {
    const request = await setFriendRequestData(status, id, current_user);

    if (status !== "Accepted") return;

    const friend = request.from_user;
    const friend_name = await getUserName(friend);
    const user_name = await getUserName(current_user);

    if (!friend_name || !user_name) {
        throw new Error("User not found");
    }

    await createFriend(friend, current_user, friend_name.name);
    await createFriend(current_user, friend, user_name.name);

    return {friend_name: friend_name.name};
}

export async function getFriendRequestsBusiness(user_id) {
    try {
        let friendRequests = await getFriendRequestsData(user_id);
        let final_requests = await Promise.all(friendRequests.map( async (value) => {
            let userName = (await getUserName(value.from_user)).name;

            return {
                from_user: value.from_user,
                to_user: value.to_user,
                status: value.status,
                id: value.id,
                requester_name: userName
            }
        }));

        return final_requests;
    } catch (err) {
        throw new Error("Error in data-base");
    }
}

export async function changeFriendNameBusiness(user_id, id, name) {
    const clean = typeof name === 'string' ? name.trim().toLowerCase() : '';

    if (!clean) {
        throw new Error("Name cannot be empty");
    }

    if (!(await checkUniqueName(user_id, clean, id))) {  
        throw new Error("A friend already has this name");
    }

    return changeFriendNameRepository(user_id, id, clean);
}

export async function getAvailabilitiesBusiness(my_id, my_google_id, friend_id, start_date, end_date) {
    await assertFriends(my_id, friend_id);

    const { access_token, time_zone } = await getFriendGoogleAccess(friend_id);

    let friends_busy = await getBusyPeriods(access_token, time_zone, start_date, end_date); 
    let my_busy = await getBusyPeriods(my_google_id, time_zone, start_date, end_date);

    return [...friends_busy, ...my_busy];
}

// One list of busy periods per friend, then the caller's own.
export async function getGroupAvailabilitiesBusiness(my_id, my_google_id, friend_ids, start_date, end_date, own_time_zone) {
    // Check every friendship before touching anyone's calendar token.
    await Promise.all(friend_ids.map((friend_id) => assertFriends(my_id, friend_id)));

    let my_busy = await getBusyPeriods(my_google_id, own_time_zone, start_date, end_date);

    let friends_busy = await Promise.all(friend_ids.map(async (friend_id) => {
        const { access_token, time_zone } = await getFriendGoogleAccess(friend_id);
        return getBusyPeriods(access_token, time_zone, start_date, end_date); 
    }));

    return [...friends_busy, my_busy];
}

export async function getFriendFromNameBusiness(my_id, name, exact) {   
    if (!exact) {
        return await getFriendFromNameData(my_id, name);
    } else {
        let data = await getExactFriendFromName(my_id, name);

        if (data.status) return data.data;
        else throw new Error("User does not exist")
    }  
}

// Members are checked against the owner's friends, and their names come from the friendship.
export async function createFriendGroupBusiness(groupName, friends, myId) {    
    const name = typeof groupName === 'string' ? groupName.trim() : '';

    if (!name) {
        throw new Error("Group name cannot be empty");
    }

    if (!Array.isArray(friends) || friends.length === 0) {
        throw new Error("A group needs at least one friend");
    }

    const unique = [...new Map(friends.map((friend) => [friend.friend_id, friend])).values()];

    const members = await Promise.all(unique.map(async (friend) => {
        const [friendship] = await assertFriends(myId, friend.friend_id);
        return { friend_id: friend.friend_id, friend_name: friendship.friend_name ?? friend.friend_name };
    }));

    let groupId = crypto.randomUUID();

    while (!await checkGroupId(groupId)) {
        groupId = crypto.randomUUID();
    }

    await createFriendGroupData(name, members, myId, groupId);
}

export async function unfriendBusiness(id, unfriend_id) {
    return await unfriendRepository(id, unfriend_id);
}
