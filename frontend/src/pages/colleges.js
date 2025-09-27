import { useEffect, useState } from 'react';
import Link from 'next/link';

function CollegeCard({ college }) {
  const getRankBadgeColor = (rank) => {
    if (rank <= 10) return 'bg-yellow-100 text-yellow-800';
    if (rank <= 25) return 'bg-green-100 text-green-800';
    if (rank <= 50) return 'bg-blue-100 text-blue-800';
    return 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-all">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">{college.name}</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">{college.city}, {college.state}</p>
        </div>
        {college.nirf_rank && (
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getRankBadgeColor(college.nirf_rank)}`}>
            NIRF #{college.nirf_rank}
          </span>
        )}
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-500">Category:</span>
          <span className="font-medium">{college.category}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Established:</span>
          <span className="font-medium">{college.established}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Type:</span>
          <span className="font-medium text-green-600">{college.type}</span>
        </div>
      </div>

      {college.streams && college.streams.length > 0 && (
        <div className="mt-4">
          <p className="text-sm text-gray-500 mb-2">Available Streams:</p>
          <div className="flex flex-wrap gap-2">
            {college.streams.map((stream, i) => (
              <span key={i} className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-full">
                {stream}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Colleges() {
  const [colleges, setColleges] = useState([]);
  const [filteredColleges, setFilteredColleges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [selectedStream, setSelectedStream] = useState('');

  // Load colleges data
  useEffect(() => {
    async function loadColleges() {
      try {
        const response = await fetch('/data/govt_colleges_top100.json');
        const data = await response.json();
        setColleges(data);
        setFilteredColleges(data);
      } catch (e) {
        console.error('Failed to load colleges data:', e);
      } finally {
        setLoading(false);
      }
    }
    loadColleges();
  }, []);

  // Filter colleges based on search and filters
  useEffect(() => {
    let filtered = colleges;

    if (searchQuery) {
      filtered = filtered.filter(college =>
        college.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        college.city.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (selectedState) {
      filtered = filtered.filter(college => college.state === selectedState);
    }

    if (selectedStream) {
      filtered = filtered.filter(college => 
        college.streams && college.streams.includes(selectedStream)
      );
    }

    setFilteredColleges(filtered);
  }, [colleges, searchQuery, selectedState, selectedStream]);

  // Get unique states and streams for filters
  const states = [...new Set(colleges.map(c => c.state))].sort();
  const streams = [...new Set(colleges.flatMap(c => c.streams || []))].sort();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading colleges...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-8">
      <div className="max-w-screen-xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Government Colleges Directory</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Explore top government colleges across India with NIRF rankings
          </p>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Search Colleges
              </label>
              <input
                type="text"
                placeholder="College name or city..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                State
              </label>
              <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
              >
                <option value="">All States</option>
                {states.map(state => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Stream
              </label>
              <select
                value={selectedStream}
                onChange={(e) => setSelectedStream(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
              >
                <option value="">All Streams</option>
                {streams.map(stream => (
                  <option key={stream} value={stream}>{stream}</option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedState('');
                  setSelectedStream('');
                }}
                className="w-full px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>

        {/* Results summary */}
        <div className="mb-6">
          <p className="text-gray-600 dark:text-gray-400">
            Showing {filteredColleges.length} of {colleges.length} colleges
          </p>
        </div>

        {/* Colleges grid */}
        {filteredColleges.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {filteredColleges.map(college => (
              <CollegeCard key={college.id} college={college} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg mb-4">No colleges found matching your criteria</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedState('');
                setSelectedStream('');
              }}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* Navigation links */}
        <div className="flex gap-4 justify-center">
          <Link href="/assess" className="px-4 py-2 border rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            Take Assessment
          </Link>
          <Link href="/streams" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            View Streams
          </Link>
          <Link href="/careers" className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
            View Careers
          </Link>
        </div>
      </div>
    </div>
  );
}