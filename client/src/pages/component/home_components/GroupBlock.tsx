import React, { useState } from 'react';
import ContactCard from './ContactCard';
import { api } from '../../../interceptor/interceptor';
import axios from 'axios';
import type { busyDates } from '../../../types/types';

type prop = {
    last_seen: string,
    id: string[],
    changed_name: string,
    status: string,
    openGroupCalendar: React.Dispatch<React.SetStateAction<boolean>>,
    setBusyDates: React.Dispatch<React.SetStateAction<busyDates[]>>,
    startWeek: string,
    endWeek: string,
    setGroupCalendarId: React.Dispatch<React.SetStateAction<string[]>>,
    groupId: string,
    trash: boolean,
    setGroupDelete: React.Dispatch<React.SetStateAction<boolean>>,
    setDeletedGroup: React.Dispatch<React.SetStateAction<string>>,
    setDeletedGroupName: React.Dispatch<React.SetStateAction<string>>,
}

function GroupBlock({setDeletedGroupName, last_seen, id, changed_name, status, openGroupCalendar, setBusyDates, startWeek, endWeek, setGroupCalendarId, groupId, trash, setGroupDelete, setDeletedGroup}: prop) {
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

    const handleEnter = async (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            e.preventDefault();

            try {
                lockFlip(true);
                // need to change this after. changing names - need to use guorp name
                await api.patch('/group/change-group-name', {id: groupId, name: newName}, {withCredentials: true});
                setPlaceholderName(newName);
                
                const duration = await api.get(`/friend/get-last-seen`, {params: { name: newName }, withCredentials: true});
                let new_seen = ""
                
                if (duration.data.data.last_seen == "Untracked") {
                    new_seen = `${duration.data.data.last_seen}`;
                } else if (parseInt(duration.data.data.last_seen) > 1) {
                    new_seen = `${duration.data.data.last_seen} days ago`;
                } else {
                    new_seen = `${duration.data.data.last_seen} day ago`;
                }

                setNewName("");
                setErrorMessage("");
                showSuccessfulChange(true);
                setSuccessMessage("Renamed!");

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
            const taken_slots = await api.get(`/friend/get-group-availabilities`, {params: {friend_ids: JSON.stringify(id), start_date: startWeek, end_date: endWeek}, withCredentials: true});
            const events = taken_slots.data.data.flatMap((b: busyDates[]) => (
                b.map((c: busyDates) => (
                    {
                        start: c.start, 
                        end: c.end,
                        display: "background",
                        backgroundColor: "rgba(212, 82, 106, 0.22)",
                        overlap: false,
                    }
                ))
            ));
            
            setBusyDates(events);
            setGroupCalendarId(id);
            openGroupCalendar(true);
        } catch (err) {
            // e.g. a member's Google session expired: say so instead of doing nothing.
            setCalendarError((axios.isAxiosError(err) && err.response?.data?.error) || "Couldn't load the group's week. Try again.");
        }
    }

    const handleClick = () => {
        if (trash) {
            setGroupDelete(true);
            setDeletedGroup(groupId);
            setDeletedGroupName(placeHolderName);
        } 
    }

    return (
        <ContactCard
            name={placeHolderName}
            lastSeen={lastSeenState}
            status={statusState}
            group
            trash={trash}
            flipped={flipped}
            flipOver={flipOver}
            cantFlip={cantFlip}
            onOpenCalendar={() => handleOpenCalendar()}
            onRemove={() => handleClick()}
            renameValue={newName}
            onRenameChange={setNewName}
            onRenameKeyDown={(e) => handleEnter(e)}
            onRenameClick={() => {showSuccessfulChange(false); setErrorMessage(""); setSuccessMessage("")}}
            success={successfulChange}
            message={successfulChange ? successMessage : errorMessage}
            notice={calendarError}
        />
    )
}

export default GroupBlock;