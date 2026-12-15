import Link from "next/link";

export default function NotFound() {
  return (
    <section className="card mx-auto mt-6 max-w-lg">
      <h1 className="h1 mb-2">This page could not be found</h1>
      <p className="text-stone-600">The link may be old, or the form may have been removed. Go back to the start and choose your department again, or sign in if you are a manager or HR.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/" className="btn btn-primary">Go to the start</Link>
        <Link href="/login" className="btn">Manager / HR login</Link>
      </div>
    </section>
  );
}
