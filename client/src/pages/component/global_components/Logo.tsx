type Prop = {
    size?: number,
    withWordmark?: boolean,
}

function Logo({ size = 32, withWordmark = true }: Prop) {
    return (
        <div className="logo flex items-center gap-2.5 select-none">
            <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
                <path d="M2 28 C 10 28, 18 16, 30 12 L 30 30 L 2 30 Z" fill="var(--color-sage)" />
                <g className="logo-boulder">
                    <circle cx="14" cy="14" r="7" fill="var(--color-peach)" />
                    <circle cx="11.8" cy="11.8" r="1.7" fill="#fff" opacity=".55" />
                </g>
            </svg>
            {withWordmark && (
                <span className="font-display text-xl font-bold tracking-tight">
                    sisyphus<span className="text-peach">.</span>
                </span>
            )}
        </div>
    );
}

export default Logo;
