import express from 'express'
import { v4 as uuidv4 } from 'uuid'
import { prisma } from '../lib/prisma'

const router = express.Router()

// Create new chat session
router.post('/create', async (req, res) => {
  try {
    const { userId, name } = req.body

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' })
    }

    // Check if user exists, if not create one
    let user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      user = await prisma.user.create({
        data: {
          id: userId,
          email: `${userId}@example.com`, // Default email
          name: name || `User ${userId}`
        }
      })
    }

    const sessionId = uuidv4()

    const session = await prisma.chatSession.create({
      data: {
        id: sessionId,
        userId
      }
    })

    res.json({
      success: true,
      session
    })

  } catch (error) {
    console.error('Session creation error:', error)
    res.status(500).json({ 
      error: 'Failed to create session',
      details: error instanceof Error ? error.message : String(error)
    })
  }
})

// Get user sessions
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params

    const sessions = await prisma.chatSession.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1 // Get last message for preview
        }
      }
    })

    res.json({
      success: true,
      sessions
    })

  } catch (error) {
    console.error('Sessions fetch error:', error)
    res.status(500).json({ error: 'Failed to fetch sessions' })
  }
})

// Delete session
router.delete('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params

    await prisma.message.deleteMany({
      where: { sessionId }
    })

    await prisma.chatSession.delete({
      where: { id: sessionId }
    })

    res.json({
      success: true,
      message: 'Session deleted successfully'
    })

  } catch (error) {
    console.error('Session deletion error:', error)
    res.status(500).json({ error: 'Failed to delete session' })
  }
})

export { router as sessionRouter }
