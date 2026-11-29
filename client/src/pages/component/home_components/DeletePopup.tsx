import type { SetStateAction } from "react"
import { api } from "../../../interceptor/interceptor"
import type { AllDayEvents, EventType } from "../../../types/types";
import { CalendarX2 } from "lucide-react";
import ConfirmDialog from "../global_components/ConfirmDialog";

type Prop = {
    deletePopup: React.Dispatch<SetStateAction<boolean>>,
    deletedEvent: string,
    setEvents: React.Dispatch<SetStateAction<EventType[]>>,
    events: EventType[],
    isAllDay: boolean,
    setAllDayEvents: React.Dispatch<SetStateAction<AllDayEvents[]>>,
    allDayEvents: AllDayEvents[],
}

export default function DeletePopup({deletePopup, deletedEvent, setEvents, events, isAllDay, allDayEvents, setAllDayEvents}: Prop) {  
    const handleClick = async () => {
        await api.delete(`calendar/delete-event/${deletedEvent}`);

        if (!isAllDay) setEvents(events.filter(event => event.id !== deletedEvent));        
        else setAllDayEvents(allDayEvents.filter(event => event.id !== deletedEvent));

        deletePopup(false);
    }

    return (
        <ConfirmDialog
            icon={<CalendarX2 size={26} />}
            title="Remove this event?"
            message="This can’t be undone."
            confirmLabel="Remove"
            onConfirm={handleClick}
            onCancel={() => deletePopup(false)}
        />
    )

}