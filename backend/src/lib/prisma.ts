import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

console.log('Initializing Prisma Client with PostgreSQL adapter...',process.env.DATABASE_URL)

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
})

declare global {
  var __prisma:PrismaClient
}

const prisma = globalThis.__prisma || new PrismaClient({ adapter })

if (process.env.NODE_ENV !== 'production') {
  (globalThis as any).__prisma = prisma
}

export { prisma }