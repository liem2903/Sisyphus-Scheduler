import { useState } from "react";
import AddToGroup from "./AddToGroup";
import GroupLoadZone from "./GroupLoadZone";
import GroupTitle from "./GroupTitle";
import type { groupFriends } from "../../../types/types";
import Modal from "../global_components/Modal";

type prop = {
    openAddGroup: React.Dispatch<React.SetStateAction<boolean>>
}

function CreateGroup({openAddGroup}: prop) {
    const [ focused, setFocused ] = useState<boolean>(false);
    const [ extend, setExtend ] = useState<boolean>(false);
    const [ friend, addFriend ] = useState<groupFriends[]>([]);
    const [ groupName, setGroupName ] = useState("");

    return (
        <Modal onClose={() => openAddGroup(false)} onCardClick={() => setExtend(false)} title="New group" subtitle="Bundle a few friends and find a time that works for everyone.">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">Name</div>
            <GroupTitle setFocused={setFocused} focused={focused} setExtend={setExtend} groupName={groupName} setGroupName={setGroupName}/>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2 mt-5">Members</div>
            <AddToGroup setFocused={setFocused} focused={focused} extend={extend} setExtend={setExtend} addFriend={addFriend} friend={friend}/>
            <GroupLoadZone addFriend={addFriend} friend={friend} groupName={groupName} openAddGroup={openAddGroup}/>
        </Modal>
    )
}

export default CreateGroup;