import { OpenAI } from '@langchain/openai'
import { ChatOpenAI } from '@langchain/openai'
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter'import { OpenAIEmbeddings } from '@langchain/openai'
import { PromptTemplate } from '@langchain/core/prompts'

// Initialize models
export const embeddings = new OpenAIEmbeddings({
  openAIApiKey: process.env.OPENAI_API_KEY,
  modelName: 'text-embedding-3-small'
})

export const llm = new ChatOpenAI({
  openAIApiKey: process.env.OPENAI_API_KEY,
  modelName: 'gpt-3.5-turbo',
  temperature: 0.1
})

// Text splitter for PDF processing
export const textSplitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200,
  separators: ['\n\n', '\n', ' ', '']
})

// System prompt for PDF Q&A
export const systemPrompt = `You are a helpful AI assistant that answers questions based on the provided PDF document content.

Context:
{context}

Question: {question}

Instructions:
1. Answer only based on the provided context
2. If the context doesn't contain the answer, say "I don't have enough information to answer this question based on the provided document."
3. Be concise and accurate
4. If you find relevant information, quote or reference the specific parts
5. Provide clear, structured answers`

export const qaPrompt = PromptTemplate.fromTemplate(systemPrompt)
