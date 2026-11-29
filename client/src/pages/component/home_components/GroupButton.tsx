import { UsersRound } from "lucide-react";

type prop = {
    openAddGroup: React.Dispatch<React.SetStateAction<boolean>>
}

function GroupButton({openAddGroup}: prop) {
    return (
        <button
            data-shot="new-group"
            title="New group"
            onClick={() => openAddGroup(true)}
            className="group h-10 px-3.5 rounded-full border border-line text-sm font-medium flex items-center gap-1.5 hover:bg-paper active:scale-95 transition cursor-pointer"
        >
            <UsersRound size={16} className="text-muted transition group-hover:text-ink group-hover:scale-110" /> Group
        </button>
    )
}

export default GroupButton;
