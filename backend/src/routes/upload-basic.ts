import express from 'express'
import { prisma } from '../lib/prisma'

const router = express.Router()

// Simple upload endpoint for testing
router.post('/pdf', async (req: any, res: any) => {
  try {
    const { userId, sessionId, fileName } = req.body
    
    if (!userId || !sessionId) {
      return res.status(400).json({ error: 'userId and sessionId are required' })
    }

    // Mock PDF processing for now
    const chunks = 10
    
    // Store file info in database
    await prisma.message.create({
      data: {
        sessionId,
        role: 'system',
        content: `PDF "${fileName || 'sample.pdf'}" uploaded and processed. ${chunks} chunks created.`
      }
    })

    res.json({
      success: true,
      message: 'PDF processed successfully',
      chunks: chunks,
      fileName: fileName || 'sample.pdf'
    })

  } catch (error) {
    console.error('PDF processing error:', error)
    res.status(500).json({ error: 'Failed to process PDF' })
  }
})

export { router as uploadRouter }
