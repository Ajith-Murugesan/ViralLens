# ViralLens — Business Requirements Document (BRD)

**Project:** ViralLens — Chat With Your Documents  
**Document:** Business Requirements Document  
**Version:** 1.0  
**Status:** Implementation Ready  
**Development Timeline:** 48 hours  
**Primary Stack:** Next.js, TypeScript, Tailwind CSS, Express, PostgreSQL, pgvector, Groq API

---

# 1. Executive Summary

ViralLens is a document intelligence application that allows users to upload documents and ask questions about their contents through a conversational interface.

Users can upload PDFs, DOCX files, and supported text documents. The application extracts and processes document content, generates embeddings, stores searchable chunks, and uses Retrieval-Augmented Generation (RAG) to answer user questions.

The core principle of ViralLens is:

> A trustworthy answer is more important than an answer to every question.

The system must prioritize accuracy, traceability, privacy, and document version consistency. It should abstain when the available evidence is insufficient rather than generate unsupported information.

ViralLens will use Groq API for language model inference. Embeddings, document processing, storage, authentication, and retrieval will use self-hosted or open-source components wherever practical.

# 2. Business Problem

Users frequently need to understand lengthy documents, including:

- Business reports
- Contracts
- Research papers
- Financial documents
- Technical documentation
- Policies and guidelines
- Project documentation

Reading and searching these documents manually is time-consuming.

General-purpose AI assistants can also produce inaccurate answers, invent information, or fail to identify the source of their claims.

ViralLens addresses these problems by providing document-grounded conversations with source citations.

## 2.1 Business Goals

1. Allow users to upload and manage their documents.
2. Allow users to ask natural-language questions about uploaded documents.
3. Generate answers based on retrieved document evidence.
4. Display citations for generated answers.
5. Prevent one user from accessing another user's documents.
6. Ensure newer document versions replace older versions in retrieval.
7. Allow users to permanently delete their documents and associated application data.
8. Avoid unsupported answers through explicit abstention.

## 2.2 Target Users

- Students and researchers
- Business professionals
- Legal and compliance teams
- Developers and technical teams
- Analysts
- Anyone who regularly works with lengthy documents

# 3. Project Scope

## 3.1 In Scope

- User registration and login
- Authenticated dashboard
- Document upload
- Document processing and text extraction
- PDF and DOCX support
- OCR for scanned PDFs
- Document chunking
- Local embedding generation
- Vector storage and retrieval
- RAG-based question answering
- Groq-powered language model inference
- Source citations
- Conversation history
- Document version management
- Document deletion
- Error handling
- Responsive interface
- Docker-based local setup

## 3.2 Out of Scope for Initial Release

- Real-time collaborative document editing
- Sharing documents between users
- Public document links
- Audio and video transcription
- Spreadsheet-specific analysis
- Complex scanned table reconstruction
- Fine-tuning language models
- Multi-agent workflows
- Enterprise SSO
- Billing and subscriptions
- Advanced analytics

These features may be considered in future releases.

# 4. Technology Stack

## 4.1 Frontend

| Technology | Purpose |
|---|---|
| Next.js | React application framework |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| shadcn/ui | UI components |
| React Query | Server state management |
| Zod | Client-side validation |

## 4.2 Backend

| Technology | Purpose |
|---|---|
| Node.js | Runtime |
| Express.js | REST API |
| TypeScript | Type safety |
| Zod | Request validation |
| Better Auth | Authentication |
| Multer | File upload handling |

## 4.3 AI and RAG

| Technology | Purpose |
|---|---|
| Groq API | LLM inference |
| groq-sdk | Groq integration |
| BGE-M3 | Local embedding model |
| Ollama or another local embedding runtime | Running embeddings locally |
| pgvector | Vector similarity search |
| PostgreSQL Full-Text Search | Keyword retrieval |

**Important:** Groq is used for text generation, not assumed to provide embeddings. Embeddings are generated locally using BGE-M3.

Ollama, if selected, is used only to serve the embedding model. It is not required for LLM inference.

## 4.4 Document Processing

| Technology | Purpose |
|---|---|
| PDF.js | PDF text extraction |
| Mammoth.js | DOCX text extraction |
| Tesseract OCR | OCR for scanned documents |
| Custom table-aware extraction | Preserve table structure where possible |

## 4.5 Database and Storage

| Technology | Purpose |
|---|---|
| PostgreSQL | Relational database |
| pgvector | Vector storage |
| Local filesystem | Uploaded document storage |
| Docker Compose | Local infrastructure |

## 4.6 Testing and Deployment

| Technology | Purpose |
|---|---|
| Vitest | Unit and integration testing |
| Playwright | End-to-end testing |
| Docker | Containerization |
| Docker Compose | Local deployment |

# 5. System Architecture

## 5.1 High-Level Architecture

```text
                   USER
                     |
                     v
          NEXT.JS FRONTEND
          TypeScript + Tailwind
                     |
                     v
              EXPRESS API
                     |
          Authentication Layer
                     |
          +----------+----------+
          |          |          |
          v          v          v
       Upload      Chat      Document
       Service     Service   Management
          |          |          |
          v          v          v
     Extraction   Retrieval   Versioning
     PDF/DOCX      Service     Service
     OCR              |
          |           v
          |       PostgreSQL
          |       + pgvector
          |           |
          v           v
       Chunking   Relevant Chunks
          |
          v
     Local BGE-M3
      Embeddings
          |
          v
     PostgreSQL
      + pgvector

                 CHAT FLOW
                     |
                     v
              Retrieved Context
                     |
                     v
                 GROQ API
                     |
                     v
              Generated Answer
                     |
                     v
             Citation Validation
                     |
                     v
               Frontend Response
```

## 5.2 Document Ingestion Flow

1. User authenticates.
2. User uploads a document.
3. Backend validates the file type and size.
4. Document metadata is stored in PostgreSQL.
5. Original file is stored securely.
6. A processing job is created.
7. The extraction service extracts text.
8. OCR is applied to scanned pages when necessary.
9. Extracted content is divided into chunks.
10. Local BGE-M3 generates embeddings.
11. Chunks and embeddings are stored in PostgreSQL.
12. The document version is marked ready.
13. The frontend displays the document as available for chat.

## 5.3 Question Answering Flow

1. User submits a question.
2. Backend verifies authentication and document ownership.
3. Backend identifies the active document versions.
4. The question is converted into an embedding.
5. Vector search retrieves relevant chunks.
6. PostgreSQL full-text search retrieves keyword matches.
7. Results are combined and ranked.
8. Relevant evidence is passed to the Groq model.
9. Groq generates an answer based on the supplied evidence.
10. Backend validates returned citations against retrieved chunk IDs.
11. Answer and citations are saved.
12. Frontend displays the answer and clickable source references.

# 6. Functional Requirements

## FR-001: User Registration

The system shall allow new users to create accounts.

Requirements:
- Email and password registration.
- Input validation.
- Password hashing handled by the authentication system.
- Duplicate account prevention.
- Secure session management.

## FR-002: User Login

The system shall allow registered users to authenticate.

Requirements:
- Login with credentials.
- Secure session handling.
- Logout functionality.
- Protected application routes.
- Unauthorized API requests must be rejected.

## FR-003: Document Upload

The system shall allow authenticated users to upload documents.

Initial supported formats:
- PDF
- DOCX
- TXT

Requirements:
- Configurable maximum file size.
- Validate file extension and actual file content.
- Generate unique server-side file names.
- Prevent path traversal.
- Store files outside publicly accessible directories.
- Associate every uploaded file with its owner.

## FR-004: Document Processing

The system shall extract text from uploaded documents.

Requirements:
- PDF text extraction.
- DOCX text extraction.
- OCR for scanned PDF pages.
- Preserve page numbers where possible.
- Preserve headings and paragraph structure.
- Preserve table headers and row relationships where possible.
- Report extraction failures.

Complex tables and unusual PDF layouts may require additional processing. The initial release must document extraction limitations rather than imply perfect reconstruction.

## FR-005: Text Chunking

The system shall split extracted document content into searchable chunks.

Initial configuration:

| Parameter | Initial Value |
|---|---:|
| Chunk size | 700 tokens |
| Chunk overlap | 100 tokens |
| Retrieval top K | 8 |
| Final context chunks | 5–8 |

Requirements:
- Avoid splitting sentences unnecessarily.
- Preserve document and page metadata.
- Preserve table context where possible.
- Store stable chunk identifiers.
- Make chunk configuration adjustable.

These values are initial defaults and should be evaluated against actual documents.

## FR-006: Embedding Generation

The system shall generate embeddings locally using BGE-M3.

Requirements:
- Embeddings generated without sending document text to an embedding API.
- Embedding dimension configured consistently with the selected model.
- Embeddings stored in pgvector.
- Failed embedding jobs must be retryable.
- Model name and version must be recorded for reproducibility.

## FR-007: Document Chat

The system shall allow users to ask questions about their documents.

Requirements:
- Natural-language questions.
- Conversation history.
- Streaming responses where practical.
- Clear loading and error states.
- Relevant source citations.
- Answers grounded in retrieved evidence.

## FR-008: Retrieval-Augmented Generation

The system shall use RAG to answer document-related questions.

Retrieval strategy:
- Semantic vector search.
- PostgreSQL full-text search.
- Combine and rerank results using Reciprocal Rank Fusion.
- Filter by authenticated user.
- Filter by active document version.
- Exclude documents that are not ready.

The system must never retrieve content belonging to another user.

## FR-009: Grounded Answers

The system shall prioritize evidence-based responses.

Requirements:
- Use retrieved document content as the factual basis.
- Do not invent facts or citations.
- Distinguish document facts from uncertainty.
- Abstain when evidence is insufficient.
- Identify conflicting evidence when relevant.
- Avoid presenting unsupported assumptions as facts.

Suggested abstention message:

"I couldn't find enough information in your uploaded documents to answer that confidently."

## FR-010: Source Citations

Every factual answer should include supporting citations where available.

A citation should contain:
- Document name.
- Page number, where available.
- Relevant excerpt.
- Stable source or chunk identifier.

The backend must validate citation IDs against the chunks actually retrieved for the current request.

The model must not be trusted to invent valid citation identifiers.

## FR-011: Document Versioning

The system shall support replacing uploaded documents with newer versions.

Requirements:
- Every upload or replacement creates an immutable document version.
- Each version is processed independently.
- A new version must become ready before activation.
- Once activated, the new version becomes the only version used for normal retrieval.
- Older versions remain available as historical metadata if required, but must not appear in active retrieval.
- If processing fails, the previous active version remains active.

Activation should be performed transactionally.

Example:

```text
Document: Financial Report

Version 1
Status: Superseded

Version 2
Status: Active
```

The retrieval query must filter by the active version ID.

This prevents answers from mixing information from old and new documents.

## FR-012: Document Deletion

The system shall allow users to delete documents.

Requirements:
- Immediately exclude the document from retrieval.
- Cancel or invalidate pending processing jobs.
- Delete the original file.
- Delete associated chunks and embeddings.
- Delete or invalidate citations and stored message content containing deleted document excerpts, according to the retention policy.
- Remove relevant version metadata.
- Make deletion operations retryable and idempotent.
- Verify that deleted content is no longer accessible through the application.

Backups and external provider retention may have separate deletion timelines and must be disclosed accurately.

## FR-013: Conversation History

The system shall allow users to access previous conversations.

Requirements:
- Save conversation messages.
- Associate conversations with their owner.
- Store citation metadata.
- Allow users to delete conversations.
- Prevent cross-user access.

## FR-014: Dashboard

The system shall provide a dashboard showing:
- Uploaded documents.
- Processing status.
- Active document version.
- Recent conversations.
- Upload action.
- Document deletion action.

## FR-015: Error Handling

The system shall handle:
- Unsupported file formats.
- Oversized files.
- Failed extraction.
- Failed OCR.
- Embedding failures.
- Groq API errors.
- Rate limits.
- Network errors.
- Empty retrieval results.
- Database errors.

Errors must be understandable to users and must not expose secrets or sensitive document contents.

# 7. Non-Functional Requirements

## 7.1 Security

- All document operations require authentication.
- Enforce document ownership in backend queries.
- Never trust a client-supplied user ID.
- Keep Groq API keys on the backend.
- Validate all inputs.
- Restrict upload file types and sizes.
- Prevent path traversal and unsafe file access.
- Apply API rate limits.
- Avoid logging full document contents.
- Protect against prompt injection in uploaded documents.
- Use secure session handling.
- Use HTTPS in production.

## 7.2 Privacy

- Users must only access their own documents.
- Uploaded files must