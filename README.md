# LangChain PDF Chat Demo

A full-stack application that allows users to upload PDF documents and chat with them using LangChain, OpenAI, and vector databases.

## Features

- **PDF Upload & Processing**: Upload PDF files and extract text content
- **Vector Search**: Uses ChromaDB for semantic document retrieval
- **Chat Interface**: Real-time conversation with PDF content
- **Session Management**: Multiple chat sessions with history
- **Prompt Engineering**: Optimized prompts for accurate Q&A

## Tech Stack

### Backend
- **Node.js** with TypeScript
- **Express.js** for API server
- **LangChain** for AI/ML operations
- **Prisma** for PostgreSQL ORM
- **ChromaDB** for vector storage
- **OpenAI** for embeddings and chat
- **PDF-parse** for text extraction

### Frontend
- **React** with TypeScript
- **Vite** for build tooling
- **Axios** for HTTP requests
- **React-markdown** for message formatting

## Setup

### Prerequisites
- Node.js (v18+)
- PostgreSQL
- ChromaDB server
- OpenAI API key

### Backend Setup

1. Install dependencies:
```bash
cd backend
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. Set up database:
```bash
npx prisma generate
npx prisma migrate dev
```

4. Start the server:
```bash
npm run dev
```

### Frontend Setup

1. Install dependencies:
```bash
cd frontend
npm install
```

2. Start the development server:
```bash
npm run dev
```

### ChromaDB Setup

Start ChromaDB server:
```bash
chroma run --host localhost --port 8000
```

## Environment Variables

Create a `.env` file in the backend directory:

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/langchain_demo"

# OpenAI
OPENAI_API_KEY="your_openai_api_key_here"

# Groq (alternative to OpenAI)
GROQ_API_KEY="your_groq_api_key_here"

# ChromaDB
CHROMA_HOST="localhost"
CHROMA_PORT="8000"

# Server
PORT=5000
```

## API Endpoints

### Upload
- `POST /api/upload/pdf` - Upload and process PDF files

### Chat
- `POST /api/chat/ask` - Ask questions about uploaded PDFs
- `GET /api/chat/history/:sessionId` - Get chat history

### Sessions
- `POST /api/sessions` - Create new chat session
- `GET /api/sessions/user/:userId` - Get user sessions
- `DELETE /api/sessions/:sessionId` - Delete session

## Usage

1. **Start all services**: Backend server, frontend, and ChromaDB
2. **Create a session**: Click "New Session" in the sidebar
3. **Upload PDF**: Drag and drop or click to upload a PDF file
4. **Chat**: Ask questions about the PDF content
5. **View sources**: See which document chunks were used for answers

## Architecture

### Data Flow
1. PDF upload → Text extraction → Chunking → Embedding generation → Vector storage
2. User query → Query embedding → Vector similarity search → Context retrieval → LLM response
3. All interactions stored in PostgreSQL for history and session management

### Key Components
- **RAG Pipeline**: Retrieval-Augmented Generation for accurate responses
- **Vector Store**: ChromaDB for semantic search
- **Prompt Engineering**: Optimized system prompts for PDF Q&A
- **Session Management**: Persistent chat history and document associations

## Development

### Project Structure
```
├── backend/
│   ├── src/
│   │   ├── lib/          # Shared utilities (Prisma, Chroma, LangChain)
│   │   └── routes/       # API endpoints
│   ├── prisma/           # Database schema
│   └── server.ts         # Main server file
└── frontend/
    └── src/
        └── components/   # React components
```

### Adding Features
- Extend the Prisma schema for new data models
- Add new API routes in the backend
- Create new React components for UI features
- Modify prompts in `src/lib/langchain.ts` for different behaviors

## License

MIT License
