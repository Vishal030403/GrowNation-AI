type ErrorStateProps = {
  message?: string;
  onRetry?: () => void;
  compact?: boolean;
};

export function ErrorState({
  message = 'Something went wrong. Please try again.',
  onRetry,
  compact = false,
}: ErrorStateProps) {
  return (
    <div className={`rounded-2xl border border-red-200 bg-red-50 ${compact ? 'p-3' : 'p-5'} space-y-2`}>
      <p className="text-red-700 font-semibold text-sm">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="h-9 px-3 rounded-xl border border-red-200 bg-white text-red-700 text-xs font-black uppercase tracking-wider"
        >
          Retry
        </button>
      )}
    </div>
  );
}

