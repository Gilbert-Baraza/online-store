import { prisma } from '../config/prisma.js';
import express from 'express';

 const router = express.Router();

// Check whether the API and PostgreSQL database are available.
router.get('/', async (req, res, next)=>{
    try{
        await prisma.$queryRaw`SELECT 1`;
        res.status(200).json({
            success: true,
            message: "House Of Bore API is running",
            database: "Connected"
        });
    }catch(error){
        next(error);
    }
});

export default router;
