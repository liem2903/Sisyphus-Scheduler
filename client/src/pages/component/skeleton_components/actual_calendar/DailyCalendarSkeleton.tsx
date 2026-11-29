export default function DailyCalendarSkeleton() {
    const rows = Array.from({length: 8}, (_, i) => i);
    return (
        <div className="flex-1 min-h-0 overflow-hidden">
            <div className="mx-5 lg:mx-6 mb-3 h-11 rounded-2xl bg-paper animate-pulse" />
            <div className="px-3 lg:px-4">
                {rows.map((i) => (
                    <div key={i} className="flex gap-3 min-h-16 border-t border-line/70 first:border-t-0">
                        <div className="w-14 lg:w-16 shrink-0 pt-3 flex justify-end">
                            <div className="h-2.5 w-9 rounded-full bg-line animate-pulse" />
                        </div>
                        <div className="flex-1 py-1.5">
                            {(i == 1 || i == 3 || i == 4) && (
                                <div className="h-13 rounded-2xl bg-paper animate-pulse" style={{ animationDelay: `${i * 120}ms` }} />
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
