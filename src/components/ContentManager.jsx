import React, { useMemo, useState } from 'react';

/**
 * Props
 * - generateAndPublish: ({ content: string, platforms: string[] }) => Promise<void> | void
 */
export default function ContentManager({ generateAndPublish }) {
  const [content, setContent] = useState('');
  const [platforms, setPlatforms] = useState({ instagram: false, youtube: false });
  const [status, setStatus] = useState('idle'); // 'idle' | 'processing' | 'completed' | 'error'

  const selectedPlatforms = useMemo(() => {
    const result = [];
    if (platforms.instagram) result.push('instagram');
    if (platforms.youtube) result.push('youtube');
    return result;
  }, [platforms]);

  const canSubmit = content.trim().length > 0 && selectedPlatforms.length > 0 && status !== 'processing';

  const onToggle = (key) => {
    setPlatforms((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const onSubmit = async () => {
    if (!canSubmit) return;
    try {
      setStatus('processing');
      await Promise.resolve(generateAndPublish({ content, platforms: selectedPlatforms }));
      setStatus('completed');
    } catch (e) {
      console.error(e);
      setStatus('error');
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-4 space-y-4">
      <h2 className="text-xl font-semibold">Content Manager</h2>

      <div>
        <label htmlFor="content" className="block text-sm font-medium mb-1">Raw Text Script</label>
        <textarea
          id="content"
          className="w-full h-40 rounded-md border border-gray-300 p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
          placeholder="Paste or write your script here..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
      </div>

      <div className="flex items-center gap-6">
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            checked={platforms.instagram}
            onChange={() => onToggle('instagram')}
          />
          <span className="text-sm">Instagram</span>
        </label>

        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            checked={platforms.youtube}
            onChange={() => onToggle('youtube')}
          />
          <span className="text-sm">YouTube</span>
        </label>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit}
          className={`px-4 py-2 rounded-md text-white text-sm font-medium transition-colors ${
            canSubmit ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-gray-300 cursor-not-allowed'
          }`}
        >
          Generate and Publish
        </button>
        <span className="text-sm">
          Status: <span className={
            status === 'processing' ? 'text-amber-600' :
            status === 'completed' ? 'text-green-700' :
            status === 'error' ? 'text-red-600' : 'text-gray-600'
          }>{status}</span>
        </span>
      </div>
    </div>
  );
}
