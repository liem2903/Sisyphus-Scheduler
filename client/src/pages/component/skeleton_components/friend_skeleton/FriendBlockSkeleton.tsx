export default function FriendBlockSkeleton({ delay = 0 }: { delay?: number }) {
    return (
        <div className="h-[68px] flex items-center gap-3 px-3 rounded-2xl border border-line animate-pulse" style={{ animationDelay: `${delay}ms` }}>
            <div className="size-10 rounded-2xl bg-line" />
            <div className="flex-1 space-y-2">
                <div className="h-3 w-24 rounded-full bg-line" />
                <div className="h-2.5 w-16 rounded-full bg-paper" />
            </div>
        </div>
    )
}
