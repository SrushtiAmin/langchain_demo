import express from 'express'
import { prisma } from '../lib/prisma'
import { embedText } from '../lib/embeddings'
import { llm } from '../lib/llm'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import { vectorStore } from './upload-basic'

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

    // 3. Search VectorStore for relevant chunks
    let context = ''
    let relevantDocs: any[] = []
    try {
      console.log('Searching VectorStore for relevant chunks...')
      console.log('Session ID:', sessionId)
      
      // Check if session has any documents
      const sessionInfo = vectorStore.getSessionInfo(sessionId)
      console.log('Session info:', sessionInfo)
      
      if (!sessionInfo.sessionExists) {
        console.log('No documents found for session:', sessionId)
        context = 'No document context found. Please upload a PDF first.'
      } else {
        relevantDocs = await vectorStore.search(questionEmbedding, sessionId, 5)
        
        if (relevantDocs.length > 0) {
          context = relevantDocs.map(doc => doc.chunk).join('\n\n')
          console.log(`Found ${relevantDocs.length} relevant chunks`)
          console.log('First chunk preview:', relevantDocs[0].chunk.substring(0, 100) + '...')
        } else {
          context = 'No document context found. Please upload a PDF first.'
          console.log('No relevant chunks found for session with documents')
        }
      }
    } catch (searchError) {
      console.warn('Search warning:', searchError)
      context = 'No document context found. Please upload a PDF first.'
    }

    // 4. Generate response with Groq
    console.log('Generating response with Groq...')
    console.log('Context length:', context.length)
    console.log('Question:', question)
    
    const systemPrompt = `You are a helpful AI assistant. Answer the user's question based ONLY on the provided context from a PDF document.

Context:
${context}

Answer the question based on the context above. If the context doesn't contain the answer, try your best to provide a helpful response based on what information is available.`

    console.log('System prompt length:', systemPrompt.length)
    
    const response = await llm.invoke([
      new SystemMessage(systemPrompt),
      new HumanMessage(question)
    ])

    const answer = response.content.toString()
    console.log('Groq response:', answer)
    console.log('Response type:', typeof answer)
    console.log('Response length:', answer.length)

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
      sources: context !== 'No document context found. Please upload a PDF first.' ? relevantDocs.map(doc => ({
        fileName: doc.fileName || 'Document',
        chunkIndex: doc.chunkIndex,
        preview: doc.chunk.substring(0, 150) + '...'
      })) : [],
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
