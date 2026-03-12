import express from 'express'
import { prisma } from '../lib/prisma'
import { embedText } from '../lib/embeddings'
import { chromaClient } from '../lib/chroma'
import { llm } from '../lib/llm'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'

const router = express.Router()

// Real RAG chat endpoint
router.post('/ask', async (req: any, res: any) => {
  try {
    const { question, sessionId, userId } = req.body

    if (!question || !sessionId || !userId) {
      return res.status(400).json({
        error: 'Missing required fields: question, sessionId, userId'
      })
    }

    // 1. Save user question
    await prisma.message.create({
      data: {
        sessionId,
        role: 'user',
        content: question
      }
    })

    // 2. Embed the question
    console.log('Generating embedding for question...')
    const questionEmbedding = await embedText(question)

    // 3. Search ChromaDB
    let context = ''
    try {
      const collectionName = `documents_${sessionId}`  // Match upload route naming
      const collection = await chromaClient.getCollection({ name: collectionName })

      const results = await collection.query({
        queryEmbeddings: [questionEmbedding],
        nResults: 5
      })

      if (results.documents && results.documents[0]) {
        context = (results.documents[0] as string[]).join('\n\n')
      }
      console.log('Found', results.documents?.[0]?.length || 0, 'relevant chunks')
    } catch (searchError) {
      console.warn('Search warning (possibly no collection yet):', searchError)
      context = 'No document context found. Please upload a PDF first.'
    }

    // 4. Generate response with Groq
    console.log('Generating response with Groq...')
    const systemPrompt = `You are a helpful AI assistant. Answer the user's question based ONLY on the provided context from a PDF document.
    
Context:
${context}

If the context is empty or doesn't contain the answer, say "I don't have enough information from the uploaded document to answer this."`

    const response = await llm.invoke([
      new SystemMessage(systemPrompt),
      new HumanMessage(question)
    ])

    const answer = response.content.toString()

    // 5. Save assistant response
    await prisma.message.create({
      data: {
        sessionId,
        role: 'assistant',
        content: answer
      }
    })

    res.json({
      success: true,
      answer: answer,
      sources: context !== 'No document context found. Please upload a PDF first.' ? ['PDF Context'] : [],
      message: 'Question answered successfully'
    })

  } catch (error) {
    console.error('Chat error:', error)
    res.status(500).json({
      error: 'Failed to process question',
      details: error instanceof Error ? error.message : String(error)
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
      details: error instanceof Error ? error.message : String(error)
    })
  }
})

export { router as chatRouter }
