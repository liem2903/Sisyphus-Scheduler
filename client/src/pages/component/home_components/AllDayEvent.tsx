import { type SetStateAction } from "react";
import { X } from "lucide-react";
import { tintFor } from "../../../helpers/palette";

type Prop = {
    eventName: string,
    eventId: string,
    deletePopup: React.Dispatch<SetStateAction<boolean>>,
    setDeletedEvent: React.Dispatch<React.SetStateAction<string>>,
    setAllDay: React.Dispatch<React.SetStateAction<boolean>>,
}

export default function AllDayEvent({eventName, eventId, deletePopup, setAllDay, setDeletedEvent}: Prop) {
    const handleClick = () => {
        setAllDay(true);
        setDeletedEvent(eventId);
        deletePopup(true);
    }

    const tint = tintFor(eventName);

    return (
        <button
            onClick={() => handleClick()}
            title="Remove event"
            className={["group max-w-full flex items-center gap-1.5 rounded-full pl-3 pr-2 py-1 text-sm font-medium bg-card border border-line transition duration-200 animate-pop cursor-pointer hover:border-berry/40 hover:bg-berry-soft"].join(" ")}
        >
            <span className={["size-2 rounded-full shrink-0 group-hover:bg-berry", tint.solid].join(" ")} />
            <span className="truncate">{eventName}</span>
            <X size={14} className="shrink-0 text-muted group-hover:text-berry group-hover:rotate-90 transition" />
        </button>
    )
}
