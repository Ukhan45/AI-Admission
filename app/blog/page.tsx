import type { Metadata } from 'next';
import Link from 'next/link';
import PublicShell from '@/components/PublicShell';
import { POSTS } from '@/lib/blog';

export const metadata: Metadata = { title: 'Blog | UniQuest AI', description: 'Practical guides on applying to universities abroad.' };

export default function BlogPage() {
  return (
    <PublicShell label="Blog" title="Guides for applying abroad">
      {POSTS.map((p) => (
        <Link key={p.slug} href={`/blog/${p.slug}`} className="block rounded-2xl border border-[#1D3350] bg-[#0E1A2B] p-6">
          <h2 className="!pt-0">{p.title}</h2>
          <p className="mt-2 text-[#A9B8CC]">{p.description}</p>
        </Link>
      ))}
    </PublicShell>
  );
}
