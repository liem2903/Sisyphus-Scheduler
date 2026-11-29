import FriendBlockSkeleton from "./FriendBlockSkeleton";

export default function FriendCheckerSkeleton() {
    return (
        <aside className="w-full lg:w-80 xl:w-88 shrink-0 flex flex-col bg-card border border-line rounded-3xl lg:h-full overflow-hidden">
            <div className="flex items-center justify-between px-5 pt-5 pb-3">
                <h2 className="font-display text-xl font-bold tracking-tight">Friends</h2>
                <div className="size-10 rounded-full bg-paper animate-pulse" />
            </div>
            <div className="flex-1 px-4 pb-4 flex flex-col gap-2">
                {[0, 1, 2, 3].map((i) => <FriendBlockSkeleton key={i} delay={i * 120} />)}
            </div>
            <div className="flex items-center gap-2 border-t border-line px-4 py-3">
                <div className="flex-1 h-10 rounded-full bg-sage-soft animate-pulse" />
                <div className="w-20 h-10 rounded-full bg-paper animate-pulse" />
                <div className="size-10 rounded-full bg-paper animate-pulse" />
            </div>
        </aside>
    )
}
