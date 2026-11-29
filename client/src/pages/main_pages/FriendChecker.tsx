import { api } from "../../interceptor/interceptor";
import AddFriendButton from "../component/home_components/AddFriendButton";
import FriendBlock from "../component/home_components/FriendBlock";
import RequestsButton from "../component/home_components/RequestsButton";
import React, { useEffect, useState } from 'react';
import { type friends, type friendRequest, type busyDates, type groupIds, type groupInfo, type usedGroupInfo } from "../../types/types";
import GroupButton from "../component/home_components/GroupButton";
import GroupBlock from "../component/home_components/GroupBlock";
import FriendCheckerSkeleton from "../component/skeleton_components/friend_skeleton/FriendCheckerSkeleton";
import UnfriendButton from "../component/home_components/UnfriendButton";

type Prop = {
    openCalendar: React.Dispatch<React.SetStateAction<boolean>>,
    openGroupCalendar: React.Dispatch<React.SetStateAction<boolean>>,
    setBusyDates: React.Dispatch<React.SetStateAction<busyDates[]>>,
    startWeek: string,
    endWeek: string,
    setCalendarId:  React.Dispatch<React.SetStateAction<string>>,
    openAddGroup: React.Dispatch<React.SetStateAction<boolean>>,
    setGroupCalendarId: React.Dispatch<React.SetStateAction<string[]>>,
    openAddFriends: React.Dispatch<React.SetStateAction<boolean>>,
    openUnfriend: React.Dispatch<React.SetStateAction<boolean>>,
    setUnfriendId: React.Dispatch<React.SetStateAction<string>>,
    friendlist: friends[],
    setFriendList: React.Dispatch<React.SetStateAction<friends[]>>,
    setGroupDelete: React.Dispatch<React.SetStateAction<boolean>>,
    setDeletedGroup: React.Dispatch<React.SetStateAction<string>>, 
    groups: usedGroupInfo[],
    setGroups: React.Dispatch<React.SetStateAction<usedGroupInfo[]>>,
    setDeletedFriendName: React.Dispatch<React.SetStateAction<string>>,
    setDeletedGroupName: React.Dispatch<React.SetStateAction<string>>,
}

function FriendChecker({setDeletedFriendName, friendlist, setFriendList, setUnfriendId, openCalendar, openGroupCalendar, setBusyDates, startWeek, endWeek, setCalendarId, openAddGroup, setGroupCalendarId, openAddFriends, openUnfriend, setGroupDelete, setDeletedGroup, groups, setGroups, setDeletedGroupName}: Prop) {
    const [ friendRequests, setFriendRequests ] = useState<friendRequest[]>([]);
    const [ loading, setLoading ] = useState<boolean>(false);
    const [ trash, setTrashMode ] = useState(false);

    useEffect(() => {
        setLoading(true);

        const getNotifications = async () => {             
            const requests = await api.get('/friend/get-friend-requests', {withCredentials: true});
            const data: friendRequest[] = requests.data.data;
            const friendRequests: friendRequest[] = []
            
            data.map(req => friendRequests.push(req));
            setFriendRequests(friendRequests);
        }

        const getFriends = async () => {
            const list = await api.get('/friend/get-friends', {withCredentials: true});
            setFriendList(list.data.data);
        }

        const getGroups = async () => {
            const data = await api.get('/group/get-group-ids', {withCredentials: true});
            const group_ids = data.data.data;

            const groups = await Promise.all(group_ids.map(async (group_id: groupIds) => {
                const data = await api.get('/group/get-group', {params: {group_id: group_id.group_id}, withCredentials: true});
                const group_data: groupInfo = data.data.data;

                const duration = (await api.get(`/friend/get-last-seen`, {params: { name: group_data.group_name }, withCredentials: true})).data.data;
                let new_seen = ""
                
                if (duration.last_seen == "Untracked") {
                    new_seen = `${duration.last_seen}`;
                } else if (parseInt(duration.last_seen) > 1) {
                    new_seen = `${duration.last_seen} days ago`;
                } else {
                    new_seen = `${duration.last_seen} day ago`;
                }

                return {
                    group_name: group_data.group_name,
                    user_ids: group_data.user_ids,
                    last_seen: new_seen,
                    status: duration.status,
                    id: group_id.group_id,
                };
            }));

            setGroups(groups);
        }
                
        Promise.all([getNotifications(), getFriends(), getGroups()]).then(() => {
            setLoading(false);
        });
    }, [])

    const formatSeen = (last_seen: string) => last_seen != "Untracked" ? (parseInt(last_seen) > 1 ? `${last_seen} days ago` : `${last_seen} day ago`) : last_seen;
    const isEmpty = friendlist.length == 0 && groups.length == 0;

    return <>
    {loading ? <FriendCheckerSkeleton/> :
    <aside className="w-full lg:w-80 xl:w-88 shrink-0 flex flex-col bg-card border border-line rounded-3xl shadow-[0_1px_2px_rgba(42,37,32,0.04)] max-h-[80dvh] lg:max-h-none lg:h-full overflow-hidden">
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <div className="flex items-baseline gap-2">
                <h2 className="font-display text-xl font-bold tracking-tight">Friends</h2>
                <span className="text-sm text-muted tabular-nums">{friendlist.length + groups.length}</span>
            </div>
            <RequestsButton friendRequests={friendRequests} setRequests={setFriendRequests} setFriendList={setFriendList}/>
        </div>

        <div className={["grid transition-all duration-300", trash ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"].join(" ")}>
            <div className="overflow-hidden">
                <div className="mx-4 mb-2 rounded-xl bg-berry-soft text-berry text-xs font-medium px-3 py-2">
                    Tap a friend or group to remove it.
                </div>
            </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto thin-scrollbar px-4 pb-4 flex flex-col gap-2">
            {isEmpty && (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4">
                    <div className="size-12 rounded-full bg-peach animate-bob mb-5" />
                    <p className="font-medium">It’s quiet up here</p>
                    <p className="text-sm text-muted mt-1">Share your friend code to start comparing calendars.</p>
                </div>
            )}
            {friendlist.length > 0 && <div className="text-[11px] font-semibold uppercase tracking-wider text-muted px-1 pt-1">People</div>}
            {friendlist.map((val) =>  <FriendBlock key={val.id} setDeletedFriendName={setDeletedFriendName} setUnfriendId={setUnfriendId} openUnfriend={openUnfriend} trash={trash} setCalendarId={setCalendarId} openCalendar={openCalendar} last_seen={formatSeen(val.last_seen)} id={val.id} changed_name={val.changed_name} status={val.status} setBusyDates={setBusyDates} startWeek={startWeek} endWeek={endWeek}/>)}
            {groups.length > 0 && <div className="text-[11px] font-semibold uppercase tracking-wider text-muted px-1 pt-3">Groups</div>}
            {groups.map((group) => <GroupBlock key={group.id} setDeletedGroupName={setDeletedGroupName} setGroupDelete={setGroupDelete} setDeletedGroup={setDeletedGroup} trash={trash} setGroupCalendarId={setGroupCalendarId} openGroupCalendar={openGroupCalendar} last_seen={group.last_seen} id={group.user_ids} changed_name={group.group_name} status={group.status} setBusyDates={setBusyDates} startWeek={startWeek} endWeek={endWeek} groupId={group.id}></GroupBlock>)}
        </div>

        <div className="flex items-center gap-2 border-t border-line px-4 py-3">
            <AddFriendButton openAddFriends={openAddFriends}/>
            <GroupButton openAddGroup={openAddGroup}/>
            <UnfriendButton setTrashMode={setTrashMode} trash={trash}/>
        </div>
    </aside> }
</>
}

export default FriendChecker;