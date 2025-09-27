import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRecommendations } from '../context/RecommendationContext';

function CareerCard({ name, fitScore, reasons = [] }) {
  const scoreColor = fitScore >= 80 ? 'text-green-600' : fitScore >= 60 ? 'text-blue-600' : 'text-orange-600';
  const bgColor = fitScore >= 80 ? 'bg-green-50' : fitScore >= 60 ? 'bg-blue-50' : 'bg-orange-50';
  return (
    <div className={`rounded-xl border p-6 ${bgColor} hover:shadow-md transition-all`}>
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-xl font-bold text-gray-900">{name}</h3>
        <span className={`text-2xl font-extrabold ${scoreColor}`}>{fitScore}%</span>
      </div>
      {reasons.length > 0 && (
        <ul className="text-sm text-gray-600 space-y-1">
          {reasons.map((r, i) => (
            <li key={i} className="flex items-start">
              <span className="text-blue-500 mr-2">•</span>{r}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Careers() {
  const { assessmentData, recommendations, setRecommendations } = useRecommendations();
  const [careerRecs, setCareerRecs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  // Mount-time hydration (context -> localStorage -> refetch)
  useEffect(() => {
    if (recommendations?.careers?.length) {
      setCareerRecs(recommendations.careers);
      return;
    }
    try {
      const r = localStorage.getItem('recommendations');
      if (r) {
        const parsed = JSON.parse(r);
        if (parsed.careers?.length) {
          setRecommendations(parsed);
          setCareerRecs(parsed.careers);
          return;
        }
      }
      const a = localStorage.getItem('assessmentData');
      if (a) {
        const parsedA = JSON.parse(a);
        fetchCareerRecommendations(parsedA);
      }
    } catch (e) {
      console.error('DEBUG CAREERS hydration error:', e);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // React to context updates (navigating from Assess)
  useEffect(() => {
    if (assessmentData && !recommendations?.careers) {
      fetchCareerRecommendations(assessmentData);
    } else if (recommendations?.careers) {
      setCareerRecs(recommendations.careers);
    }
  }, [assessmentData, recommendations]);

  async function fetchCareerRecommendations(assess) {
    const source = assess || assessmentData;
    if (!source) return;
    setLoading(true);
    setErr('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/recommendations/careers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          interests: source.interests,
          aptitude: source.aptitude,
          class_level: 12
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const recs = data.recommendations || [];
      setCareerRecs(recs);
      const merged = { ...(recommendations || {}), careers: recs };
      setRecommendations(merged);
      try {
        const stored = JSON.parse(localStorage.getItem('recommendations') || '{}');
        localStorage.setItem('recommendations', JSON.stringify({ ...stored, careers: recs }));
      } catch {}
    } catch (e) {
      console.error('Failed to fetch career recommendations:', e);
      setErr('Could not load career recommendations. Please retry.');
    } finally {
      setLoading(false);
    }
  }

  if (!assessmentData && careerRecs.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <h1 className="text-2xl font-bold mb-4">Complete Your Assessment First</h1>
        <p className="text-gray-600 mb-6 text-center">
          Take the assessment to get personalized career recommendations.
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
          <h1 className="text-3xl font-bold mb-2">Career Matches</h1>
          <p className="text-gray-600 dark:text-gray-400">Based on your interests and aptitude</p>
        </div>

        {loading && <p className="text-center text-gray-500 py-8">Loading career recommendations…</p>}
        {err && !loading && (
          <div className="text-center py-4">
            <p className="text-red-600">{err}</p>
            <button
              onClick={() => fetchCareerRecommendations()}
              className="mt-3 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && careerRecs.length > 0 && (
          <div className="grid gap-6 mb-8">
            {careerRecs.map((rec, i) => (
              <CareerCard
                key={i}
                name={rec.career?.name || rec.name}
                fitScore={rec.fit_score}
                reasons={rec.reasons}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}