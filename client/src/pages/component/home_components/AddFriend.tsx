import { Check, Copy, Send } from 'lucide-react';
import Modal from '../global_components/Modal';
import { useState, useEffect } from 'react';
import { api } from '../../../interceptor/interceptor';

type Prop = {
    openAddFriends: React.Dispatch<React.SetStateAction<boolean>>,
    code: string,
}

function AddFriend({openAddFriends, code}: Prop) {
    const [ friendCode, typeFriendCode ] = useState("");
    const [ error, setError ] = useState(false);
    const [ errorMessage, setErrorMessage ] = useState("");
    const [ successfulCopy, setCopySuccessful ] = useState(false);
    const [ sent, setSent ] = useState(false);

    useEffect(() => {
        if (friendCode.length > 8) {
            typeFriendCode(friendCode.slice(0, 8))
        } 
    }, [friendCode])

    const sendRequest = async () => {
        if (friendCode == "") return;

        try {
            await api.post(`/friend/post-friend-request`, {code: friendCode}, {withCredentials: true});
            setSent(true);
        } catch (err: any) {
            setErrorMessage(err.response.data.error);
            setError(true);
        }

        typeFriendCode("");
    }

    const handleKeyDown = async (e: any) => {
        if (e.key === "Enter") {
            e.preventDefault();
            await sendRequest();
        }
    }

    const copy = async () => {
        setTimeout(() => {
            setCopySuccessful(false)
        }, 1000);

        await navigator.clipboard.writeText(code);
        setCopySuccessful(true);
    }

    return (
        <Modal onClose={() => openAddFriends(false)} title="Add a friend" subtitle="Swap codes to see when you’re both free.">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">Your code</div>
            <div className="flex items-center gap-2 rounded-2xl border-2 border-dashed border-line bg-paper pl-4 pr-2 py-2">
                <div className="flex-1 font-display text-2xl font-bold tracking-[0.2em] select-text">{code || "········"}</div>
                <button
                    onClick={copy}
                    className={["h-9 px-3 rounded-full text-sm font-medium flex items-center gap-1.5 transition cursor-pointer active:scale-95", successfulCopy ? "bg-sage text-white" : "bg-card border border-line hover:border-ink/20"].join(" ")}
                >
                    {successfulCopy ? <><Check size={15} className="animate-pop" /> Copied</> : <><Copy size={15} /> Copy</>}
                </button>
            </div>

            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted mt-6 mb-2">Their code</div>
            <div className={["flex items-center gap-2 rounded-2xl border bg-card pl-4 pr-1.5 h-12 transition", error ? "border-berry/50" : "border-line focus-within:border-sage/50 focus-within:shadow-[0_0_0_4px_rgba(74,124,89,0.10)]"].join(" ")}>
                <input
                    type="search"
                    placeholder="8-character code"
                    autoFocus
                    className="flex-1 min-w-0 bg-transparent font-display tracking-[0.15em] placeholder:tracking-normal placeholder:font-sans placeholder:text-muted/80 focus:outline-none"
                    value={friendCode}
                    onClick={() => {setError(false); setErrorMessage(""); setSent(false)}}
                    onChange={(e) => {typeFriendCode(e.target.value); setSent(false); setError(false)}}
                    onKeyDown={handleKeyDown}
                />
                <button
                    aria-label="Send request"
                    onClick={sendRequest}
                    disabled={friendCode == ""}
                    className="size-9 rounded-full bg-sage text-white flex items-center justify-center transition hover:bg-sage-dark active:scale-90 disabled:opacity-30 cursor-pointer disabled:cursor-default"
                >
                    <Send size={15} className="-translate-x-px translate-y-px" />
                </button>
            </div>
            <div className="h-5 mt-2 text-sm">
                {error && <span className="text-berry">{errorMessage}</span>}
                {sent && !error && <span className="text-sage font-medium animate-rise inline-block">Request sent! Fingers crossed.</span>}
            </div>
        </Modal>
    )
}

export default AddFriend;