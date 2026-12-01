import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Code2,
  FileSpreadsheet,
  HeartPulse,
  Languages,
  Loader2,
  Scale,
  Search,
  ShieldAlert,
  Wrench,
} from 'lucide-react';

export const UniversalAcademyPanel: React.FC = () => {
  const [academyTab, setAcademyTab] = useState<'languages' | 'software' | 'office' | 'health' | 'technical' | 'law'>('languages');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [languagesData, setLanguagesData] = useState<any>(null);
  const [technicalData, setTechnicalData] = useState<any>(null);
  const [lawData, setLawData] = useState<any>(null);
  const [officeData, setOfficeData] = useState<any>(null);
  const [healthData, setHealthData] = useState<any>(null);
  const [softwareData, setSoftwareData] = useState<any>(null);
  const [officeAppFilter, setOfficeAppFilter] = useState<'all' | 'excel' | 'word' | 'powerpoint' | 'outlook'>('excel');
  const [selectedFormulaCategory, setSelectedFormulaCategory] = useState<string>('ALL');
  const [officeFormulaSearch, setOfficeFormulaSearch] = useState<string>('');
  const [healthCategoryFilter, setHealthCategoryFilter] = useState<string>('all');
  const [healthSearch, setHealthSearch] = useState<string>('');
  const [softwarePlatformFilter, setSoftwarePlatformFilter] = useState<string>('all');
  const [softwareSearch, setSoftwareSearch] = useState<string>('');

  // Interactive Language Academy state
  const [selectedDialectId, setSelectedDialectId] = useState<string>('kananci');
  const [sentenceSubject, setSentenceSubject] = useState<'ni' | 'mu' | 'su' | 'ka' | 'ki'>('ni');
  const [sentenceTense, setSentenceTense] = useState<'present' | 'past' | 'future'>('present');
  const [sentenceVerb, setSentenceVerb] = useState('koyo ilimi da fasaha');
  const [builtSentence, setBuiltSentence] = useState<{ hausa: string; structure: string } | null>(null);
  const [exerciseAnswers, setExerciseAnswers] = useState<Record<string, string>>({});
  const [exerciseFeedback, setExerciseFeedback] = useState<
    Record<string, { correct: boolean; explanation?: string; expectedAnswer?: string }>
  >({});

  // Technical & Law selectors
  const [selectedTechId, setSelectedTechId] = useState<string>('domain-a-electrical');
  const [selectedLawId, setSelectedLawId] = useState<string>('ng-cfrn-1999');

  // Unified Academy Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchHits, setSearchHits] = useState<any[] | null>(null);

  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      setLoading(true);
      try {
        const [langRes, techRes, lawRes, officeRes, healthRes, softwareRes] = await Promise.all([
          fetch('/api/academy/languages').then((r) => r.json()),
          fetch('/api/academy/technical').then((r) => r.json()),
          fetch('/api/academy/law').then((r) => r.json()),
          fetch('/api/academy/office').then((r) => r.json()),
          fetch('/api/academy/health').then((r) => r.json()),
          fetch('/api/academy/software').then((r) => r.json()),
        ]);
        if (!active) return;
        setLanguagesData(langRes);
        setTechnicalData(techRes);
        setLawData(lawRes);
        setOfficeData(officeRes);
        setHealthData(healthRes);
        setSoftwareData(softwareRes);
        setError(null);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load Academy data.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadAll();
    return () => {
      active = false;
    };
  }, []);

  const handleBuildHausaSentence = async () => {
    const res = await fetch('/api/academy/languages/exercise', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sentenceRequest: {
          subjectKey: sentenceSubject,
          tense: sentenceTense,
          verbPhrase: sentenceVerb,
        },
      }),
    });
    const data = await res.json();
    if (data.sentence) setBuiltSentence(data.sentence);
  };

  const handleGradeExercise = async (exerciseId: string) => {
    const answer = exerciseAnswers[exerciseId] || '';
    if (!answer) return;
    const res = await fetch('/api/academy/languages/exercise', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ exerciseId, answer }),
    });
    const data = await res.json();
    if (data.success) {
      setExerciseFeedback((prev) => ({
        ...prev,
        [exerciseId]: {
          correct: Boolean(data.correct),
          explanation: data.explanation,
          expectedAnswer: data.expectedAnswer,
        },
      }));
    }
  };

  const handleSearchAcademy = async () => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchHits(null);
      return;
    }
    const res = await fetch(`/api/academy/search?q=${encodeURIComponent(q)}`);
    const data = await res.json();
    if (data.success) setSearchHits(data.hits || []);
  };

  if (loading) {
    return (
      <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-8 flex items-center justify-center space-x-2 text-xs text-stone-600 dark:text-stone-400">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading M2 Universal Knowledge Academy...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-500/10 border border-red-500/40 rounded-xl p-4 text-xs text-red-700 dark:text-red-300">
        {error}
      </div>
    );
  }

  const selectedDialect =
    languagesData?.dialects?.find((d: any) => d.id === selectedDialectId) || languagesData?.dialects?.[0];
  const selectedTech =
    technicalData?.domains?.find((d: any) => d.id === selectedTechId) || technicalData?.domains?.[0];
  const selectedLaw = lawData?.entries?.find((e: any) => e.id === selectedLawId) || lawData?.entries?.[0];

  return (
    <div className="space-y-5">
      {/* Academy Header & Unified Search */}
      <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              M2 Universal Knowledge Academy
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Hausa & Languages · Software & App Dev (Web/Android/iOS) · MS Office & Excel · HIV, PMTCT & Immunization · 8 Tech Domains · Law
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              onClick={() => setAcademyTab('languages')}
              className={`px-3 py-1.5 rounded-lg border flex items-center space-x-1.5 transition-colors whitespace-nowrap shrink-0 ${
                academyTab === 'languages'
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100 font-semibold'
                  : 'bg-stone-300/60 dark:bg-[#181818] text-stone-700 dark:text-stone-300 border-stone-400/50 dark:border-stone-700'
              }`}
            >
              <Languages className="w-3.5 h-3.5" />
              <span>Language Academy</span>
            </button>
            <button
              onClick={() => setAcademyTab('software')}
              className={`px-3 py-1.5 rounded-lg border flex items-center space-x-1.5 transition-colors whitespace-nowrap shrink-0 ${
                academyTab === 'software'
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100 font-semibold'
                  : 'bg-stone-300/60 dark:bg-[#181818] text-stone-700 dark:text-stone-300 border-stone-400/50 dark:border-stone-700'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Software & App Dev</span>
            </button>
            <button
              onClick={() => setAcademyTab('office')}
              className={`px-3 py-1.5 rounded-lg border flex items-center space-x-1.5 transition-colors whitespace-nowrap shrink-0 ${
                academyTab === 'office'
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100 font-semibold'
                  : 'bg-stone-300/60 dark:bg-[#181818] text-stone-700 dark:text-stone-300 border-stone-400/50 dark:border-stone-700'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>MS Office & Excel</span>
            </button>
            <button
              onClick={() => setAcademyTab('health')}
              className={`px-3 py-1.5 rounded-lg border flex items-center space-x-1.5 transition-colors whitespace-nowrap shrink-0 ${
                academyTab === 'health'
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100 font-semibold'
                  : 'bg-stone-300/60 dark:bg-[#181818] text-stone-700 dark:text-stone-300 border-stone-400/50 dark:border-stone-700'
              }`}
            >
              <HeartPulse className="w-3.5 h-3.5" />
              <span>HIV, Maternal & Vaccines</span>
            </button>
            <button
              onClick={() => setAcademyTab('technical')}
              className={`px-3 py-1.5 rounded-lg border flex items-center space-x-1.5 transition-colors whitespace-nowrap shrink-0 ${
                academyTab === 'technical'
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100 font-semibold'
                  : 'bg-stone-300/60 dark:bg-[#181818] text-stone-700 dark:text-stone-300 border-stone-400/50 dark:border-stone-700'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>8 Tech Domains</span>
            </button>
            <button
              onClick={() => setAcademyTab('law')}
              className={`px-3 py-1.5 rounded-lg border flex items-center space-x-1.5 transition-colors whitespace-nowrap shrink-0 ${
                academyTab === 'law'
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100 font-semibold'
                  : 'bg-stone-300/60 dark:bg-[#181818] text-stone-700 dark:text-stone-300 border-stone-400/50 dark:border-stone-700'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Constitution & Law</span>
            </button>
          </div>
        </div>

        {/* Cross-Academy Provenance Search */}
        <div className="flex gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearchAcademy()}
            placeholder="Search HIV/PMTCT, ANC/PNC, Immunization, Tiyat/Breastfeeding, Excel formulas, Word, Hausa dialects, or CFRN..."
            className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818] text-stone-900 dark:text-stone-100"
          />
          <button
            onClick={handleSearchAcademy}
            className="px-4 py-1.5 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-semibold flex items-center space-x-1"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search Index</span>
          </button>
        </div>

        {searchHits && (
          <div className="p-3 rounded-lg bg-stone-300/50 dark:bg-[#181818] border border-stone-400/50 dark:border-stone-700 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-stone-800 dark:text-stone-200">
              <span>Search Results ({searchHits.length})</span>
              <button onClick={() => setSearchHits(null)} className="underline text-[11px]">
                Clear
              </button>
            </div>
            {searchHits.length === 0 ? (
              <p className="text-xs text-stone-600 dark:text-stone-400">No verified Academy records matched.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {searchHits.slice(0, 6).map((hit: any) => (
                  <div
                    key={hit.id}
                    className="p-2.5 rounded bg-stone-200 dark:bg-[#141414] border border-stone-400/40 dark:border-stone-800 text-xs space-y-1"
                  >
                    <div className="font-bold text-stone-900 dark:text-stone-100">{hit.title}</div>
                    <div className="text-[10px] font-mono text-stone-600 dark:text-stone-400">
                      {hit.subtitle} · {hit.provenance?.verificationStatus}
                    </div>
                    <p className="text-[11px] text-stone-700 dark:text-stone-300 line-clamp-2">{hit.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* SUB-TAB A: UNIVERSAL LANGUAGE ACADEMY */}
      {academyTab === 'languages' && languagesData && (
        <div className="space-y-5">
          {/* Hausa Dialects + Scripts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-stone-200">
                  Hausa Priority · Regional Dialects
                </h4>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-800 dark:text-emerald-300">
                  ha / hau / haus1257
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {languagesData.dialects.map((d: any) => (
                  <button
                    key={d.id}
                    onClick={() => setSelectedDialectId(d.id)}
                    className={`px-2.5 py-1 rounded text-xs font-medium border ${
                      selectedDialect?.id === d.id
                        ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900'
                        : 'bg-stone-300/60 dark:bg-[#181818] text-stone-700 dark:text-stone-300 border-stone-400/40 dark:border-stone-700'
                    }`}
                  >
                    {d.name.split(' ')[0]}
                  </button>
                ))}
              </div>
              {selectedDialect && (
                <div className="p-3.5 rounded-lg bg-stone-300/55 dark:bg-[#181818] border border-stone-400/40 dark:border-stone-700 space-y-2 text-xs">
                  <div className="font-bold text-stone-900 dark:text-stone-100">{selectedDialect.name}</div>
                  <div className="text-[11px] text-stone-600 dark:text-stone-400">Region: {selectedDialect.region}</div>
                  <p className="text-stone-800 dark:text-stone-200">{selectedDialect.phonologicalNotes}</p>
                  <div className="p-2 rounded bg-stone-200 dark:bg-[#141414] font-mono text-[11px]">
                    {selectedDialect.pronounExample}
                  </div>
                  <div className="text-[11px] text-stone-700 dark:text-stone-300">{selectedDialect.vocabularyContrast}</div>
                </div>
              )}
            </div>

            {/* Hausa Sentence Builder */}
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-stone-200">
                Interactive Hausa TAM Sentence Builder
              </h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <select
                  value={sentenceSubject}
                  onChange={(e) => setSentenceSubject(e.target.value as any)}
                  className="px-2.5 py-1.5 rounded border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818]"
                >
                  <option value="ni">Ni (1sg — I)</option>
                  <option value="ki">Ke / Ki (2sg fem — You f.)</option>
                  <option value="ka">Kai / Ka (2sg masc — You m.)</option>
                  <option value="mu">Mu (1pl — We)</option>
                  <option value="su">Su (3pl — They)</option>
                </select>
                <select
                  value={sentenceTense}
                  onChange={(e) => setSentenceTense(e.target.value as any)}
                  className="px-2.5 py-1.5 rounded border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818]"
                >
                  <option value="present">Progressive (Ina / Kina)</option>
                  <option value="past">Completive (Na / Kin)</option>
                  <option value="future">Future (Zan / Za ki)</option>
                </select>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={sentenceVerb}
                  onChange={(e) => setSentenceVerb(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs rounded border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818]"
                  placeholder="Hausa verbal noun/verb (e.g., karatu, bincike)"
                />
                <button
                  onClick={handleBuildHausaSentence}
                  className="px-3.5 py-1.5 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-semibold"
                >
                  Build
                </button>
              </div>
              {builtSentence && (
                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-600/30 text-xs space-y-1">
                  <div className="font-bold text-emerald-900 dark:text-emerald-200">{builtSentence.hausa}</div>
                  <div className="text-[11px] font-mono text-stone-600 dark:text-stone-400">{builtSentence.structure}</div>
                </div>
              )}

              {/* Boko Script Special Consonants */}
              <div className="pt-2 border-t border-stone-300 dark:border-stone-800 space-y-1.5">
                <div className="text-[11px] font-semibold text-stone-800 dark:text-stone-200">
                  Boko Hooked Letters (Orthographic Standard):
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                  {languagesData.scripts?.[0]?.specialCharacters?.slice(0, 6).map((ch: any) => (
                    <div key={ch.symbol} className="p-1.5 rounded bg-stone-300/50 dark:bg-[#181818] border border-stone-400/30 dark:border-stone-800">
                      <span className="font-bold text-stone-900 dark:text-stone-100">{ch.symbol}</span> ·{' '}
                      <span className="text-stone-600 dark:text-stone-400">{ch.example}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Graded Exercises */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-stone-200">
              Interactive Graded Hausa Exercises
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {languagesData.exercises.map((ex: any) => {
                const fb = exerciseFeedback[ex.id];
                return (
                  <div
                    key={ex.id}
                    className="p-3.5 rounded-lg bg-stone-300/50 dark:bg-[#181818] border border-stone-400/40 dark:border-stone-700 space-y-2 text-xs"
                  >
                    <div className="font-semibold text-stone-900 dark:text-stone-100">{ex.prompt}</div>
                    <div className="text-[11px] text-stone-600 dark:text-stone-400">Hint: {ex.hint}</div>
                    <div className="space-y-1">
                      {ex.choices.map((c: string) => (
                        <label key={c} className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="radio"
                            name={ex.id}
                            checked={exerciseAnswers[ex.id] === c}
                            onChange={() => setExerciseAnswers((p) => ({ ...p, [ex.id]: c }))}
                          />
                          <span>{c}</span>
                        </label>
                      ))}
                    </div>
                    <button
                      onClick={() => handleGradeExercise(ex.id)}
                      className="px-3 py-1 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-[11px] font-semibold"
                    >
                      Check Answer
                    </button>
                    {fb && (
                      <div
                        className={`p-2 rounded text-[11px] ${
                          fb.correct
                            ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                            : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        <strong>{fb.correct ? 'Correct!' : `Expected: ${fb.expectedAnswer}`}</strong> — {fb.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Global ISO 639 & Glottolog Catalog with Honest Capability Limits */}
          <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-stone-200">
              Nigerian & Global Language Catalog (ISO 639-1 / ISO 639-3 / Glottolog + Honest Limits)
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-stone-300 dark:border-stone-800 text-[11px] text-stone-600 dark:text-stone-400">
                    <th className="py-2 pr-3">Language</th>
                    <th className="py-2 pr-3">Codes (ISO / Glottolog)</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Honest Capability & Limitation Disclosure</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-300/60 dark:divide-stone-800">
                  {languagesData.globalCatalog.map((lang: any) => (
                    <tr key={lang.iso639_3}>
                      <td className="py-2 pr-3 font-semibold text-stone-900 dark:text-stone-100">
                        {lang.name} <span className="text-stone-500 font-normal">({lang.nativeName})</span>
                      </td>
                      <td className="py-2 pr-3 font-mono text-[11px]">
                        {lang.iso639_1} / {lang.iso639_3} / {lang.glottolog}
                      </td>
                      <td className="py-2 pr-3">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-stone-300 dark:bg-stone-800">
                          {lang.supportTier}
                        </span>
                      </td>
                      <td className="py-2 text-[11px] text-stone-700 dark:text-stone-300">
                        {lang.honestLimitationDisclosure}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB B: 8 TECHNICAL & ENGINEERING DOMAINS */}
      {academyTab === 'technical' && technicalData && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-2">
            {technicalData.domains.map((dom: any) => (
              <button
                key={dom.id}
                onClick={() => setSelectedTechId(dom.id)}
                className={`w-full text-left p-3 rounded-xl border text-xs transition-colors ${
                  selectedTech?.id === dom.id
                    ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900'
                    : 'bg-stone-200 dark:bg-[#141414] text-stone-800 dark:text-stone-200 border-stone-300 dark:border-stone-800'
                }`}
              >
                <div className="font-mono text-[10px] opacity-75">Domain {dom.domainCode}</div>
                <div className="font-bold mt-0.5">{dom.title}</div>
              </button>
            ))}
          </div>

          {selectedTech && (
            <div className="lg:col-span-8 bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
              <div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-stone-300 dark:bg-stone-800">
                  Domain {selectedTech.domainCode} · {selectedTech.provenance?.source}
                </span>
                <h4 className="text-base font-bold text-stone-900 dark:text-stone-100 mt-1">{selectedTech.title}</h4>
                <p className="text-xs text-stone-700 dark:text-stone-300 mt-1">{selectedTech.summary}</p>
              </div>

              {/* Mandatory Safety Warnings */}
              <div className="p-4 rounded-xl bg-amber-500/15 dark:bg-amber-950/30 border border-amber-600/40 space-y-2 text-xs">
                <div className="font-bold text-amber-900 dark:text-amber-200 flex items-center space-x-1.5">
                  <ShieldAlert className="w-4 h-4" />
                  <span>MANDATORY SAFETY WARNINGS & PPE CHECKLIST</span>
                </div>
                <ul className="list-disc pl-5 space-y-1 text-amber-950 dark:text-amber-100">
                  {selectedTech.mandatorySafetyWarnings.map((w: string, i: number) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
                <div className="pt-1 border-t border-amber-600/30 text-[11px]">
                  <strong>Required PPE:</strong> {selectedTech.ppeChecklist.join(' · ')}
                </div>
              </div>

              {/* Diagnostic Workflow */}
              <div className="space-y-1.5 text-xs">
                <div className="font-bold text-stone-900 dark:text-stone-100">Systematic Diagnostic Workflow:</div>
                <ul className="space-y-1 text-stone-700 dark:text-stone-300">
                  {selectedTech.diagnosticWorkflow.map((step: string, i: number) => (
                    <li key={i} className="p-2 rounded bg-stone-300/50 dark:bg-[#181818]">
                      {step}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Symptom Troubleshooting Tree */}
              <div className="space-y-2 text-xs">
                <div className="font-bold text-stone-900 dark:text-stone-100">Symptom Troubleshooting Tree:</div>
                {selectedTech.symptomTroubleshootingTree.map((item: any, idx: number) => (
                  <div key={idx} className="p-3 rounded-lg bg-stone-300/50 dark:bg-[#181818] border border-stone-400/40 dark:border-stone-700 space-y-1">
                    <div className="font-semibold text-stone-900 dark:text-stone-100">Symptom: {item.symptom}</div>
                    <div className="text-[11px] text-stone-600 dark:text-stone-400">
                      Likely causes: {item.likelyCauses.join(', ')}
                    </div>
                    <div className="text-[11px] text-emerald-800 dark:text-emerald-300">
                      Safe check: {item.safeCheck}
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded bg-stone-300/60 dark:bg-[#181818] text-[11px] text-stone-700 dark:text-stone-300">
                <strong>Non-Fabrication Guarantee:</strong> {selectedTech.noFabricationPolicyNote}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB C: CONSTITUTION & LAW LIBRARY */}
      {academyTab === 'law' && lawData && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-600/30 text-xs text-amber-900 dark:text-amber-200 flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{lawData.disclaimer}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 space-y-2">
              {lawData.entries.map((entry: any) => (
                <button
                  key={entry.id}
                  onClick={() => setSelectedLawId(entry.id)}
                  className={`w-full text-left p-3 rounded-xl border text-xs space-y-1 transition-colors ${
                    selectedLaw?.id === entry.id
                      ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900'
                      : 'bg-stone-200 dark:bg-[#141414] text-stone-800 dark:text-stone-200 border-stone-300 dark:border-stone-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{entry.country}</span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20">
                      {entry.versionStatus}
                    </span>
                  </div>
                  <div className="text-[11px] opacity-85 line-clamp-2">{entry.title}</div>
                </button>
              ))}
            </div>

            {selectedLaw && (
              <div className="lg:col-span-8 bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30">
                    {selectedLaw.versionStatus}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-stone-300 dark:bg-stone-800">
                    Effective: {selectedLaw.effectiveDate}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-stone-300 dark:bg-stone-800">
                    {selectedLaw.jurisdiction}
                  </span>
                </div>

                <div>
                  <h4 className="text-base font-bold text-stone-900 dark:text-stone-100">{selectedLaw.title}</h4>
                  <div className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                    Amended through: {selectedLaw.amendedThrough}
                  </div>
                  <p className="text-xs text-stone-800 dark:text-stone-200 mt-2 leading-relaxed">
                    {selectedLaw.overview}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-stone-900 dark:text-stone-100">
                    Chapters & Constitutional Provisions:
                  </div>
                  {selectedLaw.chaptersOrParts.map((ch: any) => (
                    <div
                      key={ch.sectionRef}
                      className="p-3 rounded-lg bg-stone-300/50 dark:bg-[#181818] border border-stone-400/40 dark:border-stone-700 space-y-1.5 text-xs"
                    >
                      <div className="font-bold text-stone-900 dark:text-stone-100">
                        {ch.sectionRef} — {ch.heading}
                      </div>
                      <p className="text-stone-700 dark:text-stone-300">{ch.summary}</p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {ch.keyRightsOrPowers.map((r: string, i: number) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded bg-stone-200 dark:bg-[#141414] border border-stone-400/40 dark:border-stone-800 text-[10px]"
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {selectedLaw.alterationOrReformNotes?.length > 0 && (
                  <div className="p-3.5 rounded-lg bg-stone-300/60 dark:bg-[#181818] space-y-1 text-xs">
                    <div className="font-bold text-stone-900 dark:text-stone-100 flex items-center space-x-1">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Alterations, Electoral & Comparative Notes:</span>
                    </div>
                    <ul className="list-disc pl-5 space-y-1 text-[11px] text-stone-700 dark:text-stone-300">
                      {selectedLaw.alterationOrReformNotes.map((n: string, i: number) => (
                        <li key={i}>{n}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="text-[11px] text-stone-600 dark:text-stone-400 font-mono flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Provenance: {selectedLaw.provenance?.originalReference}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB D: COMPLETE MICROSOFT OFFICE & EXCEL ACADEMY */}
      {academyTab === 'office' && officeData && (() => {
        const visibleGuides = (officeData.guides || []).filter((g: any) =>
          officeAppFilter === 'all' ? true : g.appId === officeAppFilter
        );
        const searchLower = officeFormulaSearch.trim().toLowerCase();
        const filteredFormulas = (officeData.formulas || []).filter((f: any) => {
          const catOk = selectedFormulaCategory === 'ALL' || f.category === selectedFormulaCategory;
          if (!catOk) return false;
          if (!searchLower) return true;
          return `${f.name} ${f.category} ${f.syntax} ${f.purposeEn} ${f.purposeHa}`
            .toLowerCase()
            .includes(searchLower);
        });

        return (
          <div className="space-y-5">
            {/* Suite Application Filter */}
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-stone-200">
                    Microsoft Office & 365 Mastery ({officeData.totalFormulas} Excel Formulas · {officeData.totalGuides} Suite Guides)
                  </h4>
                  <p className="text-[11px] text-stone-600 dark:text-stone-400">
                    Complete bilingual reference (English + Hausa) covering Excel, Word, PowerPoint, Outlook, Access, OneNote & Publisher.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {(
                    [
                      ['excel', 'Microsoft Excel'],
                      ['word', 'Microsoft Word'],
                      ['powerpoint', 'PowerPoint'],
                      ['outlook', 'Outlook / Access / 365'],
                      ['all', 'All Apps'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setOfficeAppFilter(id)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium ${
                        officeAppFilter === id
                          ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900'
                          : 'bg-stone-300/60 dark:bg-[#181818] text-stone-700 dark:text-stone-300 border-stone-400/50 dark:border-stone-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Suite App Modules, Shortcuts & Troubleshooting */}
              <div className="grid grid-cols-1 gap-4">
                {visibleGuides.map((guide: any) => (
                  <div
                    key={guide.id}
                    className="p-4 rounded-xl bg-stone-300/45 dark:bg-[#181818] border border-stone-400/40 dark:border-stone-700 space-y-3"
                  >
                    <div>
                      <div className="text-sm font-bold text-stone-900 dark:text-stone-100">{guide.title}</div>
                      <div className="text-[11px] text-emerald-800 dark:text-emerald-300 font-medium">{guide.hausaTitle}</div>
                      <p className="text-xs text-stone-700 dark:text-stone-300 mt-1">{guide.summary}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {guide.coreModules?.map((mod: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-3 rounded-lg bg-stone-200 dark:bg-[#141414] border border-stone-400/30 dark:border-stone-800 text-xs space-y-1"
                        >
                          <div className="font-bold text-stone-900 dark:text-stone-100">{mod.topic}</div>
                          <p className="text-[11px] text-stone-700 dark:text-stone-300">{mod.details}</p>
                          <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
                            <strong>Hausa:</strong> {mod.hausaNote}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      <div className="p-3 rounded-lg bg-stone-200 dark:bg-[#141414] border border-stone-400/30 dark:border-stone-800 text-xs space-y-1.5">
                        <div className="font-bold text-stone-900 dark:text-stone-100">Essential Shortcuts</div>
                        <div className="space-y-1">
                          {guide.essentialShortcuts?.map((s: any, i: number) => (
                            <div key={i} className="flex items-start justify-between gap-2 text-[11px]">
                              <span className="font-mono font-semibold text-stone-900 dark:text-stone-100 shrink-0">
                                {s.shortcut}
                              </span>
                              <span className="text-stone-600 dark:text-stone-400 text-right">{s.action}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="p-3 rounded-lg bg-stone-200 dark:bg-[#141414] border border-stone-400/30 dark:border-stone-800 text-xs space-y-1.5">
                        <div className="font-bold text-stone-900 dark:text-stone-100">Common Issues & Fixes</div>
                        <div className="space-y-1.5">
                          {guide.commonPitfallsAndFixes?.map((p: any, i: number) => (
                            <div key={i} className="text-[11px] space-y-0.5">
                              <div className="font-semibold text-amber-800 dark:text-amber-300">{p.issue}</div>
                              <div className="text-stone-700 dark:text-stone-300">{p.solution}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Complete Excel Formulas Reference Catalog */}
            {(officeAppFilter === 'excel' || officeAppFilter === 'all') && (
              <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-stone-200">
                      Complete Excel Formulas Reference ({filteredFormulas.length} shown of {officeData.totalFormulas})
                    </h4>
                    <p className="text-[11px] text-stone-600 dark:text-stone-400">
                      Filter by formula category or search any function (e.g., XLOOKUP, SUMIFS, IFERROR, DATEDIF, PMT, FILTER).
                    </p>
                  </div>
                  <input
                    type="text"
                    value={officeFormulaSearch}
                    onChange={(e) => setOfficeFormulaSearch(e.target.value)}
                    placeholder="Filter formulas by name or Hausa/English purpose..."
                    className="px-3 py-1.5 text-xs rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818] text-stone-900 dark:text-stone-100 md:w-72"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <button
                    onClick={() => setSelectedFormulaCategory('ALL')}
                    className={`px-2.5 py-1 rounded border ${
                      selectedFormulaCategory === 'ALL'
                        ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 font-semibold'
                        : 'bg-stone-300/60 dark:bg-[#181818] text-stone-700 dark:text-stone-300 border-stone-400/40 dark:border-stone-700'
                    }`}
                  >
                    All Categories ({officeData.totalFormulas})
                  </button>
                  {(officeData.categories || []).map((cat: string) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedFormulaCategory(cat)}
                      className={`px-2.5 py-1 rounded border ${
                        selectedFormulaCategory === cat
                          ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 font-semibold'
                          : 'bg-stone-300/60 dark:bg-[#181818] text-stone-700 dark:text-stone-300 border-stone-400/40 dark:border-stone-700'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[540px] overflow-y-auto pr-1">
                  {filteredFormulas.map((f: any) => (
                    <div
                      key={`${f.category}-${f.name}`}
                      className="p-3.5 rounded-lg bg-stone-300/50 dark:bg-[#181818] border border-stone-400/40 dark:border-stone-700 space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-stone-900 dark:text-stone-100">={f.name}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-stone-200 dark:bg-[#141414] text-stone-600 dark:text-stone-400">
                          {f.category}
                        </span>
                      </div>
                      <div className="p-2 rounded bg-stone-200 dark:bg-[#141414] font-mono text-[11px] text-stone-800 dark:text-stone-200 overflow-x-auto">
                        {f.syntax}
                      </div>
                      <p className="text-[11px] text-stone-800 dark:text-stone-200">{f.purposeEn}</p>
                      <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
                        <strong>Hausa:</strong> {f.purposeHa}
                      </p>
                      <div className="text-[11px] font-mono text-stone-600 dark:text-stone-400">
                        Example: <span className="text-stone-900 dark:text-stone-100">{f.example}</span>
                      </div>
                      {f.notes && (
                        <div className="text-[10px] text-amber-800 dark:text-amber-300">Note: {f.notes}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* SUB-TAB E: CLINICAL, HIV/PMTCT, MATERNAL, THEATRE & IMMUNIZATION ACADEMY */}
      {academyTab === 'health' && healthData && (() => {
        const qLower = healthSearch.trim().toLowerCase();
        const filteredModules = (healthData.modules || []).filter((m: any) => {
          const catMatch = healthCategoryFilter === 'all' || m.category === healthCategoryFilter;
          if (!catMatch) return false;
          if (!qLower) return true;
          return `${m.title} ${m.hausaTitle} ${m.summaryEn} ${m.summaryHa} ${(m.keyProtocols || [])
            .map((k: any) => `${k.topic} ${k.details} ${k.hausaSummary}`)
            .join(' ')}`
            .toLowerCase()
            .includes(qLower);
        });
        const filteredSchedule = (healthData.schedule || []).filter((s: any) => {
          if (!qLower) return true;
          return `${s.ageGroup} ${s.vaccines} ${s.targetDiseases} ${s.hausaNote}`.toLowerCase().includes(qLower);
        });

        return (
          <div className="space-y-5">
            {/* Explicit Clinical Safety Notice */}
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-600/35 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Clinical Educational Reference</div>
                <p className="mt-0.5 leading-relaxed">{healthData.disclaimer}</p>
              </div>
            </div>

            {/* Category Filters & Search */}
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                    HIV/AIDS, PMTCT, ANC/PNC, Operating Theatre, Breastfeeding & Complete Immunization
                  </h4>
                  <div className="text-[11px] text-stone-600 dark:text-stone-400 mt-0.5 tabular-nums">
                    {healthData.totalModules} Clinical Modules · {healthData.totalScheduleEntries} EPI Immunization Stages · Bilingual English & Hausa
                  </div>
                </div>
                <input
                  type="text"
                  value={healthSearch}
                  onChange={(e) => setHealthSearch(e.target.value)}
                  placeholder="Filter clinical protocols or vaccines (e.g. TLD, PMTCT, ANC, C-Section, Colostrum, BCG, Cold Chain)..."
                  className="px-3 py-1.5 text-xs rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818] text-stone-900 dark:text-stone-100 lg:w-80"
                />
              </div>

              <div className="flex flex-wrap gap-1.5 text-xs">
                {(
                  [
                    ['all', 'All Topics'],
                    ['hiv_aids', 'HIV / AIDS'],
                    ['pmtct_anc_pnc', 'PMTCT, ANC & PNC'],
                    ['maternal_surgery_theatre', 'Theatre (Tiyat) & Labor'],
                    ['breastfeeding_nutrition', 'Breastfeeding'],
                    ['immunization_vaccines', 'Immunization & Cold Chain'],
                  ] as const
                ).map(([catId, label]) => (
                  <button
                    key={catId}
                    onClick={() => setHealthCategoryFilter(catId)}
                    className={`px-3 py-1.5 rounded-lg border text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      healthCategoryFilter === catId
                        ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 font-semibold'
                        : 'bg-stone-300/60 dark:bg-[#181818] text-stone-700 dark:text-stone-300 border-stone-400/50 dark:border-stone-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Clinical Modules (clean hairline divider layout without static pill clutter) */}
              <div className="divide-y divide-stone-300 dark:divide-stone-800">
                {filteredModules.map((mod: any) => (
                  <div key={mod.id} className="py-5 first:pt-2 last:pb-1 space-y-3">
                    <div>
                      <div className="text-[11px] text-stone-600 dark:text-stone-400">
                        {mod.provenance?.source} · Verified Standard · English & Hausa
                      </div>
                      <h5 className="text-sm font-bold text-stone-900 dark:text-stone-100 mt-1">{mod.title}</h5>
                      <div className="text-xs font-medium text-emerald-800 dark:text-emerald-300 mt-0.5">
                        {mod.hausaTitle}
                      </div>
                      <p className="text-xs text-stone-800 dark:text-stone-200 mt-1.5 leading-relaxed">{mod.summaryEn}</p>
                      <p className="text-xs text-stone-700 dark:text-stone-300 mt-1 leading-relaxed">{mod.summaryHa}</p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                      {(mod.keyProtocols || []).map((proto: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-lg bg-stone-300/45 dark:bg-[#181818] border border-stone-400/35 dark:border-stone-700 space-y-1.5 text-xs"
                        >
                          <div className="font-bold text-stone-900 dark:text-stone-100">{proto.topic}</div>
                          <p className="text-[11px] text-stone-800 dark:text-stone-200 leading-relaxed">{proto.details}</p>
                          <p className="text-[11px] text-emerald-800 dark:text-emerald-300 leading-relaxed">
                            <strong>Hausa:</strong> {proto.hausaSummary}
                          </p>
                        </div>
                      ))}
                    </div>

                    {mod.clinicalRedFlagsAndSafety?.length > 0 && (
                      <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-[11px] text-red-900 dark:text-red-200 space-y-1">
                        <div className="font-bold flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Critical Red Flags & Clinical Safety</span>
                        </div>
                        <ul className="list-disc pl-5 space-y-0.5">
                          {mod.clinicalRedFlagsAndSafety.map((flag: string, i: number) => (
                            <li key={i}>{flag}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Complete EPI / NPI Routine Immunization Schedule Table */}
            {(healthCategoryFilter === 'all' || healthCategoryFilter === 'immunization_vaccines') && (
              <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-3">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-stone-200">
                    Complete Routine Immunization Schedule (Birth to Adult · WHO EPI / Nigeria NPI)
                  </h4>
                  <p className="text-[11px] text-stone-600 dark:text-stone-400 mt-0.5">
                    Cold Chain Target: +2°C to +8°C · Read VVM Stages 1–2 only · Check Shake Test for freeze-sensitive liquid vials.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className="border-b border-stone-300 dark:border-stone-800 text-[11px] text-stone-600 dark:text-stone-400">
                        <th className="py-2 pr-3">Age / Contact</th>
                        <th className="py-2 pr-3">Vaccines</th>
                        <th className="py-2 pr-3">Target Diseases</th>
                        <th className="py-2 pr-3">Route & Site</th>
                        <th className="py-2">Clinical & Hausa Guidance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-300/60 dark:divide-stone-800">
                      {filteredSchedule.map((row: any, idx: number) => (
                        <tr key={idx} className="align-top">
                          <td className="py-2.5 pr-3 font-semibold text-stone-900 dark:text-stone-100 whitespace-nowrap">
                            {row.ageGroup}
                          </td>
                          <td className="py-2.5 pr-3 font-mono text-[11px] text-stone-900 dark:text-stone-100">
                            {row.vaccines}
                          </td>
                          <td className="py-2.5 pr-3 text-[11px] text-stone-700 dark:text-stone-300">
                            {row.targetDiseases}
                          </td>
                          <td className="py-2.5 pr-3 text-[11px] text-stone-700 dark:text-stone-300">
                            {row.routeAndSite}
                          </td>
                          <td className="py-2.5 text-[11px] space-y-1">
                            <div className="text-stone-800 dark:text-stone-200">{row.clinicalNotes}</div>
                            <div className="text-emerald-800 dark:text-emerald-300">
                              <strong>Hausa:</strong> {row.hausaNote}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* SUB-TAB F: SOFTWARE ENGINEERING & MULTI-PLATFORM APP DEVELOPMENT */}
      {academyTab === 'software' && softwareData && (() => {
        const qLower = softwareSearch.trim().toLowerCase();
        const filteredGuides = (softwareData.guides || []).filter((g: any) => {
          const platMatch = softwarePlatformFilter === 'all' || g.platform === softwarePlatformFilter;
          if (!platMatch) return false;
          if (!qLower) return true;
          return `${g.title} ${g.hausaTitle} ${g.summaryEn} ${g.summaryHa} ${(g.primaryLanguagesAndStacks || []).join(' ')}`
            .toLowerCase()
            .includes(qLower);
        });
        const filteredPatterns = (softwareData.patterns || []).filter((p: any) => {
          const platMatch = softwarePlatformFilter === 'all' || p.platform === softwarePlatformFilter;
          if (!platMatch) return false;
          if (!qLower) return true;
          return `${p.title} ${p.language} ${p.purposeEn} ${p.purposeHa} ${p.architectureFlow}`
            .toLowerCase()
            .includes(qLower);
        });

        return (
          <div className="space-y-5">
            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                    Principal Programming & Multi-Platform App Engineering Academy
                  </h4>
                  <div className="text-[11px] text-stone-600 dark:text-stone-400 mt-0.5 tabular-nums">
                    {softwareData.totalGuides} Platform Blueprints · {softwareData.totalPatterns} Production Code Patterns · Web, Android, iOS, Cross-Platform, Backend, Desktop & AI/DevOps
                  </div>
                </div>
                <input
                  type="text"
                  value={softwareSearch}
                  onChange={(e) => setSoftwareSearch(e.target.value)}
                  placeholder="Search Kotlin, SwiftUI, Next.js, Flutter, FastAPI, Docker, SQL..."
                  className="px-3 py-1.5 text-xs rounded-lg border border-stone-400/60 dark:border-stone-700 bg-stone-300/50 dark:bg-[#181818] text-stone-900 dark:text-stone-100 lg:w-80"
                />
              </div>

              <div className="flex flex-wrap gap-1.5 text-xs">
                {(
                  [
                    ['all', 'All Platforms'],
                    ['web', 'Web & Full-Stack'],
                    ['android', 'Android (Kotlin)'],
                    ['ios', 'iOS (SwiftUI)'],
                    ['cross_platform', 'Flutter & RN'],
                    ['backend_db', 'Backend & DB'],
                    ['desktop_embedded', 'Desktop, IoT & Games'],
                    ['ai_devops_security', 'AI, DevOps & Security'],
                  ] as const
                ).map(([pid, label]) => (
                  <button
                    key={pid}
                    onClick={() => setSoftwarePlatformFilter(pid)}
                    className={`px-3 py-1.5 rounded-lg border text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      softwarePlatformFilter === pid
                        ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 font-semibold'
                        : 'bg-stone-300/60 dark:bg-[#181818] text-stone-700 dark:text-stone-300 border-stone-400/50 dark:border-stone-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-stone-300 dark:divide-stone-800">
                {filteredGuides.map((guide: any) => (
                  <div key={guide.id} className="py-5 first:pt-2 last:pb-1 space-y-3">
                    <div>
                      <h5 className="text-sm font-bold text-stone-900 dark:text-stone-100">{guide.title}</h5>
                      <div className="text-xs font-medium text-emerald-800 dark:text-emerald-300 mt-0.5">
                        {guide.hausaTitle}
                      </div>
                      <p className="text-xs text-stone-800 dark:text-stone-200 mt-1.5 leading-relaxed">{guide.summaryEn}</p>
                      <p className="text-xs text-stone-700 dark:text-stone-300 mt-1 leading-relaxed">{guide.summaryHa}</p>
                    </div>

                    <div className="text-[11px] text-stone-700 dark:text-stone-300">
                      <span className="font-semibold text-stone-900 dark:text-stone-100">Core Stacks: </span>
                      {(guide.primaryLanguagesAndStacks || []).join(' · ')}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                      {(guide.architectureBlueprint || []).map((b: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-lg bg-stone-300/45 dark:bg-[#181818] border border-stone-400/35 dark:border-stone-700 space-y-1 text-xs"
                        >
                          <div className="font-bold text-stone-900 dark:text-stone-100">{b.layer}</div>
                          <p className="text-[11px] text-stone-800 dark:text-stone-200 leading-relaxed">
                            {b.stackAndResponsibility}
                          </p>
                          <p className="text-[11px] text-emerald-800 dark:text-emerald-300 leading-relaxed">
                            <strong>Hausa:</strong> {b.hausaNote}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-[11px]">
                      <div className="p-3 rounded-lg bg-stone-300/40 dark:bg-[#181818] border border-stone-400/30 dark:border-stone-800 space-y-1">
                        <div className="font-bold text-stone-900 dark:text-stone-100">Build & Release Workflow</div>
                        {(guide.buildAndReleaseWorkflow || []).map((step: string, i: number) => (
                          <div key={i} className="text-stone-700 dark:text-stone-300">{step}</div>
                        ))}
                      </div>
                      <div className="p-3 rounded-lg bg-stone-300/40 dark:bg-[#181818] border border-stone-400/30 dark:border-stone-800 space-y-1.5">
                        <div className="font-bold text-stone-900 dark:text-stone-100">Pitfalls & Fixes</div>
                        {(guide.pitfallsAndFixes || []).map((pf: any, i: number) => (
                          <div key={i} className="space-y-0.5">
                            <div className="font-semibold text-amber-800 dark:text-amber-300">{pf.issue}</div>
                            <div className="text-stone-700 dark:text-stone-300">{pf.solution}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-stone-200 dark:bg-[#141414] border border-stone-300 dark:border-stone-800 rounded-xl p-5 space-y-4">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-stone-200">
                  Production Engineering Patterns & Code Templates ({filteredPatterns.length} shown)
                </h4>
                <p className="text-[11px] text-stone-600 dark:text-stone-400">
                  Secure, zero-placeholder reference patterns across Web, Android, iOS, Flutter, React Native, FastAPI, Go, Tauri & Docker.
                </p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {filteredPatterns.map((pat: any) => (
                  <div
                    key={pat.id}
                    className="p-4 rounded-lg bg-stone-300/50 dark:bg-[#181818] border border-stone-400/40 dark:border-stone-700 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-stone-900 dark:text-stone-100">{pat.title}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-stone-200 dark:bg-[#141414] text-stone-700 dark:text-stone-300 shrink-0">
                        {pat.language}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-stone-600 dark:text-stone-400">{pat.architectureFlow}</div>
                    <p className="text-[11px] text-stone-800 dark:text-stone-200">{pat.purposeEn}</p>
                    <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
                      <strong>Hausa:</strong> {pat.purposeHa}
                    </p>
                    <pre className="p-2.5 rounded bg-stone-900 text-stone-100 font-mono text-[10px] overflow-x-auto leading-relaxed">
                      {pat.codeSnippet}
                    </pre>
                    <div className="text-[10px] text-amber-800 dark:text-amber-300">
                      <strong>Security & Edge Note:</strong> {pat.securityAndEdgeNote}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
