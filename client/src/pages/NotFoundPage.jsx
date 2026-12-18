import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import { Button, Card } from '../components/ui';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg py-10">
      <Card className="space-y-4 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF1F2] text-[#B91C1C]">
          <FileQuestion className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-[#1F2937]">Page Not Found</h1>
        <p className="text-sm text-gray-600">
          The page you requested does not exist or may have been moved.
        </p>
        <div className="pt-2">
          <Link to="/">
            <Button>Return to Home</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
