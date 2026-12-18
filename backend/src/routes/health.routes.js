import { prisma } from '../config/prisma.js';
import express from 'express';
import { isShuttingDown } from '../server.js'

 const router = express.Router();

// Check whether the API and PostgreSQL database are available.
router.get('/', async (req, res, next)=>{

    if(isShuttingDown){
        return res.status(503).send("Server is shutting down");
    }

    try{
        await prisma.$queryRaw`SELECT 1`
        res.status(200).json({
            success: true,
            message: "House of bore API is running",
            database: "Connected"
        });  
    }catch(error){
        next(error)
    }
});

export default router;

