'use client';

import { useEffect, useState } from 'react';

type TapVisualizerProps = {
  taps: number[];
};

const TapVisualizer = ({ taps }: TapVisualizerProps) => {
  const [displayedTaps, setDisplayedTaps] = useState<number[]>([]);

  useEffect(() => {
    setDisplayedTaps(taps);
  }, [taps]);

  return (
    <div className="flex items-center justify-center space-x-2 h-16 w-full">
      {displayedTaps.map((tapId) => (
        <div
          key={tapId}
          className="w-4 h-4 rounded-full bg-accent animate-tap-pulse"
          onAnimationEnd={() => {
            setDisplayedTaps((currentTaps) =>
              currentTaps.filter((id) => id !== tapId)
            );
          }}
        />
      ))}
    </div>
  );
};

export default TapVisualizer;
