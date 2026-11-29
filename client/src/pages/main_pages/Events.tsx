import { useState } from 'react';
import SearchBar from '../component/home_components/SearchBar';
import { api } from '../../interceptor/interceptor';
import type { AllDayEvents, EventType } from '../../types/types';
import { DateTime } from 'luxon';
import { Plus, Sparkles } from 'lucide-react';

type prop = {
    setAllDayEvents: React.Dispatch<React.SetStateAction<AllDayEvents[]>>,
    setEvents: React.Dispatch<React.SetStateAction<EventType[]>> 
}

function Events({setAllDayEvents, setEvents}: prop) {
    const [ value, setValue ] = useState("");
    const [ clicked, clickButton ] = useState(false);

    const handleClick = async () => {
        if (value == "") {
            clickButton(false);
            return
        }

        await api.post('/calendar/create-event', {value});
        await endActions();
    }

    const endActions = async () => {
        setValue("");
        clickButton(false);
        const res = await api.get('/calendar/getCalendar', {withCredentials: true});
        const CalendarData = res.data.data;
        const resEvents: EventType[] = []
        const allDayEvents: AllDayEvents[] = []
        
        CalendarData.map((data: any) => {
            const startDate = DateTime.fromISO(data.start.dateTime);
            const endDate = DateTime.fromISO(data.end.dateTime);

            const newEvent: EventType = {
                eventName: data.summary,
                timeStart: startDate.toFormat("h:mma"),
                duration: `${endDate.diff(startDate, 'hours').hours}`,     
                id: data.id,               
            }

            if (!parseInt(newEvent.duration)) {
                allDayEvents.push({eventName: data.summary, id: data.id})
            } else {
                resEvents.push(newEvent);
            }
        })
        
        setAllDayEvents(allDayEvents);
        setEvents(resEvents);
    }

    return (
        <div className={["group flex items-center gap-2 h-14 pl-5 pr-2 bg-card border rounded-full transition duration-200 shadow-[0_1px_2px_rgba(42,37,32,0.04)]", clicked ? "border-sage/40" : "border-line focus-within:border-sage/50 focus-within:shadow-[0_0_0_5px_rgba(74,124,89,0.10)]"].join(" ")}>
            <Sparkles size={18} className={["shrink-0 transition duration-300", clicked ? "text-sage animate-spin [animation-duration:1.6s]" : "text-peach group-focus-within:rotate-12 group-focus-within:scale-110"].join(" ")} />
            <SearchBar query={value} setQuery={setValue} value={value} setValue={setValue} clickButton={clickButton} setAllDayEvents={setAllDayEvents} setEvents={setEvents}></SearchBar>
            <button
                className={["shrink-0 h-10 flex items-center gap-1.5 rounded-full bg-sage text-white text-sm font-medium px-4 transition duration-200", clicked ? "opacity-70" : "hover:bg-sage-dark active:scale-95 cursor-pointer"].join(" ")}
                disabled={clicked}
                onClick={() => {clickButton(true); handleClick()}}
            >
                {clicked ? "Adding…" : <><Plus size={16} strokeWidth={2.5} /> <span className="hidden sm:inline">Add</span></>}
            </button>
        </div>
    )

}

export default Events;