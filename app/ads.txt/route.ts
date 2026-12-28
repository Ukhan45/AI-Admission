export function GET() {
  const id = process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.replace(/^ca-/, '');
  if (!id) return new Response('Not found', { status: 404 });
  return new Response(`google.com, ${id}, DIRECT, f08c47fec0942fa0\n`, { headers: { 'Content-Type': 'text/plain' } });
}
