import type React from "react";
import { CalendarDays, UserMinus } from "lucide-react";
import Avatar from "../global_components/Avatar";
import FlipButton from "./FlipButton";

type Prop = {
    name: string,
    lastSeen: string,
    status: string,
    group?: boolean,
    trash: boolean,
    flipped: boolean,
    flipOver: React.Dispatch<React.SetStateAction<boolean>>,
    cantFlip: boolean,
    onOpenCalendar: () => void,
    onRemove: () => void,
    renameValue: string,
    onRenameChange: (value: string) => void,
    onRenameKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void,
    onRenameClick: () => void,
    success: boolean,
    message: string,
    // Shown on the front in place of "Seen…", e.g. when their week can't be loaded.
    notice?: string,
}

function ContactCard({ name, lastSeen, status, group, trash, flipped, flipOver, cantFlip, onOpenCalendar, onRemove, renameValue, onRenameChange, onRenameKeyDown, onRenameClick, success, message, notice }: Prop) {
    const seen = lastSeen == "Untracked" ? "Not seen yet" : `Seen ${lastSeen}`;
    const face = "absolute inset-0 hide-back flex items-center gap-3 px-3 rounded-2xl border bg-card transition duration-200";

    return (
        <div className={["perspective-[1000px] animate-rise", trash ? "animate-wiggle" : ""].join(" ")} style={trash ? { animationDelay: `${(name.length % 5) * -60}ms` } : undefined}>
            <div className={["relative h-[68px] transform-3d transition-transform duration-500 ease-[cubic-bezier(0.3,1.3,0.5,1)]", flipped ? "rotate-y-180" : ""].join(" ")}>
                {/* Front */}
                <div
                    className={[face, "group", trash ? "border-berry/30 cursor-pointer hover:bg-berry-soft" : "border-line hover:border-ink/10 hover:shadow-[0_6px_18px_-10px_rgba(42,37,32,0.35)]"].join(" ")}
                    onClick={() => { if (trash) onRemove(); }}
                >
                    <Avatar name={name} status={status} group={group} />
                    <div className="min-w-0 flex-1">
                        <div className="font-medium truncate leading-tight">{name}</div>
                        {notice ?
                            <div role="alert" title={notice} className="text-[11px] leading-tight text-berry line-clamp-2 mt-0.5">{notice}</div> :
                            <div className="text-xs text-muted truncate mt-0.5">{group ? "Group · " : ""}{seen}</div>
                        }
                    </div>
                    {trash ?
                        <span className="flex items-center gap-1 text-xs font-medium text-berry">
                            <UserMinus size={16} />
                            <span className="hidden group-hover:inline">Remove</span>
                        </span> :
                        <div className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 transition">
                            <button
                                data-shot="availability"
                                title={group ? "See the group's week" : "See their week"}
                                onClick={onOpenCalendar}
                                className="size-8 rounded-full flex items-center justify-center text-muted hover:text-sage hover:bg-sage-soft transition cursor-pointer"
                            >
                                <CalendarDays size={17} />
                            </button>
                            <FlipButton flipped={flipped} flipOver={flipOver} cantFlip={cantFlip} />
                        </div>
                    }
                </div>

                {/* Back */}
                <div className={[face, "rotate-y-180 border-sage/30 bg-sage-soft/50"].join(" ")}>
                    <div className="min-w-0 flex-1">
                        <input
                            type="text"
                            placeholder={`Rename ${name}`}
                            value={renameValue}
                            tabIndex={flipped ? 0 : -1}
                            onClick={onRenameClick}
                            onChange={(e) => onRenameChange(e.target.value)}
                            onKeyDown={onRenameKeyDown}
                            className={["w-full h-9 rounded-xl bg-card border px-3 text-sm focus:outline-none focus:border-sage/60 transition", message && !success ? "border-berry/60" : success ? "border-sage/60" : "border-line"].join(" ")}
                        />
                        <div className={["text-[11px] mt-0.5 h-3.5 truncate", success ? "text-sage" : "text-berry"].join(" ")}>
                            {message || <span className="text-muted">Press Enter to save</span>}
                        </div>
                    </div>
                    <FlipButton flipped={flipped} flipOver={flipOver} cantFlip={cantFlip} />
                </div>
            </div>
        </div>
    );
}

export default ContactCard;
