// Calendar: turning a typed prompt into a Google event, and deleting events.
import { jest, describe, test, expect, beforeEach } from '@jest/globals';
import { DateTime } from 'luxon';
import { makeRes } from './helpers.js';

const claudeCreate = jest.fn();
const axiosPost = jest.fn();
const axiosDelete = jest.fn();

jest.unstable_mockModule('@anthropic-ai/sdk', () => ({
    default: class { messages = { create: claudeCreate }; },
}));
jest.unstable_mockModule('axios', () => ({ default: { get: jest.fn(), post: axiosPost, delete: axiosDelete } }));

const { parseClaudeResponse, createEventBusiness } = await import('../../business/calendarBusiness.js');
const { createEvent, deleteEvent } = await import('../../controllers/calendarController.js');

const TZ = 'Australia/Sydney';
const claudeSays = (text) => claudeCreate.mockResolvedValue({ content: [{ type: 'text', text }] });

beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => {});
});

describe('Parsing the extracted event', () => {
    // The prompt tells Claude "if there is no end time... make the end time 2 hours from it",
    // but also "if there is a time ... set [end] to null". With end_time null the end is
    // `2026-12-01Tnull`, an invalid date, and Google rejects the event.
    test('a timed event with no end time ends two hours after it starts', () => {
        const body = parseClaudeResponse(
            { prompt: 'Lunch with Sam', start_date: '2026-12-01', end_date: null, start_time: '12:00', end_time: null, err: null },
            TZ
        );

        const start = DateTime.fromISO(body.start.dateTime);
        const end = DateTime.fromISO(body.end.dateTime);
        expect(end.isValid).toBe(true);
        expect(end.diff(start, 'hours').hours).toBe(2);
    });

    // The end time is always attached to start_date, so "Mon 9am to Wed 5pm" ends on Monday.
    test('a timed event spanning several days ends on its end date', () => {
        const body = parseClaudeResponse(
            { prompt: 'Conference', start_date: '2026-12-01', end_date: '2026-12-03', start_time: '09:00', end_time: '17:00', err: null },
            TZ
        );

        expect(body.end.dateTime.startsWith('2026-12-03T17:00')).toBe(true);
    });

    test('an all-day event with no end date lasts one day', () => {
        const body = parseClaudeResponse(
            { prompt: 'Holiday', start_date: '2026-12-01', end_date: null, start_time: null, end_time: null, err: null },
            TZ
        );

        expect(body.start.date).toBe('2026-12-01');
        expect(body.end.date).toBe('2026-12-02');
    });
});

describe('Creating an event from a prompt', () => {
    // Models often wrap JSON in a ```json fence even when told not to. JSON.parse then throws.
    test('accepts a Claude reply wrapped in a markdown code fence', async () => {
        claudeSays('```json\n{"prompt":"Dinner","start_date":"2026-12-01","end_date":null,"start_time":"19:00","end_time":"21:00","err":null}\n```');
        axiosPost.mockResolvedValue({ data: {} });

        await expect(createEventBusiness('google-token', 'dinner 7pm tomorrow', TZ)).resolves.not.toThrow();
        expect(axiosPost).toHaveBeenCalled();
    });

    // createEventData logs Google's error and returns, so the UI says the event was created.
    test('reports failure when Google rejects the new event', async () => {
        claudeSays('{"prompt":"Dinner","start_date":"2026-12-01","end_date":null,"start_time":"19:00","end_time":"21:00","err":null}');
        axiosPost.mockRejectedValue(Object.assign(new Error('Request failed with status code 400'), {
            response: { status: 400, data: { error: { message: 'Bad Request' } } },
        }));
        const res = makeRes();

        await createEvent({ access_token: 'google-token', time_zone: TZ, body: { value: 'dinner 7pm' } }, res);

        expect(res.status).not.toHaveBeenCalledWith(200);
    });
});

describe('Deleting an event', () => {
    // deleteFriendRepository swallows the error, so a failed delete still returns 200.
    test('reports failure when Google cannot delete the event', async () => {
        axiosDelete.mockRejectedValue(Object.assign(new Error('Request failed with status code 404'), {
            response: { status: 404, data: { error: { message: 'Not Found' } } },
        }));
        const res = makeRes();

        await deleteEvent({ access_token: 'google-token', params: { deletedEvent: 'missing-event' } }, res);

        expect(res.status).not.toHaveBeenCalledWith(200);
    });
});
