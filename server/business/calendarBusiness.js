import Anthropic from '@anthropic-ai/sdk' 
import { DateTime } from 'luxon';
import dotenv from 'dotenv';
dotenv.config();

const client = new Anthropic();

import { getCalenderData, createEventData, deleteFriendRepository } from '../data_access/calendarRepository.js'

export async function getCalenderBusiness(access_token, time_min, time_max) {
    return await getCalenderData(access_token, time_min, time_max);
}

export async function createEventBusiness(access_token, prompt, time_zone) {
    try {
        const response = await client.messages.create({
            model: 'claude-sonnet-5-5',
            max_tokens: 500,
            messages: [
                {
                    role: 'user',
                    content: `Today is ${DateTime.now().setZone(time_zone).toISO()} and a ${DateTime.now().setZone(time_zone).weekdayLong}. Extract the date and time from this prompt: ${prompt}. Format the date as YYYY-MM-DD and the time as 24 hour time - giving me the start and end time. If there is a time do not give me an end date and set it to null. If there is no end time, just give the start time and make the end time 2 hours from it. If there is no time, just give the date as start date and end date where end date is one day after and set the times to null. When someone says next [day] I mean the [day] that's in the next week. A week is defined as from Sunday to Saturday. If I say this [day] but the day is behind me then put it as the day in the next week.  If there is no date, just give me the time and assume the date is today. If there is no date and time - just set the event as an all day event for today. If there is a range of dates, give me both the start and end date. Make sure to also give me the prompt without the date and time in it. If the response is not a valid one for example start date is after end date- then set error to be an error message that details what was wrong with the prompt. Return only a JSON object, with no extra text and no markdown, using exactly these keys: {"prompt": the prompt without the date and time, "start_date": "YYYY-MM-DD", "end_date": "YYYY-MM-DD" or null, "start_time": "HH:mm" or null, "end_time": "HH:mm" or null, "err": an error message or null}.`
                }
            ]            
        })

        const text = response.content.find((block) => block.type === 'text')?.text;

        const event = extractJson(text);
        let body = parseClaudeResponse(event, time_zone); 
        await createEventData(access_token, body);      
    } catch (err) {
        throw new Error(err.message);
    }
}

// Claude sometimes wraps its JSON in a ```json fence or a sentence despite being told not to.
export function extractJson(text) {
    const start = text?.indexOf('{') ?? -1;
    const end = text?.lastIndexOf('}') ?? -1;

    if (start === -1 || end < start) {
        throw new Error("Couldn't work out the event from that prompt");
    }

    return JSON.parse(text.slice(start, end + 1));
}

export function parseClaudeResponse (event, time_zone) {
    if (event.err) {
        throw new Error(event.err);
    }

    if (event.start_time) {
        const start = DateTime.fromISO(`${event.start_date}T${event.start_time}`, { zone: time_zone });
        if (!start.isValid) throw new Error("Couldn't work out when the event starts");

        let end;
        if (event.end_time) {
            end = DateTime.fromISO(`${event.end_date ?? event.start_date}T${event.end_time}`, { zone: time_zone });
            if (!end.isValid) throw new Error("Couldn't work out when the event ends");

            // "10pm to 1am" with no end date runs past midnight.
            if (!event.end_date && end <= start) end = end.plus({ days: 1 });
        } else {
            end = start.plus({ hours: 2 });
        }

        if (end <= start) throw new Error("The event ends before it starts");

        return {
            summary: event.prompt,
            start: {
                dateTime: start.toISO(),
                timeZone: start.zoneName
            },
            end: {
                dateTime: end.toISO(),
                timeZone: end.zoneName
            }
        };
    }

    const start = DateTime.fromISO(event.start_date);
    if (!start.isValid) throw new Error("Couldn't work out the date of the event");

    // Google treats an all-day end date as exclusive, so it has to be after the start.
    let end = event.end_date ? DateTime.fromISO(event.end_date) : null;
    if (!end?.isValid || end <= start) end = start.plus({ days: 1 });

    return {
        summary: event.prompt,
        start: {
            date: start.toISODate(),
        },
        end: {
            date: end.toISODate(),
        }
    };
}

export async function deleteEventBusiness(access_token, deletedEvent) {
    try {   
        return await deleteFriendRepository(access_token, deletedEvent);
    } catch (err) {
        throw new Error(err.message);
    }
}