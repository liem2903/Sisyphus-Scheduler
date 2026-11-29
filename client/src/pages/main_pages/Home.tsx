import Event from "../component/home_components/Event";
import { useEffect, useRef, useState } from 'react';
import { DateTime } from 'luxon';
import { api } from "../../interceptor/interceptor";
import Events from "./Events";
import FriendChecker from "./FriendChecker";
import Calendar from "../component/home_components/Calendar";
import Portal from "../component/global_components/Portal";
import type { AllDayEvents, busyDates, EventType, friends, usedGroupInfo } from "../../types/types";
import CreateGroup from "../component/home_components/CreateGroup";
import GroupCalendar from "../component/home_components/GroupCalendar";
import AddFriend from "../component/home_components/AddFriend";
import AllDayEvent from "../component/home_components/AllDayEvent";
import DailyCalendarSkeleton from "../component/skeleton_components/actual_calendar/DailyCalendarSkeleton";
import DeletePopup from "../component/home_components/DeletePopup";
import UnaddFriend from "../component/home_components/UnaddFriend";
import DeleteGroup from "../component/home_components/DeleteGroup";
import { ChevronLeft, ChevronRight } from "lucide-react";

const hours = ["1:00AM", "2:00AM", "3:00AM", "4:00AM", "5:00AM", "6:00AM", "7:00AM", "8:00AM", "9:00AM", "10:00AM", "11:00AM", "12:00PM","1:00PM","2:00PM","3:00PM","4:00PM","5:00PM","6:00PM","7:00PM","8:00PM","9:00PM","10:00PM","11:00PM","12:00AM"];


// Fix the view point issues. Consistent across - learn about this. 
function Home () {
    const [ events, setEvents ] = useState<EventType[]>([]);
    const [ allDayEvents, setAllDayEvents ] = useState<AllDayEvents[]>([]);
    const [ loading, setLoad ] = useState(false);
    const [ calendarView, openCalendar ] = useState(false);
    const [ groupCalendarView, openGroupCalendar ] = useState(false);
    const [ groupView, openAddGroup ] = useState(false);
    const [ addFriendsView, openAddFriends ] = useState(false);
    const [ busyDates, setBusyDates ] = useState<busyDates[]>([]);
    const [ startWeek, setStartWeek ] = useState("");
    const [ endWeek, setEndWeek ] = useState("");
    const [ calendarId, setCalendarId ] = useState("");
    const [ groupCalendarIds, setGroupCalendarIds ] = useState<string[]>([]);
    const [popup, deletePopup ] = useState(false);
    const [ deletedEvent, setDeletedEvent ] = useState("");
    const [ friendCode, getFriendCode ] = useState("");
    const [ isAllDay, setAllDay ] = useState(false);
    const [ unfriend, openUnfriend] = useState(false);
    const [ unfriendId, setUnfriendId] = useState("");
    const [ friendlist, setFriendList ] = useState<friends[]>([]);
    const [ deleteGroupId, setDeletedGroup ] = useState("");
    const [ openGroupDelete, setGroupDelete ] = useState(false);
    const [ groups, setGroups ] = useState<usedGroupInfo[]>([]);
    const [ deletedFriendName, setDeletedFriendName ] = useState("");
    const [ deletedGroupName, setDeletedGroupName ] = useState("");
    const [ timeMax, setTimeMax ] = useState <string | null>("");
    const [ timeMin, setTimeMin ] = useState<string | null>("");
    const [ viewingDate, setViewingDate ] = useState("");
    const [ today, setToday ] = useState<string | null>("");

    useEffect(() => {
        const getUserFriendCode = async () => {
            const code = await api.get(`/user/get-friend-code`);
            getFriendCode(code.data.data.friend_code);
        }

        getUserFriendCode();
    }, [])

    useEffect(() => {
        const getAccess = async () => {
            setLoad(true);

            if (timeMax == "" && timeMin == "") {
                return;
            }

            const res = await api.get('/calendar/getCalendar', {params: {time_min: timeMin, time_max: timeMax}});            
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
            setLoad(false);
        }

        getAccess();
    }, [timeMax, timeMin])

    useEffect(() => {
        const set_time = async () => {
            const time_zone = await api.get('/user/get-timezone');
            let time_zone_str = time_zone.data.data.time_zone
            const weekStart = DateTime.now().setZone(time_zone_str).startOf("week").toUTC().toISO();
            const weekEnd = DateTime.now().setZone(time_zone_str).endOf("week").toUTC().toISO();
        
            const localStartOfDay = DateTime.now()
            .setZone(time_zone_str)
            .startOf("day");

            const time_min = localStartOfDay.toUTC().toISO();
            const today = localStartOfDay.toUTC().toISO();

            const time_max = localStartOfDay.plus({ days: 1 }).toUTC().toISO();
            const viewing_date = localStartOfDay.toFormat("MM-dd-yyyy");

            setTimeMax(time_max);   
            setTimeMin(time_min);
            setViewingDate(viewing_date);
            setStartWeek(weekStart ?? "");
            setEndWeek(weekEnd ?? "");
            setToday(today);
        }

        set_time();
    }, [])

    const filterTime = (d: EventType, e: string) => {
        const timeStart = DateTime.fromFormat(e, "h:mma");
        const timeEnd = timeStart.plus({hours: 1})
        
        return timeStart <= DateTime.fromFormat(d.timeStart, "h:mma") && timeEnd > DateTime.fromFormat(d.timeStart, "h:mma"); 
    }

    const handleIncreaseDate = () => {
        const time_zone = DateTime.fromISO(timeMin ?? "").zoneName;
        const newTimeMin = DateTime.fromISO(timeMin ?? "").setZone(time_zone ?? "").plus({ days: 1 }).toUTC().toISO();
        const newTimeMax = DateTime.fromISO(timeMax ?? "").setZone(time_zone ?? "").plus({ days: 1 }).toUTC().toISO();
        const viewing_date = DateTime.fromISO(newTimeMin ?? "").setZone(time_zone ?? "").toFormat("MM-dd-yyyy");

        setTimeMin(newTimeMin);
        setTimeMax(newTimeMax);
        setViewingDate(viewing_date);
    }

    const handleDecreaseDate = () => {
        const time_zone = DateTime.fromISO(timeMin ?? "").zoneName;
        const newTimeMin = DateTime.fromISO(timeMin ?? "").setZone(time_zone ?? "").minus({ days: 1 }).toUTC().toISO();
        const newTimeMax = DateTime.fromISO(timeMax ?? "").setZone(time_zone ?? "").minus({ days: 1 }).toUTC().toISO();
        const viewing_date = DateTime.fromISO(newTimeMin ?? "").setZone(time_zone ?? "").toFormat("MM-dd-yyyy");

        setTimeMin(newTimeMin);
        setTimeMax(newTimeMax);
        setViewingDate(viewing_date);
    }

    const handleToday = () => {
        const time_zone = DateTime.fromISO(today ?? "").zoneName;
        const newTimeMin = DateTime.fromISO(today ?? "").setZone(time_zone ?? "").toUTC().toISO();
        const newTimeMax = DateTime.fromISO(today ?? "").setZone(time_zone ?? "").plus({ days: 1 }).toUTC().toISO();
        const viewing_date = DateTime.fromISO(newTimeMin ?? "").setZone(time_zone ?? "").toFormat("MM-dd-yyyy");

        setTimeMin(newTimeMin);
        setTimeMax(newTimeMax);
        setViewingDate(viewing_date);
    }

    const timelineRef = useRef<HTMLDivElement | null>(null);
    const viewingDay = viewingDate ? DateTime.fromFormat(viewingDate, "MM-dd-yyyy") : null;
    const isToday = timeMin != "" && timeMin == today;
    const currentHour = DateTime.now().startOf("hour").toFormat("h:mma");
    const total = events.length + allDayEvents.length;
    const summary = total == 0 ? "Nothing planned. Enjoy the downhill." : `${total} ${total == 1 ? "thing" : "things"} planned`;

    // Bring the useful part of the day into view instead of starting at 1am.
    useEffect(() => {
        if (loading) return;
        const container = timelineRef.current;
        if (!container) return;
        const starts = events.map((event) => DateTime.fromFormat(event.timeStart, "h:mma")).filter((d) => d.isValid).sort((x, y) => x.toMillis() - y.toMillis());
        const target = starts.length > 0 ? starts[0].startOf("hour").toFormat("h:mma") : (isToday ? currentHour : "8:00AM");
        const row = container.querySelector<HTMLElement>(`[data-hour="${target}"]`);
        if (row) container.scrollTo({ top: Math.max(row.offsetTop - 8, 0), behavior: "smooth" });
    // Only re-run when a day finishes loading, not on every event edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loading, viewingDate]);

    return (
    <>  
        <Portal open={calendarView}> 
            <Calendar calendarView={calendarView} openCalendar={openCalendar} busyDates={busyDates} calendarId={calendarId} startWeek={startWeek} endWeek={endWeek}/>
        </Portal>
        <Portal open={groupCalendarView}> 
            <GroupCalendar groupCalendarView={groupCalendarView} openGroupCalendar={openGroupCalendar} busyDates={busyDates} groupCalendarId={groupCalendarIds} startWeek={startWeek} endWeek={endWeek}/>
        </Portal>
        <Portal open={groupView}>
            <CreateGroup openAddGroup={openAddGroup}/>
        </Portal>
        <Portal open={addFriendsView}>
            <AddFriend openAddFriends={openAddFriends} code={friendCode}/>
        </Portal>
        <Portal open={popup}>
            <DeletePopup deletePopup={deletePopup} deletedEvent={deletedEvent} events={events} setEvents={setEvents} isAllDay={isAllDay} setAllDayEvents={setAllDayEvents} allDayEvents={allDayEvents}/>
        </Portal>
        <Portal open={unfriend}>
            <UnaddFriend openUnfriend={openUnfriend} unfriendId={unfriendId} setFriendList={setFriendList} friendlist={friendlist} deletedFriendName={deletedFriendName}/>
        </Portal>
        <Portal open={openGroupDelete}> 
            <DeleteGroup deleteGroupId={deleteGroupId} setGroupDelete={setGroupDelete} groups={groups} setGroups={setGroups} deletedGroupName={deletedGroupName}/>
        </Portal>

        <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
            <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 px-4 lg:px-8 pb-6 lg:h-full">
                <main className="flex-1 min-w-0 flex flex-col gap-4 lg:min-h-0">
                    <Events setAllDayEvents={setAllDayEvents} setEvents={setEvents}/>

                    <section className="flex flex-col h-[72dvh] lg:h-auto lg:flex-1 lg:min-h-0 bg-card border border-line rounded-3xl shadow-[0_1px_2px_rgba(42,37,32,0.04)] overflow-hidden">
                        <div className="flex items-center justify-between gap-3 px-5 lg:px-6 pt-5 pb-4">
                            <div key={viewingDate} className="min-w-0 animate-rise">
                                <div className="flex items-center gap-2">
                                    <h2 className="font-display text-2xl lg:text-3xl font-bold tracking-tight truncate">{viewingDay?.toFormat("cccc") ?? ""}</h2>
                                    {isToday && <span className="shrink-0 rounded-full bg-sun-soft text-[#9A7414] text-xs font-semibold px-2.5 py-1">Today</span>}
                                </div>
                                <p className="text-sm text-muted mt-0.5">
                                    {viewingDay?.toFormat("d LLLL yyyy") ?? ""}
                                    {!loading && <> · {summary}</>}
                                </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                                {!isToday && (
                                    <button
                                        onClick={handleToday}
                                        className="h-9 px-4 rounded-full border border-line text-sm font-medium transition hover:bg-paper active:scale-95 cursor-pointer animate-pop"
                                    >
                                        Today
                                    </button>
                                )}
                                <button aria-label="Previous day" onClick={() => handleDecreaseDate()} className="size-9 rounded-full flex items-center justify-center hover:bg-paper active:-translate-x-0.5 transition cursor-pointer">
                                    <ChevronLeft size={20} />
                                </button>
                                <button aria-label="Next day" onClick={() => handleIncreaseDate()} className="size-9 rounded-full flex items-center justify-center hover:bg-paper active:translate-x-0.5 transition cursor-pointer">
                                    <ChevronRight size={20} />
                                </button>
                            </div>
                        </div>

                        {loading == true ? <DailyCalendarSkeleton /> : <>
                            <div className="flex items-start gap-3 mx-5 lg:mx-6 mb-3 rounded-2xl bg-paper px-3 py-2.5">
                                <div className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-muted pt-1.5 w-14">All day</div>
                                <div className="flex-1 flex flex-wrap gap-1.5 max-h-20 overflow-y-auto no-scrollbar">
                                    {allDayEvents.length == 0 && <span className="text-sm text-muted/80 py-1">Nothing all-day</span>}
                                    {allDayEvents.map((event) => <AllDayEvent key={event.id} eventName={event.eventName} eventId={event.id} deletePopup={deletePopup} setDeletedEvent={setDeletedEvent} setAllDay={setAllDay}/>)}
                                </div>
                            </div>
                            <div ref={timelineRef} className="relative flex-1 min-h-0 overflow-y-auto thin-scrollbar px-3 lg:px-4 pb-4">
                                {hours.map((e) => {
                                    const isNow = isToday && e == currentHour;
                                    const slotEvents = events.filter(d => filterTime(d, e));
                                    return (
                                        <div key={e} data-hour={e} className="flex gap-3 min-h-16 border-t border-line/70 first:border-t-0">
                                            <div className={["w-14 lg:w-16 shrink-0 pt-2 text-right text-xs tabular-nums", isNow ? "text-sage font-semibold" : "text-muted"].join(" ")}>
                                                {isNow && <span className="inline-block size-1.5 rounded-full bg-sage mr-1.5 mb-px animate-pulse" />}
                                                {e.replace(":00", " ").toLowerCase()}
                                            </div>
                                            <div className={["flex-1 min-w-0 flex flex-col gap-1.5 py-1.5 rounded-xl", isNow ? "bg-sage-soft/40" : ""].join(" ")}>
                                                {slotEvents.map((event) => <Event key={event.id} action={event.eventName} duration={event.duration} timeStart={event.timeStart} deletePopup={deletePopup} id={event.id} setDeletedEvent={setDeletedEvent} setAllDay={setAllDay}/>)}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </>}
                    </section>
                </main>

                <FriendChecker setDeletedGroupName={setDeletedGroupName} setDeletedFriendName={setDeletedFriendName} setGroups={setGroups} groups={groups} setGroupDelete={setGroupDelete} setDeletedGroup={setDeletedGroup} setFriendList={setFriendList} friendlist={friendlist} setUnfriendId={setUnfriendId} openUnfriend={openUnfriend} openCalendar={openCalendar} openGroupCalendar={openGroupCalendar} setBusyDates={setBusyDates} startWeek={startWeek} endWeek={endWeek} setCalendarId={setCalendarId} setGroupCalendarId={setGroupCalendarIds} openAddGroup={openAddGroup} openAddFriends={openAddFriends}/>
            </div>
        </div>
    </>
     )
}

export default Home;
