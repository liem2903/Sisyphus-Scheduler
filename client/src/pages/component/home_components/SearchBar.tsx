type Props = {
    query: string,
    setQuery: React.Dispatch<React.SetStateAction<string>>,
    setValue:  React.Dispatch<React.SetStateAction<string>>,
    clickButton: React.Dispatch<React.SetStateAction<boolean>>,
    value: string,
    setAllDayEvents: React.Dispatch<React.SetStateAction<AllDayEvents[]>>,
    setEvents: React.Dispatch<React.SetStateAction<EventType[]>>
}

import type { AllDayEvents, EventType } from "../../../types/types";
import { api } from "../../../interceptor/interceptor";
import { DateTime } from "luxon";

function SearchBar({query, setQuery, clickButton, setValue, value, setAllDayEvents, setEvents}: Props) {
    const handleClick = async (e: React.KeyboardEvent<HTMLInputElement>) => {
            if (e.key == "Enter") {
                if (value == "") {
                    clickButton(false);
                    return
                }

                clickButton(true);
                await api.post('/calendar/create-event', {value});
                await endActions();
            }                      
        }
    
        const endActions = async () => {
            setValue("");
            clickButton(false);            
            
            const res = await api.get('/calendar/getCalendar');
            const CalendarData = res.data.data;
            const resEvents: EventType[] = []
            const allDayEvents: AllDayEvents[] = []
            
            CalendarData.map((data: any) => {
                const startDate = DateTime.fromISO(data.start.dateTime);
                const endDate = DateTime.fromISO(data.end.dateTime);
    
                startDate.minute
    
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
        <input
            type="text"
            placeholder="Add something… try “Coffee with Sam at 3pm”"
            className="flex-1 min-w-0 h-full bg-transparent truncate text-[15px] placeholder:text-muted/80 focus:outline-none"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => handleClick(e)}
        />
    )

}

export default SearchBar;