type Prop = {
    flipOver: React.Dispatch<React.SetStateAction<boolean>>,
    flipped: boolean,
    cantFlip: boolean,
}

import { Pencil, Undo2 } from "lucide-react"

function FlipButton({flipOver, flipped, cantFlip}: Prop) {
    return (
        <button
            disabled={cantFlip}
            title={flipped ? "Back" : "Rename"}
            className="size-8 shrink-0 rounded-full flex items-center justify-center text-muted hover:text-ink hover:bg-paper transition cursor-pointer disabled:opacity-40"
            onClick={(e) => { e.stopPropagation(); flipOver(!flipped); }}
        >
            {flipped ? <Undo2 size={16} /> : <Pencil size={15} />}
        </button>
    )
}

export default FlipButton;
