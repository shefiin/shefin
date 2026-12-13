'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  PenLine,
} from 'lucide-react';
import { verifyCurrentAuth, API_BASE_URL } from '../utils/auth';

interface BlogPost {
  _id?: string;
  title: string;
  slug: string;
  description: string;
  date: string;
  readTime: string;
  tags?: string[];
  project?: string;
  seriesOrder?: number;
  published?: boolean;
}

const fallbackPosts: BlogPost[] = [];

function WritingsList() {
  const [posts, setPosts] = useState<BlogPost[]>(fallbackPosts);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    async function checkAuth() {
      const { authenticated, admin } = await verifyCurrentAuth();
      if (authenticated && admin) {
        setIsAdmin(true);
      }
    }
    checkAuth();
  }, []);

  useEffect(() => {
    async function fetchPosts() {
      try {
        const res = await fetch(`${API_BASE_URL}/api/posts`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setPosts(data);
          }
        }
      } catch (err) {
        console.error('Failed to fetch posts:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchPosts();
  }, []);

  return (
    <div className="max-w-[820px] mx-auto bg-white border border-neutral-200/80 shadow-[0_1px_4px_rgba(0,0,0,0.03)] px-4 py-6 sm:px-14 sm:py-12">
      {/* Top Navigation */}
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-neutral-100">
        <Link
          href="/"
          aria-label="Back to Portfolio"
          title="Back to Portfolio"
          className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-neutral-200/80 bg-neutral-50/60 hover:bg-neutral-100/90 text-neutral-800 transition-colors group"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
        </Link>

        {isAdmin ? (
          <Link
            href="/write"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 text-[11.5px] text-neutral-800 transition"
          >
            <PenLine className="w-3 h-3 text-amber-600" />
            <span>Write New</span>
          </Link>
        ) : <div />}
      </div>

      {/* Header */}
      <header className="mb-8">
        <h1 className="text-[22px] sm:text-[34px] font-mono font-bold text-neutral-900 tracking-tight leading-snug mb-2">
          WRITINGS
        </h1>
        <p className="text-[11.5px] sm:text-[13.5px] text-neutral-500 leading-relaxed">
          Documenting my project journey, experiments, and insights.
        </p>
      </header>

      {/* Main Content Area */}
      {loading ? (
        <div className="py-12 text-center text-xs text-neutral-400">
          Loading writings...
        </div>
      ) : posts.length === 0 ? (
        <div className="py-12 text-center border border-dashed border-neutral-200 rounded-xl p-8">
          <p className="text-xs text-neutral-500">No writings published yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <Link
              key={post._id || post.slug}
              href={`/writing/${post.slug}`}
              className="group block border border-neutral-200 rounded-xl p-4 bg-white hover:border-neutral-300 transition-all"
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2 text-[12px] text-neutral-400">
                  <span>{post.date}</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-neutral-300 group-hover:text-amber-600 group-hover:translate-x-0.5 transition" />
              </div>

              <h3 className="text-[15px] sm:text-[18px] font-serif font-semibold text-neutral-900 group-hover:text-amber-700 transition leading-snug mb-1">
                {post.title}
              </h3>

              <p className="text-[12.5px] sm:text-[15.5px] font-serif text-neutral-500 leading-relaxed line-clamp-2">
                {post.description}
              </p>

              {post.tags && post.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {post.tags.map((t) => (
                    <span
                      key={t}
                      className="text-[11px] px-1.5 py-[1px] rounded bg-neutral-100 text-neutral-600 border border-neutral-200/50"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function WritingIndexPage() {
  return (
    <main className="min-h-screen bg-[#f5f5f3] text-neutral-900 font-mono py-4 sm:py-14 px-2 sm:px-6 selection:bg-amber-100">
      <Suspense fallback={<div className="max-w-[820px] mx-auto bg-white border border-neutral-200/80 px-4 py-6 sm:px-14 sm:py-12 font-mono text-xs text-neutral-400">Loading writings...</div>}>
        <WritingsList />
      </Suspense>
    </main>
  );
}
