type Prop = {
    setFocused: React.Dispatch<React.SetStateAction<boolean>>,
    focused: boolean,
    setExtend: React.Dispatch<React.SetStateAction<boolean>>,
    groupName: string,
    setGroupName: React.Dispatch<React.SetStateAction<string>>,
}

function GroupTitle({setFocused, setExtend, groupName, setGroupName}: Prop) {
    return (
        <input
            type="text"
            autoFocus
            onFocus={() => {setFocused(false); setExtend(false)}}
            value={groupName}
            onChange={(e) => setGroupName(e.currentTarget.value)}
            placeholder="e.g. Climbing crew"
            className="w-full h-11 rounded-2xl border border-line bg-card px-4 placeholder:text-muted/80 focus:outline-none focus:border-sage/50 focus:shadow-[0_0_0_4px_rgba(74,124,89,0.10)] transition"
        />
    )
}

export default GroupTitle;