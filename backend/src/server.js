import app from './app.js';
import { prisma } from './config/prisma.js';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';

const PORT = env.PORT || 3000;

let isShuttingDown = false;

const startServer = async () => {
    try {
        // Verify the database connection before starting the API.
        await prisma.$queryRaw`SELECT 1`;
        logger.info("Database connected successfully.");
        
        //  Capture the server instance returned by app.listen
        const server = app.listen(PORT, () => {
            logger.info(`House Of Bore API running on port ${PORT}`);
            logger.info(`Health: http://localhost:${PORT}/api/health`);
        });

        //Define graceful shutdown using the captured server instance
        const gracefulShutdown = (signal) => {
            logger.info(`${signal} received. Starting graceful shutdown...`);
            isShuttingDown = true;

            // Fallback timer in case open keep-alive connections hang
            const forceExitTimer = setTimeout(() => {
                logger.error("Could not close connections in time, forcefully shutting down");
                process.exit(1);
            }, 10000);

            server.close(async () => {
                clearTimeout(forceExitTimer);
                logger.info("HTTP server closed.");

                try {
                    await prisma.$disconnect();
                    logger.info("Database disconnected. Graceful shutdown complete.");
                    process.exit(0);
                } catch (err) {
                    logger.error(err, "Error disconnecting database during shutdown");
                    process.exit(1);
                }
            });
        };

        //Register listeners once when the server starts
        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    } catch (error) {
        logger.error(error, "Failed to start server");
        await prisma.$disconnect();
        process.exit(1);
    }
};

startServer();
export { isShuttingDown }
