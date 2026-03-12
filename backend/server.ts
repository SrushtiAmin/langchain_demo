import express from "express"
import cors from "cors"
import dotenv from "dotenv"

// Load environment variables first
dotenv.config()

// Import routes
import { uploadRouter } from "./src/routes/upload-basic"
import { chatRouter } from "./src/routes/chat"
import { sessionRouter } from "./src/routes/sessions"
import { userRouter } from "./src/routes/users"
import { filesRouter } from "./src/routes/files"

const app = express()

app.use(cors())
app.use(express.json())

// Routes
app.use('/api/upload', uploadRouter)
app.use('/api/chat', chatRouter)
app.use('/api/sessions', sessionRouter)
app.use('/api/users', userRouter)
app.use('/api/files', filesRouter)

app.get("/", (req, res) => {
  res.send("LangChain Demo API running")
})

const PORT = process.env.PORT || 5000


//cehck if database connection works before starting server
import { prisma } from "./src/lib/prisma"

prisma.$connect()
  .then(() => {
    console.log('Database connection successful')
  })
  .catch((error) => {
    console.error('Database connection error:', error)
    process.exit(1) // Exit if database connection fails
  })

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})