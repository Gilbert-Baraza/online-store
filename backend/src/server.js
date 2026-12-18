import 'dotenv/config'
import app from './app.js';
import { prisma } from './config/prisma.js';

const PORT = process.env.PORT || 3000

const startServer = async ()=>{
    try{
        // Verify the database connection before starting the API.
        await prisma.$queryRaw`SELECT 1`;

        console.log("Database connected successfully.");
        
        app.listen(PORT, () => {
            console.log(`House Of Bore API running on port ${PORT}`);
            console.log(`Health: http://localhost:${PORT}/api/health`);
    });
    }catch(err){
        console.error("Failed  to start server:", err);
        process.exit(1);
    }
}

startServer();


