'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

type SongMatchesDisplayProps = {
  matches: string[];
  reasoning?: string;
};

const SongMatchesDisplay = ({
  matches,
  reasoning,
}: SongMatchesDisplayProps) => {
  if (!matches || matches.length === 0) {
    return null;
  }

  return (
    <Card className="w-full max-w-sm animate-in fade-in duration-500">
      <CardHeader>
        <CardTitle>Possible Matches</CardTitle>
        {reasoning && <CardDescription>{reasoning}</CardDescription>}
      </CardHeader>
      <CardContent>
        <ul className="space-y-2 text-left">
          {matches.map((song, index) => (
            <li
              key={index}
              className="p-2 rounded-md bg-secondary/50 border-l-4 border-primary"
            >
              {song}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};

export default SongMatchesDisplay;
