type Prop = {
    label?: string,
}

function Spinner({ label = "Rolling the boulder…" }: Prop) {
    return (
        <div className="flex flex-col items-center gap-4" role="status">
            <div className="relative h-16 w-12 flex items-end justify-center">
                <div className="size-9 rounded-full bg-peach animate-bob origin-bottom shadow-[inset_-4px_-4px_0_rgba(0,0,0,0.08)]" />
                <div className="absolute -bottom-1 h-1.5 w-8 rounded-full bg-ink/10 animate-[fade_0.9s_ease-in-out_infinite_alternate]" />
            </div>
            <p className="text-sm text-muted">{label}</p>
        </div>
    );
}

export default Spinner;
