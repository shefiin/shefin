'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Clock, Calendar, Hash, FileText, Home, X, ZoomIn } from 'lucide-react';
import DOMPurify from 'isomorphic-dompurify';
import { API_BASE_URL } from '../../utils/auth';

export interface BlogPostData {
  _id?: string;
  title: string;
  slug: string;
  description: string;
  date: string;
  readTime: string;
  tags?: string[];
  project?: string;
  seriesOrder?: number;
  content?: string;
}

export const fallbackPosts: Record<string, BlogPostData> = {
  'designing-scalable-distributed-systems-nodejs-mongodb': {
    title: 'Designing Scalable Distributed Systems with Node.js & MongoDB',
    slug: 'designing-scalable-distributed-systems-nodejs-mongodb',
    description: 'Deep dive into idempotency, distributed locks, database indexing strategies, and failure isolation patterns in high-throughput services.',
    date: 'Nov 2026',
    readTime: '6 min read',
    tags: ['Distributed Systems', 'MongoDB', 'Node.js', 'Redis'],
    content: `When scaling distributed backend architectures handling thousands of concurrent requests, resilience depends on defensive system design: idempotency, robust distributed locking, database indexing strategies, and failure isolation.

### 1. Distributed Locks with Redis (Redlock)
In multi-node Node.js clusters, in-memory mutexes fail across instances. Race conditions during critical operations (such as payment double-spending or simultaneous appointment bookings) must be guarded using distributed locks with automatic TTLs:

\`\`\`javascript
// Acquire a distributed lock with automatic expiration
const lockKey = \`lock:consultation:\${consultationId}\`;
const acquired = await redis.set(lockKey, workerId, 'NX', 'PX', 5000);

if (!acquired) {
  throw new ConcurrencyConflictError('Another worker is currently processing this consultation');
}

try {
  await processConsultation(consultationId);
} finally {
  // Release lock only if we still own it (via Lua script)
  await redis.eval(releaseLockScript, 1, lockKey, workerId);
}
\`\`\`

### 2. MongoDB Compound Indexing & Cardinality
A frequent performance trap in document databases is unindexed sorting or poorly planned compound indexes. When querying across multiple tenants:
- **Equality** fields go first (e.g. \`organizationId\`)
- **Sort** keys second (e.g. \`createdAt\`)
- **Range** filters last (e.g. \`amount: { $gte: 100 }\`)

Following this ESR (Equality, Sort, Range) rule drops document scanning ratios from O(N) to O(log N) indexed tree seeks.

### 3. Graceful Degradation & Bulkheads
Never let external third-party API latency lock your Node event loop. Wrap slow dependencies with circuit breakers (e.g. Opossum) and set strict socket timeouts. When downstream services degrade, return cached or fallback states rather than exhausting connection pools.`
  },
  'fullstack-architecture-nextjs-express': {
    title: 'Fullstack Architecture: Why Next.js and Express Complement Each Other',
    slug: 'fullstack-architecture-nextjs-express',
    description: 'How decoupling Edge UI rendering from dedicated compute backend workers creates resilient, maintainable production environments.',
    date: 'Oct 2026',
    readTime: '5 min read',
    tags: ['Next.js', 'Express', 'System Design', 'Architecture'],
    content: `A common debate in the JavaScript ecosystem is whether Next.js can fully replace dedicated backend frameworks like Express. In enterprise and high-throughput architectures, pairing both offers distinct advantages.

### The Separation of Concerns
1. **Next.js as the Presentation & Edge Layer**:
   - Optimized for SSR, React Server Components (RSC), and edge-cached static assets.
   - Handles localized caching, SEO metadata, and zero-bundle-size server rendering.

2. **Express / Dedicated Node as the Compute & Domain Layer**:
   - Long-lived persistent connections (WebSockets, RabbitMQ, Kafka consumers).
   - Heavy background crunching, PDF generation, or image processing that would trigger serverless timeouts.
   - Fine-grained control over connection pooling with PostgreSQL and MongoDB replica sets.

\`\`\`text
Client Browser 
    │ (HTML / Static RSC)
    ▼
Next.js Frontend (Edge / CDN)
    │ (JSON / gRPC RPCs)
    ▼
Express API Worker (Docker / Node Cluster)
    │
    ├── PostgreSQL (ACID EHR Data)
    ├── MongoDB (Unstructured Telemetry)
    └── Redis (Session Cache)
\`\`\`

### Avoiding Serverless Connection Exhaustion
Serverless functions spawn hundreds of concurrent invocations under traffic spikes, easily exhausting database connection maximums. A containerized Express service manages connection pooling sustainably, buffering spikes with queuing mechanisms.`
  },
  'building-microservices-without-over-engineering': {
    title: 'Building Microservices Without Over-Engineering',
    slug: 'building-microservices-without-over-engineering',
    description: "A pragmatic software engineer's perspective on when to break monoliths, managing data boundaries, and event-driven communication.",
    date: 'Aug 2026',
    readTime: '4 min read',
    tags: ['Architecture', 'APIs', 'Microservices', 'Engineering'],
    content: `Microservices are often prematurely adopted, creating distributed monoliths where services are tightly coupled over slow HTTP REST interfaces. Here is a pragmatic blueprint for clean service boundaries.

### When to Actually Split Services
- **Autonomous Deployment Needs**: A compliance or billing service that changes rarely vs. a client UI gateway that deploys 20 times a day.
- **Heterogeneous Resource Demands**: A CPU-heavy medical imaging parser vs. an I/O-bound real-time chat service.
- **Strict Data Segregation**: Isolating HIPAA / PII data into an audited, restricted database enclave.

### Prefer gRPC for Synchronous Internal RPC
Inter-service HTTP/REST adds heavy JSON serialization and header parsing overhead. Switching internal service calls to **gRPC with Protocol Buffers** delivers:
- Typed binary payloads with backward and forward schema compatibility.
- HTTP/2 multiplexing over a single persistent TCP connection.
- 5x to 10x throughput gains over vanilla JSON-over-HTTP.

\`\`\`protobuf
syntax = "proto3";

service ConsultationService {
  rpc InitiateSession (SessionRequest) returns (SessionResponse);
}

message SessionRequest {
  string patient_id = 1;
  string doctor_id = 2;
  int64 timestamp = 3;
}
\`\`\`

### Asynchronous Event Streaming with NATS
For decoupled workflows like sending prescription notifications or audit logs, synchronous blocking calls degrade resilience. Utilizing a lightweight broker like NATS JetStream ensures delivery guarantees with sub-millisecond latencies.`
  }
};

// Helper to detect if image caption/alt is merely an uploaded filename
function isRawFileName(str: string): boolean {
  if (!str) return true;
  const s = str.trim();
  if (!s || s.toLowerCase() === 'post media' || s.toLowerCase() === 'image' || s.toLowerCase() === 'article illustration') return true;
  if (/\.(png|jpe?g|gif|webp|svg|bmp|avif|tiff|heic)$/i.test(s)) return true;
  if (/^(image|img|screenshot|screen|file|media|photo|pasted|blob|untitled)[_-\d\s.]*$/i.test(s)) return true;
  if (/^[a-f0-9\-_]{12,}$/i.test(s)) return true;
  return false;
}

// Formats inline markdown (bold, code)
function formatInlineText(text: string) {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*.*?\*\*|`.*?`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.substring(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={match.index} className="font-semibold text-neutral-900">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={match.index}
          className="font-mono text-[13px] px-1.5 py-0.5 rounded-md bg-neutral-100 text-neutral-900 border border-neutral-200/90 shadow-2xs"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }

  return parts.length > 0 ? parts : text;
}

// Markdown parser component tailored to minimalist developer blog
function MarkdownBody({ content, onOpenImage }: { content: string; onOpenImage?: (src: string, caption?: string) => void }) {
  if (!content) return null;

  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeLines: string[] = [];
  let codeLang = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Code block boundary
    if (line.startsWith('```')) {
      if (inCodeBlock) {
        // Close code block
        elements.push(
          <div key={`code-${i}`} className="my-5 rounded-xl overflow-hidden border border-neutral-200 bg-[#0d1117] text-[#c9d1d9] shadow-xs">
            {codeLang && (
              <div className="flex items-center justify-between px-4 py-1.5 bg-[#161b22] border-b border-neutral-800 text-[11px] font-mono text-neutral-400">
                <span>{codeLang}</span>
              </div>
            )}
            <pre className="p-3.5 sm:p-4 font-mono text-[11px] sm:text-[13px] leading-relaxed overflow-x-auto text-neutral-200">
              <code>{codeLines.join('\n')}</code>
            </pre>
          </div>
        );
        codeLines = [];
        codeLang = '';
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
        codeLang = line.replace('```', '').trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    // Horizontal rule
    if (line.trim() === '---' || line.trim() === '***') {
      elements.push(<hr key={`hr-${i}`} className="border-neutral-200/70 my-8" />);
      continue;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      elements.push(
        <blockquote key={`quote-${i}`} className="bg-[#f4f4f2] border-l-[3px] border-neutral-900 px-5 py-3.5 my-6 font-serif italic text-[18px] text-neutral-800 leading-relaxed">
          {formatInlineText(line.substring(2))}
        </blockquote>
      );
      continue;
    }

    // Heading 3
    if (line.startsWith('### ')) {
      elements.push(
        <h3 key={`h3-${i}`} className="text-[17.5px] sm:text-[22px] font-serif font-bold text-neutral-900 tracking-tight mt-7 sm:mt-8 mb-2 sm:mb-2.5">
          {line.replace('### ', '')}
        </h3>
      );
      continue;
    }

    // Heading 2
    if (line.startsWith('## ')) {
      elements.push(
        <h2 key={`h2-${i}`} className="text-[20px] sm:text-[26px] font-serif font-bold text-neutral-900 tracking-tight mt-8 sm:mt-9 mb-2.5 sm:mb-3">
          {line.replace('## ', '')}
        </h2>
      );
      continue;
    }

    // Image or animated GIF: ![alt](url)
    const imgMatch = line.match(/^!\[(.*?)\]\((.*?)\)/);
    if (imgMatch) {
      const rawCaption = imgMatch[1]?.trim() || '';
      const hasCaption = rawCaption && !isRawFileName(rawCaption);
      const src = imgMatch[2];
      elements.push(
        <figure key={`img-${i}`} className="my-6 rounded-2xl overflow-hidden border border-neutral-200/90 bg-neutral-50/50 shadow-2xs group">
          <div
            onClick={() => onOpenImage?.(src, hasCaption ? rawCaption : undefined)}
            className="w-full max-h-[480px] p-2 sm:p-3 overflow-hidden bg-neutral-100/30 relative cursor-zoom-in flex items-center justify-center"
          >
            <img
              src={src}
              alt={hasCaption ? rawCaption : 'Article illustration'}
              className="max-w-full max-h-[460px] w-auto h-auto object-contain rounded-xl mx-auto shadow-xs transition-transform duration-300 group-hover:scale-[1.01]"
              loading="lazy"
            />
            <div className="absolute top-3 right-3 p-1.5 rounded-lg bg-black/40 text-white/90 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xs">
              <ZoomIn className="w-3.5 h-3.5" />
            </div>
          </div>
          {hasCaption && (
            <figcaption className="text-center text-[11px] font-mono text-neutral-500 py-2.5 px-4 border-t border-neutral-100 bg-white">
              {rawCaption}
            </figcaption>
          )}
        </figure>
      );
      continue;
    }

    // HTML Figure tag with optional figcaption
    const figureMatch = line.match(/<figure[^>]*>[\s\S]*?<img[^>]*src=["'](.*?)["'][^>]*>[\s\S]*?(?:<figcaption[^>]*>(.*?)<\/figcaption>)?[\s\S]*?<\/figure>/i);
    if (figureMatch) {
      const src = figureMatch[1];
      const rawCaption = (figureMatch[2] || '').trim();
      const hasCaption = rawCaption && !isRawFileName(rawCaption);
      elements.push(
        <figure key={`fig-${i}`} className="my-6 rounded-2xl overflow-hidden border border-neutral-200/90 bg-neutral-50/50 shadow-2xs group">
          <div
            onClick={() => onOpenImage?.(src, hasCaption ? rawCaption : undefined)}
            className="w-full max-h-[480px] p-2 sm:p-3 overflow-hidden bg-neutral-100/30 relative cursor-zoom-in flex items-center justify-center"
          >
            <img
              src={src}
              alt={hasCaption ? rawCaption : 'Article illustration'}
              className="max-w-full max-h-[460px] w-auto h-auto object-contain rounded-xl mx-auto shadow-xs transition-transform duration-300 group-hover:scale-[1.01]"
              loading="lazy"
            />
            <div className="absolute top-3 right-3 p-1.5 rounded-lg bg-black/40 text-white/90 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xs">
              <ZoomIn className="w-3.5 h-3.5" />
            </div>
          </div>
          {hasCaption && (
            <figcaption className="text-center text-[11px] font-mono text-neutral-500 py-2.5 px-4 border-t border-neutral-100 bg-white">
              {rawCaption}
            </figcaption>
          )}
        </figure>
      );
      continue;
    }

    // HTML standalone img tag
    const plainImgMatch = line.match(/^<img[^>]*src=["'](.*?)["'][^>]*>/i);
    if (plainImgMatch) {
      const src = plainImgMatch[1];
      elements.push(
        <figure key={`plain-img-${i}`} className="my-6 rounded-2xl overflow-hidden border border-neutral-200/90 bg-neutral-50/50 shadow-2xs group">
          <div
            onClick={() => onOpenImage?.(src, undefined)}
            className="w-full max-h-[480px] p-2 sm:p-3 overflow-hidden bg-neutral-100/30 relative cursor-zoom-in flex items-center justify-center"
          >
            <img
              src={src}
              alt="Article illustration"
              className="max-w-full max-h-[460px] w-auto h-auto object-contain rounded-xl mx-auto shadow-xs transition-transform duration-300 group-hover:scale-[1.01]"
              loading="lazy"
            />
            <div className="absolute top-3 right-3 p-1.5 rounded-lg bg-black/40 text-white/90 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xs">
              <ZoomIn className="w-3.5 h-3.5" />
            </div>
          </div>
        </figure>
      );
      continue;
    }

    // Video tag or video markdown
    const videoMatch = line.match(/^<video[^>]*src=["'](.*?)["']/i) || line.match(/\[video\]\((.*?)\)/i);
    if (videoMatch) {
      elements.push(
        <div key={`vid-${i}`} className="my-6 rounded-xl overflow-hidden border border-neutral-200/80 shadow-xs bg-black">
          <video src={videoMatch[1]} controls className="w-full h-auto max-h-[460px] mx-auto" />
        </div>
      );
      continue;
    }

    // Bullet list item
    if (line.startsWith('- ') || line.startsWith('* ')) {
      elements.push(
        <li key={`li-${i}`} className="text-[14.5px] sm:text-[19px] font-serif text-neutral-800 leading-[1.7] ml-4 list-disc mb-1.5">
          {formatInlineText(line.substring(2))}
        </li>
      );
      continue;
    }

    // Numbered list item
    const numMatch = line.match(/^(\d+)\.\s+(.*)/);
    if (numMatch) {
      elements.push(
        <div key={`num-${i}`} className="text-[14.5px] sm:text-[19px] font-serif text-neutral-800 leading-[1.7] ml-2 mb-2 flex items-start gap-2">
          <span className="font-mono text-neutral-400 shrink-0">{numMatch[1]}.</span>
          <div>{formatInlineText(numMatch[2])}</div>
        </div>
      );
      continue;
    }

    // Empty line
    if (!line.trim()) {
      continue;
    }

    // Paragraph
    elements.push(
      <p key={`p-${i}`} className="text-[15.5px] sm:text-[20px] font-serif text-neutral-800 leading-[1.75] mb-4">
        {formatInlineText(line)}
      </p>
    );
  }

  return <div className="article-body">{elements}</div>;
}

export default function ArticleView({ slug }: { slug: string }) {
  const router = useRouter();
  const [post, setPost] = useState<BlogPostData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; caption?: string } | null>(null);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/posts/${slug}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.title) {
          setPost(data);
        }
      })
      .catch(() => { })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f5f3] text-neutral-900 font-mono py-4 sm:py-14 px-2 sm:px-6">
        <main className="max-w-[820px] mx-auto bg-white border border-neutral-200/80 shadow-[0_1px_4px_rgba(0,0,0,0.03)] px-4 py-6 sm:px-14 sm:py-12 text-xs text-neutral-400">
          Loading...
        </main>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-[#f5f5f3] text-neutral-900 font-mono py-4 sm:py-14 px-2 sm:px-6">
        <main className="max-w-[820px] mx-auto bg-white border border-neutral-200/80 shadow-[0_1px_4px_rgba(0,0,0,0.03)] px-4 py-6 sm:px-14 sm:py-12">
          <Link
            href="/writing"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-neutral-400 hover:text-neutral-900 transition-colors mb-8"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Writings</span>
          </Link>
          <p className="text-xs text-neutral-500">Article not found.</p>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f3] text-neutral-900 font-mono py-4 sm:py-14 px-2 sm:px-6 selection:bg-amber-100">
      <main className="max-w-[820px] mx-auto bg-white border border-neutral-200/80 shadow-[0_1px_4px_rgba(0,0,0,0.03)] px-4 py-6 sm:px-14 sm:py-12">
        {/* Navigation back */}
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-neutral-100">
          <button
            type="button"
            onClick={() => {
              if (window.history.length > 1) {
                router.back();
              } else {
                router.push('/writing');
              }
            }}
            aria-label="Go back"
            title="Go back"
            className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-neutral-200/80 bg-neutral-50/60 hover:bg-neutral-100/90 text-neutral-800 transition-colors group cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
          </button>

          <div className="flex items-center gap-1.5">
            <Link
              href="/writing"
              className="inline-flex items-center gap-1 px-1.5 py-[1px] rounded-md border border-neutral-200/80 bg-neutral-50/60 hover:bg-neutral-100/90 text-[11px] font-mono text-neutral-800 transition-colors"
            >
              <FileText className="w-3 h-3 text-neutral-600" />
              <span>All</span>
            </Link>

            <Link
              href="/"
              aria-label="Portfolio Home"
              title="Portfolio Home"
              className="inline-flex items-center gap-1 px-1.5 py-[1px] rounded-md border border-neutral-200/80 bg-neutral-50/60 hover:bg-neutral-100/90 text-[11px] font-mono text-neutral-800 transition-colors"
            >
              <Home className="w-3 h-3 text-neutral-600" />
              <span>Home</span>
            </Link>
          </div>
        </div>

        {/* Article Header */}
        <header className="mb-6">

          <div className="flex items-center gap-2 text-[11px] font-mono text-neutral-400 mb-2.5">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3 h-3 text-neutral-400" />
              {post.date}
            </span>
          </div>

          <h1 className="text-[25px] sm:text-[38px] font-serif font-bold text-neutral-900 tracking-tight leading-snug mb-3">
            {post.title}
          </h1>

          <p className="text-[13.5px] sm:text-[17px] font-serif italic text-neutral-500 leading-relaxed mb-4">
            {post.description}
          </p>

          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-0.5 text-[10px] font-mono px-2 py-0.5 rounded bg-neutral-100 text-neutral-600 border border-neutral-200/70"
                >
                  <Hash className="w-2.5 h-2.5 text-neutral-400" />
                  {tag}
                </span>
              ))}
            </div>
          )}
        </header>

        <hr className="border-neutral-200/80 mb-8" />

        {/* Article Body */}
        <article>
          {post.content && post.content.trim().startsWith('<') ? (
            <div
              className="article-body prose-custom text-[15.5px] sm:text-[20px] font-serif text-neutral-800 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(post.content) }}
            />
          ) : (
            <MarkdownBody
              content={post.content || ''}
              onOpenImage={(src, caption) => setLightboxImage({ src, caption })}
            />
          )}
        </article>
      </main>

      {/* Lightbox Modal for Full Resolution Uncropped Viewing */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 sm:p-8 animate-in fade-in duration-200"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-w-5xl w-full max-h-[92vh] flex flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute -top-10 right-0 text-white/80 hover:text-white flex items-center gap-1.5 text-xs font-mono transition"
            >
              <span>Close</span>
              <X className="w-4 h-4" />
            </button>
            <img
              src={lightboxImage.src}
              alt={lightboxImage.caption || 'Enlarged media'}
              className="max-w-full max-h-[82vh] object-contain rounded-xl shadow-2xl border border-white/10 bg-neutral-900/60"
            />
            {lightboxImage.caption && (
              <p className="mt-3 text-center text-xs font-mono text-neutral-300 bg-neutral-900/80 border border-white/10 px-3.5 py-1.5 rounded-full">
                {lightboxImage.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

