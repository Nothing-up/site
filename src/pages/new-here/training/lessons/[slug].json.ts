import type { APIRoute } from 'astro';
import { loadLessonBySlug, loadLessonIndex } from '@/lib/bookLesson';

export function getStaticPaths() {
  return loadLessonIndex().map((meta) => ({ params: { slug: meta.slug } }));
}

export const GET: APIRoute = ({ params }) => {
  const slug = params.slug ?? '';
  const lesson = loadLessonBySlug(slug);
  if (!lesson) {
    return new Response(JSON.stringify({ error: 'Lesson not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
  return new Response(JSON.stringify(lesson), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
