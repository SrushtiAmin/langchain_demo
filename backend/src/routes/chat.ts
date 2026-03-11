import express from 'express'
import { prisma } from '../lib/prisma'

const router = express.Router()

// Simple chat endpoint for Q&A
router.post('/ask', async (req: any, res: any) => {
  try {
    const { question, sessionId, userId } = req.body
    
    if (!question || !sessionId || !userId) {
      return res.status(400).json({
        error: 'Missing required fields: question, sessionId, userId'
      })
    }

    // Mock Q&A response for demo
    const mockResponse = `Based on the uploaded PDF document, here's my answer to your question: "${question}". 

This is a demo response. In a real implementation, I would:
1. Analyze your question
2. Search through the PDF content
3. Extract relevant information
4. Provide a comprehensive answer

Key points from the document would include relevant details about the topic you're asking about.`

    // Save user question
    await prisma.message.create({
      data: {
        sessionId,
        role: 'user',
        content: question
      }
    })

    // Save assistant response
    await prisma.message.create({
      data: {
        sessionId,
        role: 'assistant',
        content: mockResponse
      }
    })

    res.json({
      success: true,
      answer: mockResponse,
      sources: ['PDF Document (mock)'],
      message: 'Question answered successfully'
    })

  } catch (error) {
    console.error('Chat error:', error)
    res.status(500).json({
      error: 'Failed to process question',
      details:error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Get chat history
router.get('/history/:sessionId', async (req: any, res: any) => {
  try {
    const { sessionId } = req.params
    
    const messages = await prisma.message.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' }
    })

    res.json({
      success: true,
      messages
    })

  } catch (error) {
    console.error('History error:', error)
    res.status(500).json({
      error: 'Failed to fetch chat history',
      details:error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

export { router as chatRouter }
