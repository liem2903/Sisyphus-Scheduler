import { X } from "lucide-react";
import { api } from "../../../interceptor/interceptor";
import type { groupFriends } from "../../../types/types";
import { useState, useEffect } from 'react';
import { tintFor } from "../../../helpers/palette";

type Prop = {
    friend: groupFriends[],
    addFriend:  React.Dispatch<React.SetStateAction<groupFriends[]>>,
    groupName: string,
    openAddGroup: React.Dispatch<React.SetStateAction<boolean>>,
}

// I have to add myself to the friend as well.

function GroupLoadZone({friend, groupName, openAddGroup, addFriend}: Prop) {
    const [ button, disableButton ] = useState(true);

    const handleClick = async () => {
        try {
            await api.post('/friend/create-group', {groupName, friend}, {withCredentials: true});
            openAddGroup(false);
        } catch (err: any) {
            console.log(err.response?.data?.error ?? err.message)
        }
     }

    useEffect(() => {
        if (friend.length < 2 || groupName == "") disableButton(true); 
        else disableButton(false);
    }, [friend, groupName]);

    const handleDelete = (friend_id: string) => {       
        addFriend(friend.filter((e) => e.friend_id != friend_id));
    } 

    const needed = Math.max(0, 2 - friend.length);

    return (
        <div className="mt-3">
            <div className={["min-h-24 rounded-2xl bg-paper p-3", friend.length == 0 ? "flex items-center justify-center" : "flex flex-wrap content-start gap-2"].join(" ")}>
                {friend.length == 0 && <div className="text-sm text-muted">No one yet. Add at least two friends.</div>}
                {friend.map((groupMember) => {
                    const tint = tintFor(groupMember.friend_name);
                    return (
                        <div key={groupMember.friend_id} className={["flex items-center gap-1.5 rounded-full pl-3 pr-1 h-8 text-sm font-medium animate-pop", tint.soft, tint.text].join(" ")}>
                            <span className="max-w-32 truncate">{groupMember.friend_name}</span>
                            <button aria-label={`Remove ${groupMember.friend_name}`} className="size-6 rounded-full flex items-center justify-center hover:bg-white/70 transition cursor-pointer" onClick={() => {handleDelete(groupMember.friend_id)}}>
                                <X size={13} />
                            </button>
                        </div>
                    )
                })}
            </div>

            <button
                disabled={button}
                onClick={() => handleClick()}
                className={["mt-5 w-full h-12 rounded-full font-medium transition duration-200", button ? "bg-line text-muted cursor-default" : "bg-sage text-white hover:bg-sage-dark active:scale-[0.98] cursor-pointer"].join(" ")}
            >
                {button ? (groupName == "" ? "Give it a name" : `Add ${needed} more friend${needed == 1 ? "" : "s"}`) : "Create group"}
            </button>
        </div>
    )
}

export default GroupLoadZone;