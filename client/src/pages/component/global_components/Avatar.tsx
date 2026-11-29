import { UsersRound } from "lucide-react";
import { tintFor } from "../../../helpers/palette";

type Prop = {
    name: string,
    status?: string,
    group?: boolean,
}

const statusDot: Record<string, string> = {
    Green: "bg-emerald-400",
    Orange: "bg-amber-400",
    Red: "bg-rose-400",
};

function Avatar({ name, status, group }: Prop) {
    const tint = tintFor(name);

    return (
        <div className="relative shrink-0">
            <div className={["size-10 rounded-2xl flex items-center justify-center font-display font-semibold text-base", tint.soft, tint.text].join(" ")}>
                {group ? <UsersRound size={18} /> : (name.trim()[0] ?? "?").toUpperCase()}
            </div>
            {status && statusDot[status] && (
                <span className={["absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full ring-[2.5px] ring-card", statusDot[status]].join(" ")} />
            )}
        </div>
    );
}

export default Avatar;
