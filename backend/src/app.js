import express  from "express";
import cors from 'cors';
import helmet from 'helmet';
import { notFoundHandler } from './middleware/notFound.middleware.js'
import { errorHandler } from './middleware/errorHandler.middleware.js'

import healthRoutes  from './routes/health.routes.js';

const PORT = 3000;
const app = express();

app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials:true
}));
app.use(helmet())
app.use(express.json({limit:"1mb"}));
app.use(express.urlencoded({extended:true}));

//api routes
app.use("/api/health", healthRoutes);

app.get('/api',(req,res)=>{
    res.send("Home")
 })

//error handler
app.use(notFoundHandler);
app.use(errorHandler);

export default app;

