import type {friendRequest, friends} from '../../../types/types'

type prop = {
    friendRequests: friendRequest[],
    setRequests: React.Dispatch<React.SetStateAction<friendRequest[]>>,
    setFriendList: React.Dispatch<React.SetStateAction<friends[]>>,
}

import { Inbox, Check, X } from "lucide-react";
import Avatar from "../global_components/Avatar";
import React, { useState } from 'react';
import { api } from '../../../interceptor/interceptor';

// I want to be able to hover over my button and then my requests will pop up. I can accept and decline requests accordingly - but once my mouse LEAVES the div then the pop up disappears. No overlap.
function RequestsButton ({friendRequests, setRequests, setFriendList}: prop) { 
    const [ popUp, setPopup ] = useState(false);

    const handleAccept = async (req: friendRequest) => {
        await api.patch('/friend/accept-friend-request', {id: req.id},  {withCredentials: true});

        const tempReqList = friendRequests.filter((value) => value.id != req.id);

        setRequests(tempReqList);
        
        const list = await api.get('/friend/get-friends', {withCredentials: true});
        setFriendList(list.data.data); 
    }   

    const handleDecline = async (req: friendRequest) => {
        // Only drop it from the list once the server has recorded the decline.
        await api.patch('/friend/decline-friend-request', {id: req.id});

        const tempReqList = friendRequests.filter((value) => value.id != req.id);

        setRequests(tempReqList);
    }   

    const count = friendRequests.length;

    return (
        <div className="relative" onMouseEnter={() => setPopup(true)} onMouseLeave={() => setPopup(false)}>
            <button
                data-shot="requests"
                aria-label={`Friend requests (${count})`}
                onClick={() => setPopup(!popUp)}
                className={["relative size-10 rounded-full flex items-center justify-center transition cursor-pointer", popUp ? "bg-paper text-ink" : "text-muted hover:bg-paper hover:text-ink"].join(" ")}
            >
                <Inbox size={19} className={count > 0 ? "animate-[wiggle_0.25s_ease-in-out_6_alternate]" : ""} />
                {count > 0 && (
                    <span key={count} className="absolute top-1 right-0.5 min-w-4.5 h-4.5 px-1 rounded-full bg-berry text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-card animate-pop">
                        {count}
                    </span>
                )}
            </button>

            <div className={["absolute right-0 top-full pt-2 w-72 z-1005 origin-top-right transition duration-200", popUp ? "opacity-100 scale-100" : "opacity-0 scale-95 pointer-events-none"].join(" ")}>
                <div className="bg-card border border-line rounded-2xl shadow-[0_16px_40px_-12px_rgba(42,37,32,0.3)] p-2">
                    <div className="px-2 pt-1 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Requests</div>
                    <div className="max-h-64 overflow-y-auto thin-scrollbar flex flex-col gap-1">
                        {count != 0 ? friendRequests.map((requests) =>
                            <div key={requests.id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-paper transition">
                                <Avatar name={requests.requester_name} />
                                <div className="min-w-0 flex-1 text-sm font-medium truncate">{requests.requester_name}</div>
                                <button title="Decline" onClick={() => {handleDecline(requests)}} className="size-8 rounded-full flex items-center justify-center text-muted hover:text-berry hover:bg-berry-soft transition cursor-pointer">
                                    <X size={16} />
                                </button>
                                <button title="Accept" onClick={() => {handleAccept(requests)}} className="size-8 rounded-full flex items-center justify-center bg-sage-soft text-sage hover:bg-sage hover:text-white active:scale-90 transition cursor-pointer">
                                    <Check size={16} />
                                </button>
                            </div>) :
                            <div className="px-2 pb-3 pt-1 text-sm text-muted">No pending requests. All caught up!</div>}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default RequestsButton;
