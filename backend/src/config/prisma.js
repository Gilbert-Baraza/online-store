import { PrismaClient } from '../generated/prisma/client.js';
import {PrismaPg} from '@prisma/adapter-pg';
import { env } from '../config/env.js';

//create postgres driver adapter
const adapter = new PrismaPg({
    connectionString: env.DATABASE_URL
});

//create and export a reusable prisma client instance
export const  prisma = new PrismaClient({
    adapter
});




