import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRecommendations } from '../context/RecommendationContext';

function StreamCard({ stream, fitScore, reasons = [] }) {
  const scoreColor = fitScore >= 80 ? 'text-green-600' : fitScore >= 60 ? 'text-blue-600' : 'text-orange-600';
  const bgColor = fitScore >= 80 ? 'bg-green-50' : fitScore >= 60 ? 'bg-blue-50' : 'bg-orange-50';

  return (
    <div className={`rounded-xl border p-6 ${bgColor} hover:shadow-md transition-all`}>
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-xl font-bold text-gray-900">{stream}</h3>
        <span className={`text-2xl font-extrabold ${scoreColor}`}>{fitScore}%</span>
      </div>

      {reasons.length > 0 && (
        <div>
          <h4 className="font-semibold text-gray-700 mb-2">Why this matches you:</h4>
          <ul className="text-sm text-gray-600 space-y-1">
            {reasons.map((reason, i) => (
              <li key={i} className="flex items-start">
                <span className="text-blue-500 mr-2">•</span>
                {reason}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function Streams() {
  const { assessmentData, recommendations, setRecommendations } = useRecommendations();
  const [streamRecs, setStreamRecs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  // Mount-time hydration: context -> localStorage -> refetch
  useEffect(() => {
    // 0) If context already has streams, use it
    if (recommendations?.streams?.length) {
      setStreamRecs(recommendations.streams);
      return;
    }
    // 1) Hydrate from localStorage
    try {
      const r = localStorage.getItem('recommendations');
      if (r) {
        const parsed = JSON.parse(r);
        setRecommendations(parsed);
        setStreamRecs(parsed.streams || []);
        return;
      }
      const a = localStorage.getItem('assessmentData');
      if (a) {
        const parsedA = JSON.parse(a);
        fetchStreamRecommendations(parsedA); // refetch using saved assessment
        return;
      }
    } catch (e) {
      console.error('DEBUG STREAMS hydration error:', e);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // React to context updates while navigating from Assess
  useEffect(() => {
    if (assessmentData && !recommendations?.streams) {
      fetchStreamRecommendations(assessmentData);
    } else if (recommendations?.streams) {
      setStreamRecs(recommendations.streams);
    }
  }, [assessmentData, recommendations]);

  async function fetchStreamRecommendations(assess) {
    const source = assess || assessmentData;
    if (!source) return;

    setLoading(true);
    setErr('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/recommendations/streams`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          interests: source.interests,
          aptitude: source.aptitude,
          class_level: 12,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const recs = data.recommendations || [];
      setStreamRecs(recs);
      // Persist in context and localStorage for future navigations
      const merged = { ...(recommendations || {}), streams: recs };
      setRecommendations(merged);
      try {
        const stored = JSON.parse(localStorage.getItem('recommendations') || '{}');
        localStorage.setItem('recommendations', JSON.stringify({ ...stored, streams: recs }));
      } catch {}
    } catch (e) {
      console.error('Failed to fetch stream recommendations:', e);
      setErr('Could not load stream recommendations. Please retry.');
    } finally {
      setLoading(false);
    }
  }

  if (!assessmentData && streamRecs.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <h1 className="text-2xl font-bold mb-4">Complete Your Assessment First</h1>
        <p className="text-gray-600 mb-6 text-center">
          Take the assessment to get personalized stream recommendations.
        </p>
        <Link href="/assess" className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
          Take Assessment
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-8">
      <div className="max-w-screen-lg mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Recommended Academic Streams</h1>
          <p className="text-gray-600 dark:text-gray-400">Based on your interests and aptitude assessment</p>
        </div>

        {loading && (
          <div className="text-center py-8">
            <p className="text-gray-500">Getting your personalized recommendations...</p>
          </div>
        )}

        {err && !loading && (
          <div className="text-center py-4">
            <p className="text-red-600">{err}</p>
            <button
              onClick={() => fetchStreamRecommendations()}
              className="mt-3 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && streamRecs.length > 0 && (
          <div className="grid gap-6 mb-8">
            {streamRecs.map((rec, index) => (
              <StreamCard
                key={index}
                stream={rec.stream}
                fitScore={rec.fit_score}
                reasons={rec.reasons}
              />
            ))}
          </div>
        )}

        {!loading && streamRecs.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500 mb-4">No recommendations available yet.</p>
            <button
              onClick={() => fetchStreamRecommendations()}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Retry
            </button>
          </div>
        )}

        <div className="flex gap-4 justify-center">
          <Link href="/assess" className="px-4 py-2 border rounded-lg hover:bg-gray-100">
            Retake Assessment
          </Link>
          <Link href="/careers" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            View Career Matches
          </Link>
        </div>
      </div>
    </div>
  );
}