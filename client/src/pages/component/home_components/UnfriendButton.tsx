import { Check, Trash2 } from "lucide-react";

type Prop = {
    setTrashMode: React.Dispatch<React.SetStateAction<boolean>>,
    trash: boolean,
}

export default function UnfriendButton({setTrashMode, trash}: Prop) {
    return (
        <button
            data-shot="trash"
            title={trash ? "Done removing" : "Remove friends"}
            aria-pressed={trash}
            onClick={() => setTrashMode(!trash)}
            className={["size-10 shrink-0 rounded-full flex items-center justify-center transition cursor-pointer active:scale-90", trash ? "bg-berry text-white rotate-[360deg] duration-500" : "border border-line text-muted hover:text-berry hover:bg-berry-soft hover:border-berry-soft duration-200"].join(" ")}
        >
            {trash ? <Check size={17} /> : <Trash2 size={16} />}
        </button>
    )
}
