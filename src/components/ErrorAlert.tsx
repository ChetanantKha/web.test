export default function ErrorAlert({ message }: { message: string }) {
  return (
    <div className="animate-alert-in flex items-start gap-2 rounded-lg border border-accent/30 bg-accent-soft px-3 py-2 text-sm text-accent">
      <span aria-hidden className="mt-0.5">
        ⚠️
      </span>
      <span>{message}</span>
    </div>
  );
}
