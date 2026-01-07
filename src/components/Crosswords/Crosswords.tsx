'use client';

import { useState } from 'react';

type Annotation = {
  index: number;
  vertical: boolean;
  word: string;
  start: { x: number; y: number };
  clue?: string;
};

type CrosswordResponse = {
  grid: string[];
  annotations: Annotation[];
};

const cellSize = 36;

const Crosswords = () => {
  const [topic, setTopic] = useState('Harry Potter');
  const [grid, setGrid] = useState<string[] | null>(null);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCrossword = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/crosswords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic }),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data: CrosswordResponse = await response.json();
      setGrid(data.grid);
      setAnnotations(data.annotations);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      setGrid(null);
      setAnnotations([]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Enter crossword topic"
          style={{
            padding: '8px 12px',
            borderRadius: 6,
            border: '1px solid #ccc',
            minWidth: 240,
          }}
        />
        <button onClick={fetchCrossword} disabled={isLoading || !topic.trim()}>
          {isLoading ? 'Generating…' : 'Generate crossword'}
        </button>
        {error && <span style={{ color: 'red' }}>{error}</span>}
      </div>

      {grid && (
        <div style={{ display: 'flex', gap: 24,alignItems: 'baseline' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${grid[0].length}, ${cellSize}px)`,
              gap: 2,
            }}
          >
            {grid.map((row, r) =>
              row.split('').map((cell, c) => (
                <div
                  key={`${r}-${c}`}
                  style={{
                    width: cellSize,
                    height: cellSize,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 600,
                    backgroundColor: cell === '#' ? '#111' : '#fff',
                    color: cell === '#' ? '#111' : '#000',
                    border: '1px solid #333',
                    fontFamily: 'monospace',
                  }}
                >
                  {cell === '#' ? '' : cell}
                </div>
              )),
            )}
          </div>

          <div style={{ minWidth: 300 }}>
            <h3 style={{ margin: '0 0 8px' }}>Clues</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14 }}>
              {annotations.length === 0 && <span>No clues yet.</span>}
              {annotations.map((entry) => (
                <div key={entry.index} style={{ lineHeight: 1.5, paddingBottom: 8, borderBottom: '1px solid #eee' }}>
                  <div style={{ marginBottom: 4 }}>
                    <strong>{entry.index}. {entry.vertical ? 'Down' : 'Across'}</strong>
                    <div style={{ color: '#333', marginLeft: 20 }}>
                      {entry.word}
                    </div>
                     
                  </div>
                 
                  {entry.clue && (
                    <div style={{ color: '#333', marginLeft: 20 }}>
                      {entry.clue}
                    </div>
                  )}
                  {!entry.clue && (
                    <div style={{ color: '#999', marginLeft: 20, fontStyle: 'italic' }}>
                      No clue available
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Crosswords;
