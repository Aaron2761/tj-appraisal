import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto mt-6 max-w-xl">
      <h1 className="h1">This page does not exist</h1>
      <p className="mt-3 text-stone-700">The link may be old, or the form may have been removed. Go back to the start and choose your department again, or sign in if you are a manager or HR.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/" className="btn btn-primary">Go to the start</Link>
        <Link href="/login" className="btn">Manager or HR sign-in</Link>
      </div>
    </section>
  );
}
