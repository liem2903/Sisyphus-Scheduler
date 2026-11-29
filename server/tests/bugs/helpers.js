import { jest } from '@jest/globals';

// An Express-like response whose methods chain and record what they were called with.
export function makeRes() {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    res.cookie = jest.fn().mockReturnValue(res);
    res.clearCookie = jest.fn().mockReturnValue(res);
    return res;
}

// Make a pg `pool.query` mock answer by SQL text. Each route is [regex, result | (sql, params) => result];
// the first match wins, and a query no route matches gets an empty result.
export function routeQueries(queryMock, routes) {
    queryMock.mockImplementation(async (sql, params) => {
        for (const [pattern, result] of routes) {
            if (pattern.test(sql)) {
                return typeof result === 'function' ? result(sql, params) : result;
            }
        }
        return { rows: [], rowCount: 0 };
    });
}

export const rows = (...r) => ({ rows: r, rowCount: r.length });

// Every SQL statement the mock saw, with its params.
export function queriesMatching(queryMock, pattern) {
    return queryMock.mock.calls.filter(([sql]) => pattern.test(sql));
}

// Postgres ILIKE semantics (case-insensitive, % and _ wildcards, backslash escapes),
// so a fake table can answer a LIKE query the way the real database would.
export function ilike(value, pattern) {
    let re = '';
    for (let i = 0; i < pattern.length; i++) {
        const c = pattern[i];
        if (c === '\\' && i + 1 < pattern.length) {
            re += pattern[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        } else if (c === '%') {
            re += '.*';
        } else if (c === '_') {
            re += '.';
        } else {
            re += c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        }
    }
    return new RegExp(`^${re}$`, 'is').test(value);
}
