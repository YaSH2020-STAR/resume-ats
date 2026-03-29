import { useState, useCallback, useRef } from "react";
import { scoreResume, optimizeResume } from "./api/claude";
import { parsePdfToText } from "./utils/parsePdf";
import { parseExperienceLevel, experienceBadge } from "./utils/parseExperience";
import "./App.css";

// ── Icons (inline SVG to avoid extra deps) ──────────────────────────────────
const Icon = ({ d, size = 18, stroke = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const UploadIcon = () => <Icon d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />;
const ZapIcon = () => <Icon d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />;
const KeyIcon = () => <Icon d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />;
const CheckIcon = () => <Icon d="M20 6L9 17l-5-5" />;
const AlertIcon = () => <Icon d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01" />;
const FileIcon = () => <Icon d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8" />;
const SparkleIcon = () => <Icon d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5z" />;

// ── Score Ring ───────────────────────────────────────────────────────────────
function ScoreRing({ score, size = 120, label }) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 80 ? "#4ade80" : score >= 60 ? "#facc15" : score >= 40 ? "#fb923c" : "#f87171";

  return (
    <div className="score-ring-wrap">
      <svg width={size} height={size} viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
        <circle cx="50" cy="50" r={radius} fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={circumference} strokeDashoffset={offset}
          strokeLinecap="round" transform="rotate(-90 50 50)"
          style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(0.34,1.56,0.64,1)" }} />
        <text x="50" y="46" textAnchor="middle" fill="white" fontSize="20" fontWeight="700" fontFamily="inherit">{score}</text>
        <text x="50" y="60" textAnchor="middle" fill="rgba(255,255,255,0.5)" fontSize="9" fontFamily="inherit">/ 100</text>
      </svg>
      {label && <div className="score-ring-label">{label}</div>}
    </div>
  );
}

// ── Mini Bar ─────────────────────────────────────────────────────────────────
function MiniBar({ label, value }) {
  const color = value >= 80 ? "#4ade80" : value >= 60 ? "#facc15" : value >= 40 ? "#fb923c" : "#f87171";
  return (
    <div className="mini-bar">
      <div className="mini-bar-header">
        <span>{label}</span>
        <span style={{ color }}>{value}%</span>
      </div>
      <div className="mini-bar-track">
        <div className="mini-bar-fill" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}

// ── Tier Badge ───────────────────────────────────────────────────────────────
const tierColors = {
  Excellent: "#4ade80",
  Good: "#a3e635",
  Fair: "#facc15",
  Poor: "#f87171",
};

function TierBadge({ tier }) {
  return (
    <span className="tier-badge" style={{ background: `${tierColors[tier]}22`, color: tierColors[tier], borderColor: `${tierColors[tier]}44` }}>
      {tier}
    </span>
  );
}

// ── Keyword Chip ─────────────────────────────────────────────────────────────
function KeywordChip({ word, missing }) {
  return (
    <span className={`keyword-chip ${missing ? "missing" : "present"}`}>{word}</span>
  );
}

// ── File Drop Zone ───────────────────────────────────────────────────────────
function FileDropZone({ onFile, file }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef();

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) onFile(f);
  }, [onFile]);

  return (
    <div
      className={`drop-zone ${dragging ? "dragging" : ""} ${file ? "has-file" : ""}`}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input ref={inputRef} type="file" accept=".pdf,.txt" hidden
        onChange={(e) => e.target.files[0] && onFile(e.target.files[0])} />
      {file ? (
        <>
          <FileIcon />
          <div className="drop-zone-filename">{file.name}</div>
          <div className="drop-zone-sub">Click to replace</div>
        </>
      ) : (
        <>
          <UploadIcon />
          <div className="drop-zone-title">Drop your resume here</div>
          <div className="drop-zone-sub">PDF or plain text · click to browse</div>
        </>
      )}
    </div>
  );
}

// ── Step indicator ───────────────────────────────────────────────────────────
function Steps({ current }) {
  const steps = ["Upload", "Job Description", "Analysis"];
  return (
    <div className="steps">
      {steps.map((s, i) => (
        <div key={s} className={`step ${i < current ? "done" : i === current ? "active" : ""}`}>
          <div className="step-dot">{i < current ? <CheckIcon /> : i + 1}</div>
          <span>{s}</span>
          {i < steps.length - 1 && <div className="step-line" />}
        </div>
      ))}
    </div>
  );
}

// ── Results Panel ────────────────────────────────────────────────────────────
function ResultsPanel({ scoreData, optimizeData }) {
  const [tab, setTab] = useState("score");

  return (
    <div className="results-panel">
      <div className="results-tabs">
        <button className={tab === "score" ? "active" : ""} onClick={() => setTab("score")}>ATS Score</button>
        {optimizeData && <button className={tab === "optimize" ? "active" : ""} onClick={() => setTab("optimize")}>Optimization</button>}
      </div>

      {tab === "score" && scoreData && (
        <div className="results-body animate-in">
          <div className="score-hero">
            <ScoreRing score={scoreData.ats_score} size={140} />
            <div className="score-hero-meta">
              <div className="score-hero-label">ATS Match Score</div>
              <TierBadge tier={scoreData.match_tier} />
              <p className="score-hero-desc">
                {scoreData.match_tier === "Excellent" && "Outstanding match! Your resume is highly optimized for this role."}
                {scoreData.match_tier === "Good" && "Strong match. A few tweaks could push you to the top."}
                {scoreData.match_tier === "Fair" && "Moderate match. Consider adding missing keywords."}
                {scoreData.match_tier === "Poor" && "Low match. Significant optimization recommended."}
              </p>
            </div>
          </div>

          {scoreData.top_missing_keywords?.length > 0 && (
            <div className="card">
              <div className="card-title"><AlertIcon /> Missing Keywords</div>
              <div className="keyword-grid">
                {scoreData.top_missing_keywords.map((kw) => (
                  <KeywordChip key={kw} word={kw} missing />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "optimize" && optimizeData && (
        <div className="results-body animate-in">
          <div className="score-hero">
            <ScoreRing score={optimizeData.match_score} size={140} />
            <div className="score-hero-meta">
              <div className="score-hero-label">Optimized Match</div>
              <div className="ats-breakdown">
                <MiniBar label="Skills Match" value={optimizeData.ats_breakdown?.skills_match ?? 0} />
                <MiniBar label="Experience Match" value={optimizeData.ats_breakdown?.experience_match ?? 0} />
                <MiniBar label="Title Match" value={optimizeData.ats_breakdown?.title_match ?? 0} />
              </div>
            </div>
          </div>

          {optimizeData.rewritten_headline && (
            <div className="card headline-card">
              <div className="card-title"><SparkleIcon /> Suggested Headline</div>
              <div className="rewritten-headline">"{optimizeData.rewritten_headline}"</div>
            </div>
          )}

          {optimizeData.rewritten_summary && (
            <div className="card">
              <div className="card-title"><SparkleIcon /> Rewritten Summary</div>
              <p className="rewritten-summary">{optimizeData.rewritten_summary}</p>
            </div>
          )}

          {optimizeData.top_3_changes?.length > 0 && (
            <div className="card">
              <div className="card-title"><ZapIcon /> Top 3 Changes</div>
              <ul className="changes-list">
                {optimizeData.top_3_changes.map((c, i) => (
                  <li key={i}><span className="change-num">{i + 1}</span>{c}</li>
                ))}
              </ul>
            </div>
          )}

          {optimizeData.keywords_to_add?.length > 0 && (
            <div className="card">
              <div className="card-title"><KeyIcon /> Keywords to Add</div>
              <div className="keyword-grid">
                {optimizeData.keywords_to_add.map((kw) => (
                  <KeywordChip key={kw} word={kw} missing />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [apiKey, setApiKey] = useState("");
  const [apiKeyStored, setApiKeyStored] = useState(false);
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [error, setError] = useState("");
  const [scoreData, setScoreData] = useState(null);
  const [optimizeData, setOptimizeData] = useState(null);
  const [expLevel, setExpLevel] = useState(null);

  const handleFile = async (file) => {
    setResumeFile(file);
    setError("");
    try {
      let text;
      if (file.type === "application/pdf") {
        text = await parsePdfToText(file);
      } else {
        text = await file.text();
      }
      setResumeText(text);
      setStep(1);
    } catch (e) {
      setError("Could not parse file. Try a plain .txt if PDF fails.");
    }
  };

  const handleAnalyze = async () => {
    if (!resumeText || !jobDescription.trim()) return;
    if (!apiKey.trim()) { setError("Please enter your Anthropic API key."); return; }
    setError("");
    setLoading(true);
    setLoadingMsg("Scoring your resume against the ATS…");

    // Detect experience level
    const lvl = parseExperienceLevel(jobDescription);
    setExpLevel(lvl);

    try {
      const score = await scoreResume(apiKey, resumeText, jobDescription);
      setScoreData(score);
      setStep(2);

      setLoadingMsg("Generating deep optimization insights…");
      const optimize = await optimizeResume(apiKey, resumeText, jobDescription);
      setOptimizeData(optimize);
    } catch (e) {
      setError(e.message || "Something went wrong. Check your API key and try again.");
    } finally {
      setLoading(false);
      setLoadingMsg("");
    }
  };

  const reset = () => {
    setResumeFile(null); setResumeText(""); setJobDescription("");
    setScoreData(null); setOptimizeData(null); setExpLevel(null);
    setStep(0); setError("");
  };

  const badge = expLevel ? experienceBadge(expLevel) : null;

  return (
    <div className="app">
      {/* Background */}
      <div className="bg-grid" />
      <div className="bg-glow" />

      {/* Header */}
      <header className="header">
        <div className="logo">
          <ZapIcon />
          <span>ResumeATS</span>
        </div>
        <div className="header-right">
          {badge && (
            <span className="exp-badge">{badge.emoji} {badge.label}</span>
          )}
          {step > 0 && (
            <button className="btn-ghost" onClick={reset}>Start Over</button>
          )}
        </div>
      </header>

      <main className="main">
        {/* API Key Banner */}
        {!apiKeyStored && (
          <div className="api-banner">
            <KeyIcon />
            <input
              type="password"
              placeholder="Paste your Anthropic API key…"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="api-input"
            />
            <button
              className="btn-primary btn-sm"
              onClick={() => { if (apiKey.trim()) setApiKeyStored(true); }}
            >
              Save Key
            </button>
          </div>
        )}

        <Steps current={step} />

        <div className={`workspace ${step === 2 ? "has-results" : ""}`}>
          {/* Left panel */}
          <div className="left-panel">
            {step === 0 && (
              <div className="panel animate-in">
                <h2 className="panel-title">Upload Your Resume</h2>
                <p className="panel-sub">PDF or plain text, up to 10MB</p>
                <FileDropZone onFile={handleFile} file={resumeFile} />
              </div>
            )}

            {step >= 1 && (
              <div className="panel animate-in">
                <div className="panel-header">
                  <div>
                    <h2 className="panel-title">Job Description</h2>
                    <p className="panel-sub">Paste the full posting for best results</p>
                  </div>
                  <span className="file-chip"><FileIcon /> {resumeFile?.name}</span>
                </div>

                <textarea
                  className="jd-textarea"
                  placeholder="Paste the job description here…"
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  rows={14}
                />

                {error && (
                  <div className="error-box"><AlertIcon /> {error}</div>
                )}

                <div className="action-row">
                  <button className="btn-ghost" onClick={() => setStep(0)}>← Back</button>
                  <button
                    className={`btn-primary ${loading ? "loading" : ""}`}
                    onClick={handleAnalyze}
                    disabled={loading || !jobDescription.trim()}
                  >
                    {loading ? (
                      <><span className="spinner" />{loadingMsg}</>
                    ) : (
                      <><ZapIcon /> Analyze Resume</>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Results panel */}
          {step === 2 && (
            <div className="right-panel animate-in">
              <ResultsPanel scoreData={scoreData} optimizeData={optimizeData} />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
