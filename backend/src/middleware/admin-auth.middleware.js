import jwt from 'jsonwebtoken';

import { prisma } from '../config/prisma.js'
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export const authenticateAdmin = async (req, res, next) =>{
    try{
        const authHeader = req.headers.authorization;

        //check for bearer token
        if(!authHeader || !authHeader.startsWith("Bearer ")){
            throw new AppError("Authentication required", 401);
        }
        const accessToken = authHeader.split(" ")[1];

        if(!accessToken){
            throw new AppError("Authentication required", 401);
        }

        //verify token
        let decoded
        try {

            decoded = jwt.verify(
                accessToken,
                env.JWT_ACCESS_SECRET,
                {
                    algorithms: ["HS256"]
                }
            );

        } catch {
            throw new AppError("Invalid or expired access token", 401)
        }

        //check this is an admin access token
        if(
            decoded.type !== "admin" ||
            typeof decoded.sub !== "string" ||
            !decoded.iat ||
            !decoded.exp
        ){
            throw new AppError("Invalid administrator access token", 401);
        }

        //retrieve admin

        const admin = await prisma.admin.findUnique({
            where: {
                adminId: decoded.sub,

            },
            select: {
                adminId: true,
                fullName: true,
                email: true,
                role: true,
                accountStatus: true,
            }
        });

        if(!admin){
            throw new AppError("Adminstrator not found", 401);
        }

        if(admin.accountStatus !== "ACTIVE"){
            throw new AppError("Adminstrator account is not active", 403);
        }

        //attach admin details to the request
        req.admin = admin;
        next();
    }catch(error){
        next(error)
    }
};