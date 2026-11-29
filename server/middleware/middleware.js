import jwt from "jsonwebtoken";
import dotenv from 'dotenv';
import { checkRefreshToken } from "../data_access/authRepository.js";
import { getGoogleAccess } from "../business/googleAccessBusiness.js";
dotenv.config();
export function authMiddleware(req, res, next) {
    const token = req.cookies.access_token;
    
    if (!token) {
        return res.status(401).json({error: 'Not authenticated'});
    }

    try {
        req.user = jwt.verify(token, process.env.ACCESS_TOKEN_ENCRYPTION_KEY);     
        next();
    } catch (err) {
        if (err.name == "TokenExpiredError") {
            return res.status(401).json({error: 'Expired token'});
        } else {
            return res.status(401).json({error: 'Invalid token'});
        }
    }
}

export async function refreshMiddleware(req, res, next) {
    const token = req.cookies.refresh_token;

    if (!token) {      
        return res.status(401).json({error: "Log out"});
    }
 
    const userId = await checkRefreshToken(token);

    if (!userId) {
        return res.status(401).json({error: "Invalid refresh token"});
    }
    
    req.userId = userId;
    req.refreshToken = token;
    next();
}
// Puts a working Google access token and the user's time zone on req.
export async function googleAuthMiddleware(req, res, next) {
    let access;

    try {
        access = await getGoogleAccess(req.user.user_id);
    } catch (err) {
        console.log(err.message);
        return res.status(401).json({error: 'Google session expired'});
    }

    req.access_token = access.access_token;
    req.time_zone = access.time_zone;
    next();
}
