import React, { useState } from 'react';
import ContactCard from './ContactCard';
import { api } from '../../../interceptor/interceptor';
import axios from 'axios';
import type { busyDates } from '../../../types/types';

type prop = {
    last_seen: string,
    id: string,
    changed_name: string,
    status: string,
    openCalendar: React.Dispatch<React.SetStateAction<boolean>>,
    setBusyDates: React.Dispatch<React.SetStateAction<busyDates[]>>,
    startWeek: string,
    endWeek: string,
    setCalendarId: React.Dispatch<React.SetStateAction<string>>,
    trash: boolean,
    openUnfriend: React.Dispatch<React.SetStateAction<boolean>>,
    setUnfriendId: React.Dispatch<React.SetStateAction<string>>,
    setDeletedFriendName: React.Dispatch<React.SetStateAction<string>>,
}


function FriendBlock({setDeletedFriendName, setUnfriendId, last_seen, id, changed_name, status, openCalendar, setBusyDates, startWeek, endWeek, setCalendarId, trash, openUnfriend}: prop) {
    const [ flipped, flipOver ] = useState(false);
    const [ newName, setNewName] = useState("");
    const [ placeHolderName, setPlaceholderName ] = useState(changed_name);
    const [ successfulChange, showSuccessfulChange ] = useState(false);
    const [ errorMessage, setErrorMessage ] = useState("");
    const [ successMessage, setSuccessMessage ] = useState("");
    const [ cantFlip, lockFlip ] = useState(false);
    const [ lastSeenState, changeLastSeen ] = useState(last_seen);
    const [ statusState, changeStatus ] = useState(status);
    const [ calendarError, setCalendarError ] = useState("");

    const handleEnter = async (e: React.KeyboardEvent<HTMLInputElement>, id: string) => {
        if (e.key === "Enter") {
            e.preventDefault();

            try {
                lockFlip(true);

                await api.patch('friend/change-friend-name', {id: id, name: newName}, {withCredentials: true});
                setPlaceholderName(newName);
                setNewName("");
                setErrorMessage("");
                showSuccessfulChange(true);
                setSuccessMessage("Renamed!");

                const duration = await api.get(`/friend/get-last-seen`, {params: { name: newName }, withCredentials: true});
                let new_seen = ""
                
                if (duration.data.data.last_seen == "Untracked") {
                    new_seen = `${duration.data.data.last_seen}`;
                } else if (parseInt(duration.data.data.last_seen) > 1) {
                    new_seen = `${duration.data.data.last_seen} days ago`;
                } else {
                    new_seen = `${duration.data.data.last_seen} day ago`;
                }

                changeLastSeen(new_seen);
                changeStatus(duration.data.data.status);

                lockFlip(false);
            } catch (err: any) {
                setErrorMessage(err.response.data.error);
                showSuccessfulChange(false);
            }
        }
    }

    const handleOpenCalendar = async () => {
        setCalendarError("");

        try {
            const taken_slots = await api.get(`/friend/get-availabilities`, {params: {friend_id: id, start_date: startWeek, end_date: endWeek}, withCredentials: true});
            setCalendarId(id);

            const events = taken_slots.data.data.map((b: busyDates) => ({
                start: b.start,
                end: b.end,
                display: "background",
                backgroundColor: "rgba(212, 82, 106, 0.22)",
                overlap: false,
            }));

            setBusyDates(events);
            openCalendar(true);
        } catch (err) {
            // e.g. the friend's Google session expired: say so instead of doing nothing.
            setCalendarError((axios.isAxiosError(err) && err.response?.data?.error) || "Couldn't load their week. Try again.");
        }
    }

    const handleClick = () => {
        if (trash) {
            setUnfriendId(id);
            openUnfriend(true);
            setDeletedFriendName(placeHolderName);
        }
    }

    return (
        <ContactCard
            name={placeHolderName}
            lastSeen={lastSeenState}
            status={statusState}
            trash={trash}
            flipped={flipped}
            flipOver={flipOver}
            cantFlip={cantFlip}
            onOpenCalendar={() => handleOpenCalendar()}
            onRemove={() => handleClick()}
            renameValue={newName}
            onRenameChange={setNewName}
            onRenameKeyDown={(e) => handleEnter(e, id)}
            onRenameClick={() => {showSuccessfulChange(false); setErrorMessage(""); setSuccessMessage("")}}
            success={successfulChange}
            message={successfulChange ? successMessage : errorMessage}
            notice={calendarError}
        />
    )
}

export default FriendBlock;