// backend/routes/recommendations.js
const express = require('express');
const axios = require('axios');

const router = express.Router();

// Optional: read AI service URL from env (e.g., http://localhost:8000)
const AI_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'recommendations routes ok', ai_url: AI_URL });
});

// Utility: safe call to AI service with graceful fallback
async function callAI(endpoint, payload, fallbackFn) {
  try {
    const { data } = await axios.post(`${AI_URL}${endpoint}`, payload, { timeout: 5000 });
    return data;
  } catch (err) {
    console.warn(`AI service unavailable for ${endpoint}. Using fallback.`, err?.message);
    return fallbackFn(payload);
  }
}

/* ---------- STREAM RECOMMENDATIONS ---------- */
router.post('/streams', async (req, res) => {
  const {
    interests = {},
    aptitude = null,
    class_level = 10
  } = req.body || {};

  const payload = {
    profile: { interests, aptitude, class_level },
    recommendation_type: 'stream'
  };

  // Improved streams fallback: map I1..I6 to features and weight with aptitude
  const streamsFallback = ({ profile }) => {
    const I = profile?.interests || {};
    const A = profile?.aptitude || {};

    // Normalize Likert (1..5) to 0..100
    const toPct = v => Math.max(0, Math.min(100, Math.round(((v || 0) - 1) / 4 * 100)));

    // RIASEC-like signals
    const investigative = Math.max(toPct(I.I1), toPct(I.I4));  // puzzles/data
    const realistic     = toPct(I.I3);                         // hands-on
    const artistic      = toPct(I.I5);                         // creative
    const social        = toPct(I.I2);                         // helping
    const enterprising  = toPct(I.I6);                         // leading
    const conventional  = toPct(I.I4);                         // numbers/detail

    // Aptitude percents (fallback mids)
    const logical    = typeof A.logical === 'number' ? A.logical : 60;
    const numerical  = typeof A.numerical === 'number' ? A.numerical : 60;
    const verbal     = typeof A.verbal === 'number' ? A.verbal : 60;

    const sciScore = Math.min(100,
      investigative * 0.4 +
      realistic     * 0.2 +
      logical       * 0.25 +
      numerical     * 0.15
    );

    const comScore = Math.min(100,
      enterprising  * 0.4 +
      conventional  * 0.2 +
      numerical     * 0.25 +
      verbal        * 0.15
    );

    const artsScore = Math.min(100,
      artistic      * 0.55 +
      social        * 0.2  +
      verbal        * 0.25
    );

    const pack = (name, score, reasons) => ({
      stream: name,
      fit_score: Math.max(15, Math.round(score)),
      reasons: reasons.filter(Boolean)
    });

    const recs = [
      pack('Science', sciScore, [
        investigative > 60 ? 'High investigative interest' : null,
        realistic     > 60 ? 'Enjoys hands-on work' : null,
        (logical > 70 && numerical > 70) ? 'Good logical and numerical aptitude' : null
      ]),
      pack('Commerce', comScore, [
        enterprising  > 60 ? 'Strong enterprising interest' : null,
        conventional  > 60 ? 'Organized and detail-oriented' : null,
        numerical     > 65 ? 'Good with numbers' : null
      ]),
      pack('Arts', artsScore, [
        artistic      > 60 ? 'High artistic orientation' : null,
        social        > 60 ? 'People-focused interests' : null,
        verbal        > 70 ? 'Strong verbal aptitude' : null
      ])
    ].sort((a, b) => b.fit_score - a.fit_score);

    return { recommendations: recs };
  };

  const result = await callAI('/recommend/streams', payload, streamsFallback);
  return res.json(result);
});

/* ---------- CAREER RECOMMENDATIONS ---------- */
router.post('/careers', async (req, res) => {
  const {
    interests = {},
    aptitude = null,
    personality = null,
    class_level = 10
  } = req.body || {};

  const payload = {
    profile: { interests, aptitude, personality, class_level },
    recommendation_type: 'career'
  };

  // Improved careers fallback with I1..I6 mapping and aptitude weights
  const careersFallback = ({ profile }) => {
    const I = profile?.interests || {};
    const A = profile?.aptitude || {};

    // Normalize Likert (1..5) to 0..100
    const toPct = v => Math.max(0, Math.min(100, Math.round(((v || 0) - 1) / 4 * 100)));

    // Interest signals
    const investigative = Math.max(toPct(I.I1), toPct(I.I4));  // puzzles/data
    const realistic     = toPct(I.I3);                         // hands-on
    const artistic      = toPct(I.I5);                         // creative
    const social        = toPct(I.I2);                         // helping
    const enterprising  = toPct(I.I6);                         // leading
    const conventional  = toPct(I.I4);                         // numbers/detail

    // Aptitude percents (fallback mids)
    const logical    = typeof A.logical === 'number' ? A.logical : 60;
    const numerical  = typeof A.numerical === 'number' ? A.numerical : 60;
    const spatial    = typeof A.spatial === 'number' ? A.spatial : 60;
    const verbal     = typeof A.verbal === 'number' ? A.verbal : 60;

    const candidates = [
      {
        id: 'software_engineer',
        name: 'Software Engineer',
        score: Math.min(100, investigative * 0.45 + logical * 0.4 + numerical * 0.15),
        reasons: [
          investigative > 60 ? 'Enjoys logic and problem solving' : null,
          logical > 70 ? 'Strong logical reasoning' : null,
          numerical > 65 ? 'Comfortable with math' : null
        ]
      },
      {
        id: 'data_scientist',
        name: 'Data Scientist',
        score: Math.min(100, investigative * 0.4 + numerical * 0.4 + logical * 0.2),
        reasons: [
          investigative > 60 ? 'Analytical and data-focused' : null,
          numerical > 70 ? 'High quantitative ability' : null
        ]
      },
      {
        id: 'civil_engineer',
        name: 'Civil Engineer',
        score: Math.min(100, realistic * 0.45 + investigative * 0.25 + logical * 0.3),
        reasons: [
          realistic > 60 ? 'Prefers practical, real-world building' : null,
          logical > 65 ? 'Good structural logic' : null
        ]
      },
      {
        id: 'graphic_designer',
        name: 'Graphic Designer',
        score: Math.min(100, artistic * 0.6 + spatial * 0.3 + enterprising * 0.1),
        reasons: [
          artistic > 65 ? 'Strong creative orientation' : null,
          spatial > 65 ? 'Good visual-spatial sense' : null
        ]
      },
      {
        id: 'teacher',
        name: 'Teacher',
        score: Math.min(100, social * 0.6 + verbal * 0.4),
        reasons: [
          social > 60 ? 'People-centered motivation' : null,
          verbal > 70 ? 'Clear communication skills' : null
        ]
      },
      {
        id: 'business_analyst',
        name: 'Business Analyst',
        score: Math.min(100, enterprising * 0.35 + investigative * 0.35 + verbal * 0.15 + numerical * 0.15),
        reasons: [
          enterprising > 60 ? 'Interest in business decision-making' : null,
          investigative > 60 ? 'Analytical problem solver' : null
        ]
      },
      {
        id: 'accountant',
        name: 'Accountant',
        score: Math.min(100, conventional * 0.5 + numerical * 0.35 + verbal * 0.15),
        reasons: [
          conventional > 60 ? 'Detail-oriented and process-driven' : null,
          numerical > 70 ? 'Strong with numbers' : null
        ]
      },
      {
        id: 'journalist',
        name: 'Journalist',
        score: Math.min(100, verbal * 0.6 + social * 0.25 + enterprising * 0.15),
        reasons: [
          verbal > 70 ? 'Excellent verbal and writing ability' : null,
          social > 60 ? 'Curious about people and society' : null
        ]
      }
    ]
      .map(c => ({
        career: { id: c.id, name: c.name },
        fit_score: Math.max(20, Math.round(c.score)), // floor to avoid 0%
        reasons: c.reasons.filter(Boolean)
      }))
      .sort((a, b) => b.fit_score - a.fit_score)
      .slice(0, 8);

    return { recommendations: candidates };
    };

  const result = await callAI('/recommend/careers', payload, careersFallback);
  return res.json(result);
});

module.exports = router;