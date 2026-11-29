import { Trash2 } from "lucide-react";
import { tintFor } from "../../../helpers/palette";

type Prop = {
    duration: string
    action: string,
    timeStart: string,
    deletePopup: React.Dispatch<React.SetStateAction<boolean>>,
    id: string,
    setDeletedEvent: React.Dispatch<React.SetStateAction<string>>,
    setAllDay: React.Dispatch<React.SetStateAction<boolean>>,
}

function formatDuration(duration: string) {
    const hours = Number(duration);
    if (!hours) return "All day";
    if (hours < 1) return `${Math.round(hours * 60)} min`;
    return `${+hours.toFixed(1)} ${hours == 1 ? "hr" : "hrs"}`;
}

function Event ({action, duration, timeStart, deletePopup, id, setDeletedEvent, setAllDay}: Prop) {
    const handleClick = () => {
        setAllDay(false);
        setDeletedEvent(id);
        deletePopup(true);
    }

    const tint = tintFor(action);

    return (
        <button
            data-shot="event"
            onClick={() => handleClick()}
            className={["group relative w-full flex items-center gap-3 rounded-2xl pl-2 pr-3 py-2.5 text-left transition duration-200 animate-pop cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_6px_16px_-8px_rgba(42,37,32,0.35)] hover:bg-berry-soft", tint.soft].join(" ")}
        >
            <span className={["w-1.5 self-stretch rounded-full transition group-hover:bg-berry", tint.solid].join(" ")} />
            <div className="min-w-0 flex-1">
                <div className="font-medium truncate">{action}</div>
                <div className="text-xs text-muted">
                    {parseInt(timeStart) ? timeStart.toLowerCase() : "Today"} · {formatDuration(duration)}
                </div>
            </div>
            <span className="flex items-center gap-1 text-xs font-medium text-berry opacity-0 translate-x-1 transition group-hover:opacity-100 group-hover:translate-x-0">
                <Trash2 size={15} /> <span className="hidden sm:inline">Remove</span>
            </span>
        </button>
    )
}

export default Event;
