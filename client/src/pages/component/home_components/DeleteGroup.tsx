import type React from "react"
import { api } from "../../../interceptor/interceptor"
import type { usedGroupInfo } from "../../../types/types";
import { UsersRound } from "lucide-react";
import ConfirmDialog from "../global_components/ConfirmDialog";

type Prop = {
    setGroupDelete: React.Dispatch<React.SetStateAction<boolean>>,
    deleteGroupId: string,
    groups: usedGroupInfo[],
    setGroups: React.Dispatch<React.SetStateAction<usedGroupInfo[]>>,
    deletedGroupName: string,
}


export default function DeleteGroup({deletedGroupName, setGroupDelete, deleteGroupId, groups, setGroups}: Prop) {
    const handleClick = async () => {
        await api.delete(`/group/delete-group/${deleteGroupId}`, {withCredentials: true});
        setGroups(groups.filter((group) => group.id != deleteGroupId));
        setGroupDelete(false);
    }

    return (
        <ConfirmDialog
            icon={<UsersRound size={26} />}
            title={`Delete ${deletedGroupName}?`}
            message="This can’t be undone."
            confirmLabel="Delete group"
            onConfirm={handleClick}
            onCancel={() => setGroupDelete(false)}
        />
    )

}