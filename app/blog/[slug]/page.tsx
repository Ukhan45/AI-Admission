import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import PublicShell from '@/components/PublicShell';
import { POSTS } from '@/lib/blog';

type Props = { params: Promise<{ slug: string }> };
const find = async (params: Props['params']) => { const { slug } = await params; return POSTS.find((p) => p.slug === slug); };

export function generateStaticParams() { return POSTS.map((p) => ({ slug: p.slug })); }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await find(params);
  return post ? { title: `${post.title} | UniQuest AI`, description: post.description } : {};
}

export default async function PostPage({ params }: Props) {
  const post = await find(params);
  if (!post) notFound();
  return (
    <PublicShell label={`Ariesian Tech · ${post.date}`} title={post.title}>
      {post.sections.map((s) => (
        <section key={s.heading} className="space-y-4">
          <h2>{s.heading}</h2>
          {s.paragraphs.map((t) => <p key={t}>{t}</p>)}
        </section>
      ))}
      <p><Link href="/blog">← All articles</Link></p>
    </PublicShell>
  );
}
