import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid' 
import timeGridPlugin from '@fullcalendar/timegrid'

import { useRef, useEffect, useState } from 'react';
import { DateTime } from 'luxon';

import type { busyDates } from '../../../types/types'
import { api } from '../../../interceptor/interceptor';
import Modal from '../global_components/Modal';

type Prop = {
    calendarView: boolean
    openCalendar: React.Dispatch<React.SetStateAction<boolean>>,
    busyDates: busyDates[],
    calendarId: string | string[],
    startWeek: string,
    endWeek: string,
}

export function Calendar({calendarView, openCalendar, busyDates, calendarId, startWeek, endWeek}: Prop) {
    const [ begin, setBeginWeek ] = useState("");
    const [ end, setEndWeek ] = useState("");
    const [ dates, setDates ] = useState<busyDates[]>([]);

    useEffect(() => {
    const get_dates = async () => {
        setBeginWeek(startWeek);
        setEndWeek(endWeek);
        setDates(busyDates);
    }

    get_dates();
}, [])

    const calendarRef = useRef<FullCalendar | null>(null);

    // The modal scales in, so re-measure once it has settled.
    useEffect(() => {
        const timer = setTimeout(() => calendarRef.current?.getApi().updateSize(), 360);
        return () => clearTimeout(timer);
    }, []);

    const handleBack = async () => {
        const new_start = DateTime.fromISO(begin).minus({days: 7}).toISO() ?? ""; 
        const new_end = DateTime.fromISO(end).minus({days: 7}).toISO() ?? "";

        setBeginWeek(new_start);
        setEndWeek(new_end)

        const taken_slots = await api.get(`/friend/get-availabilities`, {params: {friend_id: calendarId, start_date: new_start, end_date: new_end}, withCredentials: true});
                
        const events = taken_slots.data.data.map((b: busyDates) => ({
            start: b.start,
            end: b.end,
            display: "background",
            backgroundColor: "rgba(212, 82, 106, 0.22)",
            overlap: false,
        }));

        setDates(events);

        calendarRef.current?.getApi().prev();
    }

    const handleNext = async () => {
        const new_start = DateTime.fromISO(begin).plus({days: 7}).toISO() ?? ""; 
        const new_end = DateTime.fromISO(end).plus({days: 7}).toISO() ?? "";

        setBeginWeek(new_start);
        setEndWeek(new_end)
        
        const taken_slots = await api.get(`/friend/get-availabilities`, {params: {friend_id: calendarId, start_date: new_start, end_date: new_end}, withCredentials: true});
                
        const events = taken_slots.data.data.map((b: busyDates) => ({
            start: b.start,
            end: b.end,
            display: "background",
            backgroundColor: "rgba(212, 82, 106, 0.22)",
            overlap: false,
        }));

        setDates(events);
        calendarRef.current?.getApi().next();
    }

    return <>
        {calendarView && (
            <Modal onClose={() => openCalendar(false)} width="max-w-5xl" title="Their week" subtitle="Shaded blocks are busy. Everything else is fair game.">
                <div className="h-[min(62dvh,560px)]">
                    <FullCalendar headerToolbar={{left: "title", center: "", right: "myPrev,myNext"}} titleFormat={{month: "short", day: "numeric"}} firstDay={1} nowIndicator allDaySlot={false} scrollTime="08:00:00" customButtons={{myPrev: {icon: 'chevron-left', click: () => handleBack()}, myNext: {icon: 'chevron-right', click: () => handleNext()}}} ref={calendarRef} height="100%" plugins={[ dayGridPlugin, timeGridPlugin ]} initialView="timeGridWeek" events={dates}/>
                </div>
                <div className="mt-4 flex items-center gap-4 text-xs text-muted">
                    <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-berry/25" /> Busy</span>
                    <span className="flex items-center gap-1.5"><span className="size-3 rounded border border-line" /> Free</span>
                </div>
            </Modal>
        )}
    </>
}

export default Calendar;