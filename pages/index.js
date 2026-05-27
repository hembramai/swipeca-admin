// pages/index.js
import { useState, useEffect } from 'react';
import Head from 'next/head';

const EMPTY_NEWS_ITEM = {
  headline: '',
  summaryPoints: ['', '', ''],
  detailedAnalysis: '',
  keywords: [{ term: '', definition: '' }],
};

const EMPTY_QUIZ = {
  questionText: '',
  options: ['', '', '', ''],
  correctAnswerIndex: 0,
  explanation: '',
};

const EMPTY_EDITION = {
  dateString: '',
  month: '',
  newsItems: [{ ...EMPTY_NEWS_ITEM }],
  quizQuestions: [{ ...EMPTY_QUIZ }],
};

export default function AdminPanel() {
  const [adminKey, setAdminKey] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [editions, setEditions] = useState([]);
  const [view, setView] = useState('dashboard'); // dashboard | create | edit
  const [currentEdition, setCurrentEdition] = useState(null);
  const [editingEdition, setEditingEdition] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  // ── LOGIN ──────────────────────────────────────────────────────────────────
  const handleLogin = async () => {
    setLoginError('');
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    if (data.success) {
      setAdminKey(data.adminKey);
      setIsLoggedIn(true);
      fetchEditions(data.adminKey);
    } else {
      setLoginError('Wrong password. Try again.');
    }
  };

  // ── FETCH EDITIONS ─────────────────────────────────────────────────────────
  const fetchEditions = async (key) => {
    const res = await fetch('/api/editions', {
      headers: { 'x-admin-key': key || adminKey },
    });
    // We fetch ALL editions for admin (including unpublished)
    // So we hit MongoDB directly via a special admin endpoint
    const publicRes = await fetch('/api/editions');
    // For admin we need all - let's get from a broader call
    const data = await publicRes.json();
    if (data.success) setEditions(data.data || []);
  };

  const fetchAllEditions = async () => {
    try {
      const res = await fetch('/api/admin/editions', {
        headers: { 'x-admin-key': adminKey },
      });
      const data = await res.json();
      if (data.success) setEditions(data.data || []);
    } catch {
      fetchEditions(adminKey);
    }
  };

  useEffect(() => {
    if (isLoggedIn) fetchAllEditions();
  }, [isLoggedIn]);

  // ── SAVE EDITION ───────────────────────────────────────────────────────────
  const saveEdition = async (publish = false) => {
    setSaving(true);
    const body = { ...editingEdition, published: publish };

    try {
      if (editingEdition.id) {
        await fetch(`/api/editions/${editingEdition.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'x-admin-key': adminKey },
          body: JSON.stringify(body),
        });
        showToast(publish ? '🟢 Published successfully!' : '💾 Saved as draft');
      } else {
        const res = await fetch('/api/editions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-admin-key': adminKey },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (data.id) setEditingEdition((prev) => ({ ...prev, id: data.id }));
        showToast(publish ? '🟢 Published successfully!' : '💾 Saved as draft');
      }
      fetchAllEditions();
    } catch (e) {
      showToast('❌ Error saving. Try again.');
    }
    setSaving(false);
  };

  const togglePublish = async (edition) => {
    await fetch(`/api/editions/${edition.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-admin-key': adminKey },
      body: JSON.stringify({ ...edition, published: !edition.published }),
    });
    showToast(edition.published ? '⬇️ Unpublished' : '🟢 Published!');
    fetchAllEditions();
  };

  const deleteEdition = async (id) => {
    if (!confirm('Delete this edition permanently?')) return;
    await fetch(`/api/editions/${id}`, {
      method: 'DELETE',
      headers: { 'x-admin-key': adminKey },
    });
    showToast('🗑️ Deleted');
    fetchAllEditions();
  };

  // ── EDITION EDITOR HELPERS ─────────────────────────────────────────────────
  const updateNewsItem = (nIdx, field, value) => {
    const items = [...editingEdition.newsItems];
    items[nIdx] = { ...items[nIdx], [field]: value };
    setEditingEdition({ ...editingEdition, newsItems: items });
  };

  const updateSummaryPoint = (nIdx, pIdx, value) => {
    const items = [...editingEdition.newsItems];
    const points = [...items[nIdx].summaryPoints];
    points[pIdx] = value;
    items[nIdx] = { ...items[nIdx], summaryPoints: points };
    setEditingEdition({ ...editingEdition, newsItems: items });
  };

  const updateKeyword = (nIdx, kIdx, field, value) => {
    const items = [...editingEdition.newsItems];
    const keywords = [...items[nIdx].keywords];
    keywords[kIdx] = { ...keywords[kIdx], [field]: value };
    items[nIdx] = { ...items[nIdx], keywords };
    setEditingEdition({ ...editingEdition, newsItems: items });
  };

  const updateQuiz = (qIdx, field, value) => {
    const questions = [...editingEdition.quizQuestions];
    questions[qIdx] = { ...questions[qIdx], [field]: value };
    setEditingEdition({ ...editingEdition, quizQuestions: questions });
  };

  const updateQuizOption = (qIdx, oIdx, value) => {
    const questions = [...editingEdition.quizQuestions];
    const options = [...questions[qIdx].options];
    options[oIdx] = value;
    questions[qIdx] = { ...questions[qIdx], options };
    setEditingEdition({ ...editingEdition, quizQuestions: questions });
  };

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: LOGIN
  // ─────────────────────────────────────────────────────────────────────────
  if (!isLoggedIn) {
    return (
      <>
        <Head><title>SwipeCA Admin</title></Head>
        <div style={s.loginPage}>
          <div style={s.loginBox}>
            <div style={s.loginLogo}>CA</div>
            <h1 style={s.loginTitle}>SWIPE CA</h1>
            <p style={s.loginSub}>Admin Panel</p>
            <input
              style={s.input}
              type="password"
              placeholder="Enter admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
            />
            {loginError && <p style={s.error}>{loginError}</p>}
            <button style={s.btnPrimary} onClick={handleLogin}>Login →</button>
          </div>
        </div>
      </>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: EDITOR
  // ─────────────────────────────────────────────────────────────────────────
  if (view === 'create' || view === 'edit') {
    return (
      <>
        <Head><title>Editor — SwipeCA</title></Head>
        <div style={s.page}>
          {toast && <div style={s.toast}>{toast}</div>}
          {/* Top bar */}
          <div style={s.editorTopBar}>
            <button style={s.btnGhost} onClick={() => { setView('dashboard'); fetchAllEditions(); }}>
              ← Back
            </button>
            <h2 style={s.editorTitle}>
              {view === 'create' ? 'New Edition' : 'Edit Edition'}
            </h2>
            <div style={{ display: 'flex', gap: 10 }}>
              <button style={s.btnSecondary} onClick={() => saveEdition(false)} disabled={saving}>
                {saving ? 'Saving...' : '💾 Save Draft'}
              </button>
              <button style={s.btnGreen} onClick={() => saveEdition(true)} disabled={saving}>
                {saving ? '...' : '🚀 Publish'}
              </button>
            </div>
          </div>

          <div style={s.editorBody}>
            {/* Edition Meta */}
            <div style={s.card}>
              <div style={s.cardHeader}>📅 Edition Info</div>
              <div style={s.row}>
                <div style={s.field}>
                  <label style={s.label}>Date String</label>
                  <input style={s.input} placeholder="e.g. May 27, 2026"
                    value={editingEdition.dateString}
                    onChange={(e) => setEditingEdition({ ...editingEdition, dateString: e.target.value })} />
                </div>
                <div style={s.field}>
                  <label style={s.label}>Month</label>
                  <input style={s.input} placeholder="e.g. May 2026"
                    value={editingEdition.month}
                    onChange={(e) => setEditingEdition({ ...editingEdition, month: e.target.value })} />
                </div>
              </div>
            </div>

            {/* News Items */}
            {editingEdition.newsItems.map((news, nIdx) => (
              <div key={nIdx} style={s.card}>
                <div style={s.cardHeader}>
                  <span>📰 News Item #{nIdx + 1}</span>
                  <button style={s.btnDanger} onClick={() => {
                    const items = editingEdition.newsItems.filter((_, i) => i !== nIdx);
                    setEditingEdition({ ...editingEdition, newsItems: items });
                  }}>Remove</button>
                </div>

                <label style={s.label}>Headline</label>
                <input style={s.input} placeholder="Main headline..."
                  value={news.headline}
                  onChange={(e) => updateNewsItem(nIdx, 'headline', e.target.value)} />

                <label style={s.label}>Summary Points</label>
                {news.summaryPoints.map((pt, pIdx) => (
                  <div key={pIdx} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                    <input style={{ ...s.input, flex: 1, marginBottom: 0 }}
                      placeholder={`Point ${pIdx + 1}`}
                      value={pt}
                      onChange={(e) => updateSummaryPoint(nIdx, pIdx, e.target.value)} />
                    <button style={s.btnDanger} onClick={() => {
                      const pts = news.summaryPoints.filter((_, i) => i !== pIdx);
                      updateNewsItem(nIdx, 'summaryPoints', pts);
                    }}>✕</button>
                  </div>
                ))}
                <button style={s.btnOutline} onClick={() =>
                  updateNewsItem(nIdx, 'summaryPoints', [...news.summaryPoints, ''])
                }>+ Add Point</button>

                <label style={{ ...s.label, marginTop: 16 }}>Detailed Analysis</label>
                <textarea style={s.textarea} rows={5} placeholder="Write detailed analysis here..."
                  value={news.detailedAnalysis}
                  onChange={(e) => updateNewsItem(nIdx, 'detailedAnalysis', e.target.value)} />

                <label style={s.label}>Keywords</label>
                {news.keywords.map((kw, kIdx) => (
                  <div key={kIdx} style={s.keywordRow}>
                    <input style={{ ...s.input, width: '30%', marginBottom: 0 }}
                      placeholder="Term"
                      value={kw.term}
                      onChange={(e) => updateKeyword(nIdx, kIdx, 'term', e.target.value)} />
                    <input style={{ ...s.input, flex: 1, marginBottom: 0 }}
                      placeholder="Definition"
                      value={kw.definition}
                      onChange={(e) => updateKeyword(nIdx, kIdx, 'definition', e.target.value)} />
                    <button style={s.btnDanger} onClick={() => {
                      const kws = news.keywords.filter((_, i) => i !== kIdx);
                      updateNewsItem(nIdx, 'keywords', kws);
                    }}>✕</button>
                  </div>
                ))}
                <button style={s.btnOutline} onClick={() =>
                  updateNewsItem(nIdx, 'keywords', [...news.keywords, { term: '', definition: '' }])
                }>+ Add Keyword</button>
              </div>
            ))}

            <button style={s.btnOutlineLarge} onClick={() =>
              setEditingEdition({
                ...editingEdition,
                newsItems: [...editingEdition.newsItems, { ...EMPTY_NEWS_ITEM, summaryPoints: ['', '', ''], keywords: [{ term: '', definition: '' }] }],
              })
            }>+ Add News Item</button>

            {/* Quiz */}
            <div style={{ ...s.card, marginTop: 24 }}>
              <div style={s.cardHeader}>🧠 Quiz Questions</div>
              {editingEdition.quizQuestions.map((quiz, qIdx) => (
                <div key={qIdx} style={s.quizBlock}>
                  <div style={s.cardHeader}>
                    <span>Question #{qIdx + 1}</span>
                    <button style={s.btnDanger} onClick={() => {
                      const qs = editingEdition.quizQuestions.filter((_, i) => i !== qIdx);
                      setEditingEdition({ ...editingEdition, quizQuestions: qs });
                    }}>Remove</button>
                  </div>

                  <label style={s.label}>Question</label>
                  <input style={s.input} placeholder="Enter question..."
                    value={quiz.questionText}
                    onChange={(e) => updateQuiz(qIdx, 'questionText', e.target.value)} />

                  <label style={s.label}>Options (select correct one)</label>
                  {quiz.options.map((opt, oIdx) => (
                    <div key={oIdx} style={s.optionRow}>
                      <input
                        type="radio"
                        checked={quiz.correctAnswerIndex === oIdx}
                        onChange={() => updateQuiz(qIdx, 'correctAnswerIndex', oIdx)}
                        style={{ accentColor: '#00F5D4' }}
                      />
                      <input style={{ ...s.input, flex: 1, marginBottom: 0,
                        borderColor: quiz.correctAnswerIndex === oIdx ? '#00F5D4' : undefined }}
                        placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                        value={opt}
                        onChange={(e) => updateQuizOption(qIdx, oIdx, e.target.value)} />
                    </div>
                  ))}

                  <label style={s.label}>Explanation (shown after answer)</label>
                  <textarea style={s.textarea} rows={2} placeholder="Why is this the correct answer?"
                    value={quiz.explanation}
                    onChange={(e) => updateQuiz(qIdx, 'explanation', e.target.value)} />
                </div>
              ))}
              <button style={s.btnOutline} onClick={() =>
                setEditingEdition({
                  ...editingEdition,
                  quizQuestions: [...editingEdition.quizQuestions, { ...EMPTY_QUIZ, options: ['', '', '', ''] }],
                })
              }>+ Add Question</button>
            </div>

            {/* Bottom publish bar */}
            <div style={s.bottomBar}>
              <button style={s.btnSecondary} onClick={() => saveEdition(false)} disabled={saving}>
                {saving ? 'Saving...' : '💾 Save as Draft'}
              </button>
              <button style={s.btnGreen} onClick={() => saveEdition(true)} disabled={saving}>
                {saving ? 'Publishing...' : '🚀 Publish to App'}
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER: DASHBOARD
  // ─────────────────────────────────────────────────────────────────────────
  const published = editions.filter((e) => e.published);
  const drafts = editions.filter((e) => !e.published);

  return (
    <>
      <Head><title>Dashboard — SwipeCA Admin</title></Head>
      <div style={s.page}>
        {toast && <div style={s.toast}>{toast}</div>}
        <div style={s.topBar}>
          <div>
            <div style={s.logo}>SWIPE CA</div>
            <div style={s.logoSub}>Admin Panel</div>
          </div>
          <button style={s.btnPrimary} onClick={() => {
            setEditingEdition({ ...EMPTY_EDITION, newsItems: [{ headline: '', summaryPoints: ['', '', ''], detailedAnalysis: '', keywords: [{ term: '', definition: '' }] }], quizQuestions: [{ questionText: '', options: ['', '', '', ''], correctAnswerIndex: 0, explanation: '' }] });
            setView('create');
          }}>+ New Edition</button>
        </div>

        {/* Stats */}
        <div style={s.statsRow}>
          <div style={{ ...s.statCard, borderColor: '#00F5D4' }}>
            <div style={{ ...s.statNum, color: '#00F5D4' }}>{editions.length}</div>
            <div style={s.statLabel}>Total Editions</div>
          </div>
          <div style={{ ...s.statCard, borderColor: '#E94560' }}>
            <div style={{ ...s.statNum, color: '#E94560' }}>{published.length}</div>
            <div style={s.statLabel}>Published</div>
          </div>
          <div style={{ ...s.statCard, borderColor: '#E2B96F' }}>
            <div style={{ ...s.statNum, color: '#E2B96F' }}>{drafts.length}</div>
            <div style={s.statLabel}>Drafts</div>
          </div>
          <div style={{ ...s.statCard, borderColor: '#9B5DE5' }}>
            <div style={{ ...s.statNum, color: '#9B5DE5' }}>
              {editions.reduce((a, e) => a + (e.newsItems?.length || 0), 0)}
            </div>
            <div style={s.statLabel}>Total Articles</div>
          </div>
        </div>

        {/* Published */}
        <div style={s.sectionTitle}>🟢 Published Editions</div>
        {published.length === 0 && <div style={s.empty}>No published editions yet. Create one!</div>}
        {published.map((edition) => (
          <EditionRow key={edition.id} edition={edition}
            onEdit={() => { setEditingEdition(edition); setView('edit'); }}
            onToggle={() => togglePublish(edition)}
            onDelete={() => deleteEdition(edition.id)} />
        ))}

        <div style={{ ...s.sectionTitle, marginTop: 32 }}>📝 Drafts</div>
        {drafts.length === 0 && <div style={s.empty}>No drafts.</div>}
        {drafts.map((edition) => (
          <EditionRow key={edition.id} edition={edition}
            onEdit={() => { setEditingEdition(edition); setView('edit'); }}
            onToggle={() => togglePublish(edition)}
            onDelete={() => deleteEdition(edition.id)} />
        ))}
      </div>
    </>
  );
}

function EditionRow({ edition, onEdit, onToggle, onDelete }) {
  return (
    <div style={s.editionRow}>
      <div style={{ flex: 1 }}>
        <div style={s.editionDate}>{edition.dateString || 'Untitled'}</div>
        <div style={s.editionMeta}>
          {edition.month} &nbsp;·&nbsp; {edition.newsItems?.length || 0} articles &nbsp;·&nbsp;
          {edition.quizQuestions?.length || 0} quiz questions
        </div>
      </div>
      <div style={s.rowActions}>
        <button style={s.btnOutlineSmall} onClick={onEdit}>✏️ Edit</button>
        <button style={edition.published ? s.btnOrange : s.btnGreenSm} onClick={onToggle}>
          {edition.published ? '⬇ Unpublish' : '🚀 Publish'}
        </button>
        <button style={s.btnDangerSm} onClick={onDelete}>🗑</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────────────────────
const s = {
  page: { minHeight: '100vh', background: '#0D0D0D', color: '#F5F5F5', fontFamily: "'Segoe UI', sans-serif", paddingBottom: 80 },
  loginPage: { minHeight: '100vh', background: 'linear-gradient(135deg, #1A1A2E 0%, #0D0D0D 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  loginBox: { background: '#1A1A1A', borderRadius: 20, padding: '48px 40px', width: 360, display: 'flex', flexDirection: 'column', alignItems: 'center', border: '1px solid #2A2A2A', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' },
  loginLogo: { width: 72, height: 72, borderRadius: 20, background: '#E94560', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 900, color: '#fff', marginBottom: 16 },
  loginTitle: { fontSize: 24, fontWeight: 900, letterSpacing: 4, margin: '0 0 4px', color: '#fff' },
  loginSub: { color: '#888', marginBottom: 32, fontSize: 14 },

  topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px 32px', borderBottom: '1px solid #1E1E1E', background: '#111' },
  logo: { fontSize: 22, fontWeight: 900, letterSpacing: 3, color: '#fff' },
  logoSub: { fontSize: 12, color: '#666', letterSpacing: 1 },

  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, padding: '24px 32px' },
  statCard: { background: '#1A1A1A', borderRadius: 12, padding: '20px 24px', border: '1px solid', borderColor: '#2A2A2A' },
  statNum: { fontSize: 36, fontWeight: 900, lineHeight: 1 },
  statLabel: { fontSize: 12, color: '#888', marginTop: 6, letterSpacing: 1 },

  sectionTitle: { padding: '8px 32px', fontSize: 12, fontWeight: 700, letterSpacing: 2, color: '#888', textTransform: 'uppercase' },
  empty: { padding: '16px 32px', color: '#555', fontSize: 14 },

  editionRow: { display: 'flex', alignItems: 'center', padding: '16px 32px', borderBottom: '1px solid #1E1E1E', transition: 'background 0.2s', ':hover': { background: '#1A1A1A' } },
  editionDate: { fontSize: 16, fontWeight: 700, color: '#F5F5F5' },
  editionMeta: { fontSize: 12, color: '#666', marginTop: 4 },
  rowActions: { display: 'flex', gap: 8 },

  editorTopBar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 32px', background: '#111', borderBottom: '1px solid #1E1E1E', position: 'sticky', top: 0, zIndex: 100 },
  editorTitle: { fontSize: 18, fontWeight: 700, margin: 0 },
  editorBody: { maxWidth: 860, margin: '0 auto', padding: '24px 24px' },

  card: { background: '#1A1A1A', borderRadius: 16, padding: 24, marginBottom: 16, border: '1px solid #2A2A2A' },
  cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 15, fontWeight: 700, marginBottom: 16, color: '#E2B96F' },

  quizBlock: { background: '#141414', borderRadius: 12, padding: 20, marginBottom: 16, border: '1px solid #2A2A2A' },

  row: { display: 'flex', gap: 16 },
  field: { flex: 1 },
  label: { display: 'block', fontSize: 12, color: '#888', marginBottom: 6, letterSpacing: 1, textTransform: 'uppercase' },

  input: { width: '100%', background: '#111', border: '1px solid #2A2A2A', borderRadius: 10, padding: '10px 14px', color: '#F5F5F5', fontSize: 14, marginBottom: 12, boxSizing: 'border-box', outline: 'none' },
  textarea: { width: '100%', background: '#111', border: '1px solid #2A2A2A', borderRadius: 10, padding: '10px 14px', color: '#F5F5F5', fontSize: 14, marginBottom: 12, boxSizing: 'border-box', resize: 'vertical', outline: 'none', fontFamily: 'inherit' },

  keywordRow: { display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' },
  optionRow: { display: 'flex', gap: 10, marginBottom: 8, alignItems: 'center' },

  bottomBar: { display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 32, padding: '20px 0', borderTop: '1px solid #2A2A2A' },

  toast: { position: 'fixed', top: 20, right: 20, background: '#1A1A1A', border: '1px solid #2A2A2A', borderRadius: 12, padding: '12px 20px', zIndex: 9999, fontSize: 14, boxShadow: '0 8px 32px rgba(0,0,0,0.4)' },

  // Buttons
  btnPrimary: { background: '#E94560', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 20px', fontWeight: 700, cursor: 'pointer', fontSize: 14 },
  btnSecondary: { background: '#2A2A2A', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 20px', fontWeight: 600, cursor: 'pointer', fontSize: 14 },
  btnGhost: { background: 'transparent', color: '#888', border: 'none', cursor: 'pointer', fontSize: 14, padding: '8px 12px' },
  btnGreen: { background: '#2D6A4F', color: '#00F5D4', border: '1px solid #00F5D4', borderRadius: 10, padding: '10px 20px', fontWeight: 700, cursor: 'pointer', fontSize: 14 },
  btnGreenSm: { background: '#2D6A4F', color: '#00F5D4', border: '1px solid #00F5D4', borderRadius: 8, padding: '6px 12px', fontWeight: 600, cursor: 'pointer', fontSize: 12 },
  btnOrange: { background: '#774936', color: '#FF6B35', border: '1px solid #FF6B35', borderRadius: 8, padding: '6px 12px', fontWeight: 600, cursor: 'pointer', fontSize: 12 },
  btnOutline: { background: 'transparent', color: '#888', border: '1px solid #2A2A2A', borderRadius: 8, padding: '8px 14px', cursor: 'pointer', fontSize: 13, marginTop: 4 },
  btnOutlineLarge: { width: '100%', background: 'transparent', color: '#888', border: '2px dashed #2A2A2A', borderRadius: 12, padding: '16px', cursor: 'pointer', fontSize: 14, marginBottom: 8 },
  btnOutlineSmall: { background: 'transparent', color: '#888', border: '1px solid #2A2A2A', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 12 },
  btnDanger: { background: 'transparent', color: '#E94560', border: '1px solid #E94560', borderRadius: 8, padding: '4px 10px', cursor: 'pointer', fontSize: 12 },
  btnDangerSm: { background: 'transparent', color: '#E94560', border: '1px solid #E94560', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontSize: 12 },
  error: { color: '#E94560', fontSize: 13, marginBottom: 12 },
};
