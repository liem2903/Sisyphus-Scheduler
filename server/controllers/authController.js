import {
     getGoogleToken,
     getGoogleData,
     getUser,
     createUser,
     storeRefreshGoogle,
     createRefreshTokenLogic,
     storeRefreshToken, 
     createAccessTokenBusiness,     
     rotateRefreshToken,
     logoutBusiness,
     getTimezoneBusiness,
     createLoginTicket,
     verifyLoginTicket
    } from "../business/authBusiness.js";
import dotenv from 'dotenv';
dotenv.config();

import { redis } from "../redis.js";

const LOGIN_TICKET_COOKIE = {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    path: "/api/auth",
};

export async function getGoogleDetails(req, res) {
    try {
        const { code } = req.query;

        if (!code) {
            return res.status(400).json({error: "Missing code"});
        }

        const { access_token, expires_in, refresh_token } = await getGoogleToken(code);
        const { id, email, name } = await getGoogleData(access_token);
        let user = await getUser(id);
        let time_zone  = await getTimezoneBusiness(access_token);     

        if (!user) {
            user = await createUser(id, email, name, time_zone);
        }      
        
        let expiry_time = Date.now() + expires_in * 1000;
        await redis.set(`google:access:${user.id}`, {access_token, expiry_time, time_zone});

        if (refresh_token) {
            await storeRefreshGoogle(user.id, refresh_token);
        }

        // Only now has the user proven who they are: let this browser open a session.
        res.cookie("login_ticket", createLoginTicket(user.id), { ...LOGIN_TICKET_COOKIE, maxAge: 5 * 60 * 1000 });
        res.status(200).json({data: user.id, success: true});
    } catch (err) { 
        console.log(err.message);
        res.status(400).json({success: false, message: err.message});
    }
};

export async function createRefreshToken(req, res) {
    try {
        const user_id = verifyLoginTicket(req.cookies?.login_ticket);

        if (!user_id) {
            return res.status(401).json({success: false, message: "Sign in with Google first"});
        }

        const refresh_token = await createRefreshTokenLogic();
        // Create cookie for refresh_token and store it.
        await storeRefreshToken(refresh_token.code, user_id, refresh_token.expiresAt);
        // Now create a cookie.
        res.cookie("refresh_token", refresh_token.code, {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            path: "/api/auth/refresh",
            maxAge: 30 * 24 * 60 * 60 * 1000 
        }); 

        res.status(201).json({success: true});
    } catch (err) {
        console.log(err.message);
        res.status(400).json({success: false, message: err.message});
    }
}

export async function createAccessToken(req, res) {
    try {
        const user_id = verifyLoginTicket(req.cookies?.login_ticket);

        if (!user_id) {
            return res.status(401).json({success: false, message: "Sign in with Google first"});
        }
        const access_token = await createAccessTokenBusiness(user_id);

        res.cookie("access_token", access_token, {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            path:  "/",
            maxAge: 30 * 24 * 60 * 60 * 1000
        })
        // The access token is the last step of login, so the ticket is spent.
        res.clearCookie("login_ticket", LOGIN_TICKET_COOKIE);

        res.status(201).json({success: true});
    } catch (err) {
        console.log(err.message);
        res.status(400).json({success: false, message: err.message});
    }
}

export async function refresh(req, res) {
    try {
        let user_id = req.userId;

        const refresh_token = await createRefreshTokenLogic();
        // Replace only the token this device presented, so other devices stay signed in.
        await rotateRefreshToken(refresh_token.code, user_id, refresh_token.expiresAt, req.refreshToken);
        
        res.cookie("refresh_token", refresh_token.code, {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            path: "/api/auth/refresh", 
            maxAge: 30 * 24 * 60 * 60 * 1000 
        });

        const access_token = await createAccessTokenBusiness(user_id);

        res.cookie("access_token", access_token, {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            path:  "/",
            maxAge: 30 * 24 * 60 * 60 * 1000
        })

        res.status(200).json({success: true});
    } catch (err) {
        console.log(err.message);
        res.status(400).json({success: false, message: err.message});
    }
}

export async function checkUser(req, res) {
    try {        
        return res.status(200).json({success: true});
    } catch (err) {
        console.log(res);
        return res.status(400).json({success: false});
    }
}

export async function logout(req, res) {
    try {
        let user_id = req.user.user_id;
        await logoutBusiness(user_id);

        // A cookie is only cleared on the path it was set on.
        res.clearCookie("access_token", {
            httpOnly: true,
            sameSite: "lax",
            secure: false,
            path: "/",
        });

        res.clearCookie("refresh_token", {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            path: "/api/auth/refresh",
        })

        return res.status(200).json({success: true});
    } catch (err) {
        return res.status(400).json({success: false});
    }
}