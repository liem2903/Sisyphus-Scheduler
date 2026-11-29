import dotenv from 'dotenv';
dotenv.config();

import axios from 'axios'; 
import pool from '../data.js';
export async function getGoogleTokenData (code) {
    try {
        const params = new URLSearchParams({
        code, 
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: process.env.REDIRECT_URI,
        grant_type: 'authorization_code',});

        const tokenRes = await axios.post(
            'https://oauth2.googleapis.com/token',   
            params.toString(),    
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
            }
        )

        return tokenRes.data; 
    } catch (err) {
        console.log(err.response?.data || err.message);
    }
  
};

export async function getGoogleDataAccess(access_token) {
    try {   
        const profile = await axios.get(`https://www.googleapis.com/oauth2/v2/userinfo`, 
            {
                headers: {Authorization: `Bearer ${access_token}`,
            },            
        });

        return profile.data;        
    } catch (err) {
        console.log(err.message);
        throw err; // add this
    }
}

export async function getUserData(google_id) {
    try {
        const { rows } = await pool.query(
            `SELECT id FROM users WHERE google_id = $1`, [google_id]
        );

        if (rows.length == 0) {
            return null;
        }

        return rows[0];     
    } catch (err) {
        console.log(err.message);
    }
}

export async function createUserData(google_id, email, name, friend_code, time_zone) {
    try {
        const result = await pool.query(
            `INSERT INTO public.users (google_id, email, name, friend_code, time_zone) VALUES ($1, $2, $3, $4, $5) RETURNING id`, [google_id, email, name, friend_code, time_zone]
        );

        return result.rows[0];
    } catch (err) {
        console.log(err.message);
    }
}

export async function storeRefreshGoogleData(user_id, refresh_token) {
    try {
        const result = await pool.query(
            'INSERT INTO public.google_tokens (user_id, refresh_token) VALUES ($1, $2) RETURNING user_id', [user_id, refresh_token]
        );

        return result.rows[0];
    } catch (err) {
        console.log(err.message);
    }
}

// One session per user (user_id is the primary key): a new login replaces the previous
// device's token, which signs that device out at its next refresh.
export async function storeRefreshTokenData(refresh_token, user_id, expires_at) {
    await pool.query(
        `INSERT INTO public.refresh_tokens (refresh_token, user_id, expires_at) VALUES ($1, $2, $3)
         ON CONFLICT (user_id) DO UPDATE SET refresh_token = EXCLUDED.refresh_token, expires_at = EXCLUDED.expires_at`,
        [refresh_token, user_id, expires_at]
    );
}

export async function checkRefreshToken(refresh_token) {
    try {
        // Expired tokens are rejected here; the cookie's maxAge is only a hint to the browser.
        const data = await pool.query(
            `SELECT user_id FROM public.refresh_tokens WHERE refresh_token = $1 AND expires_at > NOW()`, [refresh_token]
        )

        return data.rows[0]?.user_id ?? null;
    } catch (err) {
       return null;
    }
}

export async function rotateRefreshTokenData(refresh_token, user_id, expires_at, old_refresh_token) {
    // Match the presented token, not just the user: a user has one row per signed-in device.
    const result = await pool.query(
        `UPDATE public.refresh_tokens SET refresh_token = $1, expires_at = $2 WHERE refresh_token = $3 AND user_id = $4`,
        [refresh_token, expires_at, old_refresh_token, user_id]
    );

    // No row means the token was already rotated (or revoked) between the check and here.
    if (result.rowCount === 0) {
        throw new Error("Refresh token no longer valid");
    }
}


// DELETE THE TOEKN WITH USER ID NOT THE REFRESH ONE CAUSE THAT SHIT MIGHT BUG OUT SOMETIMES.
export async function logoutData(user_id) {
    try {                
        await pool.query(
            `DELETE FROM public.refresh_tokens WHERE user_id = $1`, [user_id]
        )        
    } catch (err) {
        console.log(err.message);
    }
}

export async function getRefreshToken(user_id) {
    try {
        let data = await pool.query(
            `SELECT refresh_token FROM public.google_tokens WHERE user_id = $1`, [user_id]
        )
        

        return data.rows[0].refresh_token;
    } catch (err) {
        console.log(err.message);
    }
}

export async function refreshAccessToken(refresh_token) {
    try {   
        const res = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: new URLSearchParams({
                client_id: process.env.GOOGLE_CLIENT_ID,
                client_secret: process.env.GOOGLE_CLIENT_SECRET,
                refresh_token: refresh_token,
                grant_type: "refresh_token"
            })
        });

        const data = await res.json();
        
        return {
            access_token: data.access_token,
            expires_in: data.expires_in
        };
    } catch (err) {
        console.log(err.message);
    }
}

export async function getTimezoneData(access_token) {
    try {
        const url = new URL("https://www.googleapis.com/calendar/v3/calendars/primary");
        
        const res = await axios.get(url, {
            headers: {
                Authorization: `Bearer ${access_token}`
            },
        });

        return res.data.timeZone;
    } catch (err) {
        console.log(err.response?.status);
        console.log(err.response?.data); 
        console.log(err.message);
    }
}