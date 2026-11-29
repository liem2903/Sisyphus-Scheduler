import React, { useState, useEffect, useRef } from 'react';
import { api } from '../../../interceptor/interceptor';
import type { groupFriends } from '../../../types/types';
import { Plus, Search } from 'lucide-react';

type Prop = {
    focused: boolean,
    setFocused: React.Dispatch<React.SetStateAction<boolean>>,
    extend: boolean,
    setExtend: React.Dispatch<React.SetStateAction<boolean>>,
    friend: groupFriends[],
    addFriend: React.Dispatch<React.SetStateAction<groupFriends[]>>
}

function AddToGroup({setFocused, focused, setExtend, extend, addFriend, friend}: Prop) {
    const [ friendName, setfriendName ] = useState("");
    const [ friendSuggestions, setSuggestions ] = useState<groupFriends[]>([])
    const [ chosenFriend, setChosenFriend ] = useState<groupFriends>();
    const [ errorMessage, setErrorMessage ] = useState("");

    const timer = useRef<number | undefined>(undefined);
    const input = useRef<HTMLInputElement | null>(null);
    const selectingFromInput = useRef<boolean>(false);

    const handleType = (name: string) => {
        clearTimeout(timer.current);

        timer.current = setTimeout(async () => {
            if (name == "") {
                setSuggestions([]);
                return
            } else {
                const data = await api.get('/friend/get-friend-from-name', {params: {name, exact: false}, withCredentials: true});
                const friends: groupFriends[] = data.data.friends;
                            
                setSuggestions(friends);
            }
        }, 250);
    }

    const handleKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>, name: string) => {
        if (e.key === "Enter") {
            if (chosenFriend != undefined && !friend.some((x) => x.friend_id == chosenFriend.friend_id)) {
                setfriendName("");
                setSuggestions([]);
                addFriend([...friend, chosenFriend]);
                setChosenFriend(undefined);
            } else {
                try {
                    const data = await api.get('/friend/get-friend-from-name', {params: {name, exact: true}, withCredentials: true});
                    const addedFriend: groupFriends = data.data.friends[0];

                    if (!friend.some((x) => x.friend_id == addedFriend.friend_id)) {
                        setfriendName("");
                        setSuggestions([]);
                        addFriend([...friend, addedFriend]);
                    } else {
                        setfriendName("");
                        setSuggestions([]);
                    }

                    setChosenFriend(undefined);
                } catch (err: any) {
                    setfriendName("");
                    setChosenFriend(undefined);                
                    setErrorMessage(err.response.data.error);
                }
            }
        }
    }

    useEffect(() => {
        if (selectingFromInput.current) {
            selectingFromInput.current = false;
            return;
        }

        if (friendName.length > 0) {
            setExtend(true);            
        } else {
            setExtend(false);
            setSuggestions([]);
        }

    }, [friendName]);

    return (
        <div className="relative">
            <div className={["flex items-center gap-2 h-11 rounded-2xl border bg-card px-3.5 transition", focused ? "border-sage/50 shadow-[0_0_0_4px_rgba(74,124,89,0.10)]" : "border-line"].join(" ")}>
                <Search size={16} className="text-muted shrink-0" />
                <input
                    ref={input}
                    type="text"
                    onClick={() => setErrorMessage("")}
                    onFocus={() => {setFocused(true); setErrorMessage("")}}
                    onBlur={() => setFocused(false)}
                    onKeyDown={(e) => {setErrorMessage(""); handleKeyDown(e, e.currentTarget.value)}}
                    value={friendName}
                    placeholder="Search your friends"
                    onChange={(e) => {setfriendName(e.currentTarget.value); handleType(e.currentTarget.value)}}
                    className="flex-1 min-w-0 bg-transparent placeholder:text-muted/80 focus:outline-none"
                />
            </div>

            {extend && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-10 bg-card border border-line rounded-2xl shadow-[0_16px_40px_-12px_rgba(42,37,32,0.3)] p-1.5 max-h-52 overflow-y-auto thin-scrollbar origin-top animate-pop">
                    {friendSuggestions.length > 0 && friendSuggestions.map((suggestions, index) =>
                        <button
                            key={suggestions.friend_id}
                            className={["w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm hover:bg-paper transition cursor-pointer", index == 0 ? "bg-paper" : ""].join(" ")}
                            onClick={() => {selectingFromInput.current = true; setfriendName(suggestions.friend_name); setExtend(false); setChosenFriend(suggestions); input.current?.focus()}}
                        >
                            <Plus size={15} className="text-sage" /> {suggestions.friend_name}
                        </button>
                    )}
                    {friendSuggestions.length == 0 && (
                        <button className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm text-muted hover:bg-paper transition cursor-pointer" onClick={() => {setExtend(false); input.current?.focus()}}>
                            <Search size={15} /> Press Enter to add “{friendName}”
                        </button>
                    )}
                </div>
            )}

            {errorMessage != "" && <div className="text-sm text-berry mt-1.5">{errorMessage}</div>}
        </div>
    )
}   

export default AddToGroup;