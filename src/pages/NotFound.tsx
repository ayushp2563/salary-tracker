import { Link } from "react-router-dom";

const NotFound = () => (
  <div className="flex min-h-screen items-center justify-center px-4">
    <div className="receipt w-full max-w-xs px-6 pb-8 pt-6 text-center">
      <p className="eyebrow">Error 404</p>
      <h1 className="mt-3 font-display text-3xl">No such page</h1>
      <p className="mt-2 text-sm text-muted-foreground">This page isn't in the ledger.</p>
      <Link to="/" className="mt-6 inline-block text-sm underline decoration-stamp decoration-2 underline-offset-4">
        Back to your ledger
      </Link>
    </div>
  </div>
);

export default NotFound;
