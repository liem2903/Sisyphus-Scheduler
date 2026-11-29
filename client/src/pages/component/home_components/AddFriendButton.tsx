import { UserPlus } from 'lucide-react';

type Prop = {
    openAddFriends: React.Dispatch<React.SetStateAction<boolean>>
}

function AddFriendButton({openAddFriends}: Prop) {
    return (
        <button
            data-shot="add-friend"
            onClick={() => openAddFriends(true)}
            className="group flex-1 h-10 rounded-full bg-sage text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-sage-dark active:scale-95 transition cursor-pointer"
        >
            <UserPlus size={16} className="transition group-hover:-rotate-12 group-hover:scale-110" /> Add friend
        </button>
    )
}

export default AddFriendButton;
