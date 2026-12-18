import { PrismaClient } from '../generated/prisma/client.js';

import {PrismaPg} from '@prisma/adapter-pg';

//create postgres driver adapter
const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL
});

//create and export a reusable prisma client instance
export const  prisma = new PrismaClient({
    adapter
});




