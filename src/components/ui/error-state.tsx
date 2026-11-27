import { Button } from '@/components/ui/button';

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className="feedback-state">
      <p>{message}</p>
      <Button onClick={onRetry} variant="secondary">
        Tentar novamente
      </Button>
    </div>
  );
}
