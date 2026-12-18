import { prisma } from '../config/prisma.js';
import express from 'express';

 const router = express.Router();

// Check whether the API and PostgreSQL database are available.
router.get('/', async (req, res, next)=>{
    try{
        await prisma.$queryRaw`SELECT 1`;
        res.status(200).json({
            success: true,
            message: "House of bore API is running",
            database: "Connected"
        });
    }catch(err){
        next(err);
    }
});

export default router;

