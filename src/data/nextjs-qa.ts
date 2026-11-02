/**
 * Next.js interview questions, grouped by topic. Answers are short; examples are included where
 * a code sample makes the idea clearer.
 */
import type { InterviewQA } from "./interview-qa";

export const NEXTJS_QA: readonly InterviewQA[] = [
  {
    section: "Basics",
    q: "What is Next.js?",
    a: "A React framework that adds routing, server rendering, data fetching, image and font optimization, and deployment tools to React.",
  },
  {
    section: "Basics",
    q: "What is the App Router?",
    a: "The newer routing system in the app folder. Each folder is a route, and layouts, loading states and errors are files inside those folders.",
    example:
      "app/\n  layout.js     -> shared layout\n  page.js       -> the / route\n  blog/\n    page.js     -> the /blog route",
  },
  {
    section: "Basics",
    q: "What is the Pages Router?",
    a: "The older routing system in the pages folder. Each file is a route. It still works, but new projects usually use the App Router.",
  },
  {
    section: "Routing",
    q: "How do dynamic routes work?",
    a: "A folder name in square brackets becomes a parameter. The value is read from the params object.",
    example:
      "app/blog/[slug]/page.js\n\nexport default async function Page({ params }) {\n  const { slug } = await params;\n  return <h1>Post: {slug}</h1>;\n}",
  },
  {
    section: "Routing",
    q: "What is the difference between a layout and a template?",
    a: "A layout keeps its state and is not re-rendered when you move between pages inside it. A template is re-created on every navigation.",
  },
  {
    section: "Routing",
    q: "How do you move between pages in Next.js?",
    a: "Use the Link component instead of a plain anchor tag. It prefetches the page and avoids a full reload.",
    example: 'import Link from "next/link";\n\n<Link href="/about">About</Link>',
  },
  {
    section: "Routing",
    q: "What is a route handler?",
    a: "A file named route.js in the app folder that handles HTTP methods such as GET and POST, to build an API endpoint.",
    example:
      "// app/api/hello/route.js\nexport async function GET() {\n  return Response.json({ message: 'hi' });\n}",
  },
  {
    section: "Routing",
    q: "What do loading.js and error.js do?",
    a: "loading.js shows a fallback while a route's content is loading. error.js shows a fallback when an error is thrown in that segment.",
  },
  {
    section: "Rendering",
    q: "What is the difference between Server and Client Components?",
    a: "Server Components run only on the server and send HTML, with no JavaScript for them to the browser. Client Components are marked with 'use client' and run in the browser, so they can use state and event handlers.",
    example:
      "'use client';\n\nimport { useState } from 'react';\n\nexport default function Counter() {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => setCount(count + 1)}>{count}</button>;\n}",
  },
  {
    section: "Rendering",
    q: "What is server-side rendering (SSR)?",
    a: "Building the page HTML on the server for each request, so the browser gets content immediately and search engines can read it.",
  },
  {
    section: "Rendering",
    q: "What is static site generation (SSG)?",
    a: "Building the page HTML once, at build time. It is then served as a static file, which is very fast.",
  },
  {
    section: "Rendering",
    q: "What is incremental static regeneration (ISR)?",
    a: "Static pages that are rebuilt in the background after a set time, so the content stays fresh without a full rebuild.",
    example: "export const revalidate = 60; // rebuild this page at most once every 60 seconds",
  },
  {
    section: "Rendering",
    q: "What is streaming in Next.js?",
    a: "Sending parts of the page to the browser as they are ready, instead of waiting for the whole page. Suspense boundaries control which parts stream.",
  },
  {
    section: "Data",
    q: "How do you fetch data in a Server Component?",
    a: "Call fetch or a database function directly inside an async component. The data is fetched on the server before the HTML is sent.",
    example:
      "export default async function Page() {\n  const res = await fetch('https://api.example.com/posts');\n  const posts = await res.json();\n  return <ul>{posts.map(p => <li key={p.id}>{p.title}</li>)}</ul>;\n}",
  },
  {
    section: "Data",
    q: "What are Server Actions?",
    a: "Functions marked 'use server' that run on the server and can be called from forms or client code, for example to save data.",
    example:
      "export async function saveName(formData) {\n  'use server';\n  const name = formData.get('name');\n  // save name to the database here\n}",
  },
  {
    section: "Data",
    q: "What is caching in Next.js?",
    a: "Next.js stores results of fetches and rendered pages so they do not have to be recomputed on each request.",
  },
  {
    section: "Data",
    q: "How do you refresh cached data?",
    a: "Revalidate by time with a revalidate value, or on demand with revalidatePath or revalidateTag after data changes.",
    example:
      "import { revalidatePath } from 'next/cache';\n\nrevalidatePath('/blog'); // refresh the blog page after a new post is saved",
  },
  {
    section: "Styling and assets",
    q: "Why use next/image instead of an img tag?",
    a: "next/image resizes images for each device, serves modern formats, and lazy-loads images by default, which makes pages faster.",
    example:
      'import Image from "next/image";\n\n<Image src="/photo.jpg" width={800} height={600} alt="A photo" />',
  },
  {
    section: "Styling and assets",
    q: "How are fonts optimized in Next.js?",
    a: "next/font downloads the font at build time and hosts it with your app, so there is no extra request to a font provider and no layout shift.",
  },
  {
    section: "Styling and assets",
    q: "How do you set page titles and meta tags?",
    a: "Export a metadata object or a generateMetadata function from a page or layout.",
    example: "export const metadata = {\n  title: 'About us',\n  description: 'Who we are',\n};",
  },
  {
    section: "Configuration",
    q: "What is the middleware or proxy file for?",
    a: "Code that runs before a request is handled, such as redirecting users or checking a login cookie.",
  },
  {
    section: "Configuration",
    q: "Where do environment variables go?",
    a: "In .env.local for local development. Only variables starting with NEXT_PUBLIC_ are sent to the browser; keep secrets without that prefix so they stay on the server.",
    example:
      "# .env.local\nDATABASE_URL=postgres://...      # server only\nNEXT_PUBLIC_SITE_NAME=My Site  # visible in the browser",
  },
  {
    section: "Deployment",
    q: "How do you deploy a Next.js app?",
    a: "Build with next build, then run next start, or deploy to a platform such as Vercel that supports Next.js directly.",
    example: "npm run build\nnpm start",
  },
  {
    section: "Performance",
    q: "Why is next/link faster than a plain anchor tag?",
    a: "It loads the target page in advance (prefetching) and changes the page without a full browser reload.",
  },
];
