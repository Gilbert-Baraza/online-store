import express  from "express";
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import cookieParser from 'cookie-parser';
import categoryRoutes from "./routes/category.routes.js";
import adminCategoryRoutes from "./routes/admin-category.routes.js";


import { logger } from './lib/logger.js';
import { env } from './config/env.js'
import { notFoundHandler } from './middleware/notFound.middleware.js'
import { errorHandler } from './middleware/errorHandler.middleware.js'
import  authRouter  from './routes/auth.routes.js';
import adminRoutes from './routes/admin-auth.routes.js'
import healthRoutes  from './routes/health.routes.js';

const app = express();

app.use(helmet());

app.use(cors({
    origin: env.FRONTEND_URL,
    credentials:true,
    methods: ["GET", "POST", "PUT","PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
}));

//logger
app.use(pinoHttp({
    logger,
    genReqId: (req) => req.headers["x-request-id"] || crypto.randomUUID(),
}));

app.use(express.json({limit:"1mb"}));
app.use(express.urlencoded({extended:true}));

app.use(cookieParser());

//api routes
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRouter)
app.use("/api/admin/auth", adminRoutes)
app.use("/api/categories", categoryRoutes);
app.use("/api/admin/categories", adminCategoryRoutes);

//error handler
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
