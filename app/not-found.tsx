import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <p className="num text-sm text-faint">404</p>
      <h1 className="mt-2 text-xl font-semibold">This page does not exist</h1>
      <p className="mt-2 text-sm text-muted">Use the sidebar or search to find indicators, companies and news.</p>
      <Link href="/" className="mt-4 inline-block text-accent hover:underline">Back to Overview</Link>
    </div>
  );
}
