import type { SetStateAction } from "react"
import type React from "react"
import { api } from "../../../interceptor/interceptor"
import type { friends } from "../../../types/types"
import { UserMinus } from "lucide-react"
import ConfirmDialog from "../global_components/ConfirmDialog"

type Prop = {
    openUnfriend: React.Dispatch<SetStateAction<boolean>>,
    unfriendId: string,
    setFriendList: React.Dispatch<SetStateAction<friends[]>>,
    friendlist: friends[],
    deletedFriendName: string,
}

export default function UnaddFriend({openUnfriend, unfriendId, setFriendList, friendlist, deletedFriendName}: Prop) {
    const handleClick = async () => {
        await api.delete(`/friend/unfriend-id/${unfriendId}`);
        setFriendList(friendlist.filter((unfriended) => unfriended.id != unfriendId));
        openUnfriend(false);
    }

    return (
        <ConfirmDialog
            icon={<UserMinus size={26} />}
            title={`Unfriend ${deletedFriendName}?`}
            message="You can always add them back with their code."
            confirmLabel="Unfriend"
            onConfirm={handleClick}
            onCancel={() => openUnfriend(false)}
        />
    )

}