import { useEffect, useMemo, useState } from 'react'
import Papa from 'papaparse'
import { BookOpen, ChevronRight, CircleHelp, ClipboardList, Download, GraduationCap, LockKeyhole, LogOut, Plus, RotateCcw, Share2, ShieldCheck, Upload, X } from 'lucide-react'
import { configured, supabase, type Subject, type Chapter, type Question } from './lib/supabase'

type Screen = 'home' | 'chapters' | 'quiz' | 'result' | 'admin'
type CsvRow = Record<string, string>

const demoSubjects: Subject[] = [
  { id: 'demo-immunology', name: '면역학' },
  { id: 'demo-hematology', name: '혈액학' },
  { id: 'demo-microbiology', name: '미생물학' },
  { id: 'demo-physiology', name: '생리학' },
]
const demoChapters: Chapter[] = [
  { id: 'demo-hypersensitivity', subject_id: 'demo-immunology', name: '과민반응' },
  { id: 'demo-antibody', subject_id: 'demo-immunology', name: '항원과 항체' },
  { id: 'demo-complement', subject_id: 'demo-immunology', name: '보체' },
]
const demoQuestions: Question[] = [
  { id: 'd1', chapter_id: 'demo-hypersensitivity', question_text: '과민반응에 대한 설명으로 옳은 것은?', options: ['일차면역반응과 이차면역반응을 가진다.', '면역반응이 과도하게 진행되어 조직 손상을 일으킬 수 있다.', '항원항체 보체가 항상 함께 작용한다.', '알레르겐은 항원으로 작용하지 않는다.', '이상 모두'], answer_index: 1, explanation: '과민반응은 면역반응이 과도하거나 부적절하게 일어나 조직 손상을 유발하는 반응입니다.', sort_order: 1 },
  { id: 'd2', chapter_id: 'demo-hypersensitivity', question_text: '튜베르쿨린 반응에 해당하는 과민반응 유형은?', options: ['Ⅰ형', 'Ⅱ형', 'Ⅲ형', 'Ⅳ형'], answer_index: 3, explanation: '튜베르쿨린 반응은 감작된 T세포가 관여하는 지연형(Ⅳ형) 과민반응입니다.', sort_order: 2 },
  { id: 'd3', chapter_id: 'demo-hypersensitivity', question_text: 'Ⅰ형 과민반응에서 중심적으로 관여하는 항체는?', options: ['IgA', 'IgD', 'IgE', 'IgG'], answer_index: 2, explanation: 'Ⅰ형 과민반응은 IgE와 비만세포가 핵심적으로 관여합니다.', sort_order: 3 },
]

function App() {
  const [subjects, setSubjects] = useState<Subject[]>(demoSubjects)
  const [chapters, setChapters] = useState<Chapter[]>(demoChapters)
  const [questions, setQuestions] = useState<Question[]>(demoQuestions)
  const [screen, setScreen] = useState<Screen>('home')
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null)
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null)
  const [quizQuestions, setQuizQuestions] = useState<Question[]>([])
  const [wrongIds, setWrongIds] = useState<string[]>([])
  const [current, setCurrent] = useState(0)
  const [choice, setChoice] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  const [correctCount, setCorrectCount] = useState(0)
  const [reviewMode, setReviewMode] = useState(false)
  const [admin, setAdmin] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [draftSubject, setDraftSubject] = useState('')
  const [draftChapter, setDraftChapter] = useState('')
  const [draftQuestion, setDraftQuestion] = useState('')
  const [draftOptions, setDraftOptions] = useState(['', '', '', ''])
  const [draftAnswer, setDraftAnswer] = useState('1')
  const [draftExplanation, setDraftExplanation] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)

  const isDemo = !configured
  const activeQuestion = quizQuestions[current]
  const chapterQuestions = useMemo(() => selectedChapter ? questions.filter(q => q.chapter_id === selectedChapter.id).sort((a,b)=>a.sort_order-b.sort_order) : [], [questions, selectedChapter])

  async function loadData() {
    if (!supabase) return
    const [s, c, q] = await Promise.all([
      supabase.from('subjects').select('*').order('name'),
      supabase.from('chapters').select('*').order('created_at'),
      supabase.from('questions').select('*').order('sort_order'),
    ])
    if (s.error || c.error || q.error) { setNotice('데이터를 불러오지 못했습니다. Supabase SQL 설정을 확인해 주세요.'); return }
    setSubjects(s.data ?? [])
    setChapters(c.data ?? [])
    setQuestions((q.data ?? []) as Question[])
  }

  useEffect(() => {
    if (!supabase) return
    loadData()
    supabase.auth.getSession().then(({ data }) => setAdmin(Boolean(data.session)))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setAdmin(Boolean(session)))
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const chapterId = params.get('chapter')
    if (chapterId && chapters.length) {
      const found = chapters.find(c => c.id === chapterId)
      if (found) {
        const subject = subjects.find(s => s.id === found.subject_id)
        if (subject) { setSelectedSubject(subject); setSelectedChapter(found); setScreen('chapters') }
      }
    }
  }, [chapters, subjects])

  function beginQuiz(items: Question[], review = false) {
    if (!items.length) { setNotice('이 단원에는 아직 등록된 문제가 없습니다.'); return }
    setQuizQuestions(items); setCurrent(0); setChoice(null); setChecked(false)
    setWrongIds([]); setCorrectCount(0); setReviewMode(review); setScreen('quiz'); setNotice('')
  }

  function submitAnswer() {
    if (choice === null || checked) return
    setChecked(true)
    if (choice === activeQuestion.answer_index) setCorrectCount(v => v + 1)
    else setWrongIds(v => [...v, activeQuestion.id])
  }

  function nextQuestion() {
    if (current + 1 < quizQuestions.length) { setCurrent(v => v + 1); setChoice(null); setChecked(false) }
    else {
      setScreen('result')
      if (supabase && selectedChapter) {
        const token = localStorage.getItem('study-bank-share-token') ?? crypto.randomUUID()
        localStorage.setItem('study-bank-share-token', token)
        supabase.from('attempts').insert({ share_token: token, chapter_id: selectedChapter.id, total_count: quizQuestions.length, correct_count: correctCount, wrong_question_ids: wrongIds }).then(() => {})
      }
    }
  }

  async function login() {
    if (!supabase) return
    setLoading(true); setNotice('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    setNotice(error ? '로그인에 실패했습니다. 관리자 이메일과 비밀번호를 확인해 주세요.' : '관리자로 로그인했습니다.')
  }

  async function logout() {
    await supabase?.auth.signOut()
    setAdmin(false); setScreen('home')
  }

  async function saveSubject() {
    if (!supabase || !draftSubject.trim()) return
    const { error } = await supabase.from('subjects').insert({ name: draftSubject.trim() })
    setNotice(error ? '과목 등록에 실패했습니다. 중복 이름인지 확인해 주세요.' : '과목을 등록했습니다.')
    setDraftSubject(''); loadData()
  }

  async function saveChapter() {
    if (!supabase || !selectedSubject || !draftChapter.trim()) return
    const { error } = await supabase.from('chapters').insert({ subject_id: selectedSubject.id, name: draftChapter.trim() })
    setNotice(error ? '단원 등록에 실패했습니다.' : '단원을 등록했습니다.')
    setDraftChapter(''); loadData()
  }

  async function saveQuestion() {
    if (!supabase || !selectedChapter || !draftQuestion.trim()) return
    const options = draftOptions.map(v=>v.trim()).filter(Boolean)
    const answer = Number(draftAnswer) - 1
    if (options.length < 2 || answer < 0 || answer >= options.length) { setNotice('선지를 2개 이상 입력하고 정답 번호를 확인해 주세요.'); return }
    const payload = { chapter_id: selectedChapter.id, question_text: draftQuestion.trim(), options, answer_index: answer, explanation: draftExplanation.trim(), sort_order: questions.filter(q=>q.chapter_id===selectedChapter.id).length + 1 }
    const result = editingId
      ? await supabase.from('questions').update(payload).eq('id', editingId)
      : await supabase.from('questions').insert(payload)
    setNotice(result.error ? '문제 저장에 실패했습니다.' : '문제를 저장했습니다.')
    clearDraft(); loadData()
  }

  function clearDraft() {
    setEditingId(null); setDraftQuestion(''); setDraftOptions(['','','','']); setDraftAnswer('1'); setDraftExplanation('')
  }

  function editQuestion(q: Question) {
    setEditingId(q.id); setDraftQuestion(q.question_text)
    setDraftOptions([...q.options, '', '', '', ''].slice(0, Math.max(4, q.options.length)))
    setDraftAnswer(String(q.answer_index + 1)); setDraftExplanation(q.explanation)
  }

  async function deleteQuestion(id: string) {
    if (!supabase || !window.confirm('이 문제를 삭제할까요?')) return
    await supabase.from('questions').delete().eq('id', id); loadData()
  }

  async function importCsv(file: File) {
    if (!supabase) return
    Papa.parse<CsvRow>(file, { header: true, skipEmptyLines: true, complete: async ({ data }) => {
      const rows = data.map(row => ({ subject: row.subject?.trim(), chapter: row.chapter?.trim(), question_text: row.question?.trim(), options: [1,2,3,4,5,6,7,8].map(n=>row[`option${n}`]?.trim()).filter(Boolean), answer_index: Number(row.answer)-1, explanation: row.explanation?.trim() ?? '' }))
      let count = 0
      for (const row of rows) {
        if (!row.subject || !row.chapter || !row.question_text || !Number.isInteger(row.answer_index) || row.answer_index < 0 || row.answer_index >= row.options.length || row.options.length < 2) continue
        let { data: subject } = await supabase.from('subjects').select('id').eq('name', row.subject).maybeSingle()
        if (!subject) { const inserted = await supabase.from('subjects').insert({ name: row.subject }).select('id').single(); subject = inserted.data }
        if (!subject) continue
        let { data: chapter } = await supabase.from('chapters').select('id').eq('subject_id', subject.id).eq('name', row.chapter).maybeSingle()
        if (!chapter) { const inserted = await supabase.from('chapters').insert({ subject_id: subject.id, name: row.chapter }).select('id').single(); chapter = inserted.data }
        if (!chapter) continue
        const { error } = await supabase.from('questions').insert({ chapter_id: chapter.id, question_text: row.question_text, options: row.options, answer_index: row.answer_index, explanation: row.explanation })
        if (!error) count++
      }
      setNotice(`${count}개 문제를 가져왔습니다.`); loadData()
    } })
  }

  async function exportCsv() {
    const rows = questions.map(q => {
      const chapter = chapters.find(c=>c.id===q.chapter_id)
      const subject = subjects.find(s=>s.id===chapter?.subject_id)
      return { subject: subject?.name ?? '', chapter: chapter?.name ?? '', question: q.question_text, ...Object.fromEntries(q.options.map((v,i)=>[`option${i+1}`,v])), answer: q.answer_index+1, explanation: q.explanation }
    })
    const csv = Papa.unparse(rows)
    const blob = new Blob(['\ufeff'+csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download='study-bank-questions.csv'; a.click(); URL.revokeObjectURL(url)
  }

  async function shareChapter() {
    if (!selectedChapter) return
    const url = `${window.location.origin}${window.location.pathname}?chapter=${selectedChapter.id}`
    try { await navigator.clipboard.writeText(url); setNotice('단원 공유 링크를 복사했습니다.') }
    catch { setNotice(url) }
  }

  const title = selectedSubject?.name ?? '나만의 문제은행'

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={()=>{setScreen('home');setSelectedSubject(null);setSelectedChapter(null)}}><span className="brand-mark"><GraduationCap size={21}/></span><span>STUDY BANK</span></button>
      <div className="top-actions">
        <button className="text-button" onClick={()=>setScreen('admin')}><ShieldCheck size={17}/> 관리자</button>
        {admin && <button className="icon-button" title="로그아웃" onClick={logout}><LogOut size={18}/></button>}
      </div>
    </header>

    <main className="main-content">
      {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={()=>setNotice('')}><X size={16}/></button></div>}

      {screen === 'home' && <>
        <section className="hero">
          <div className="eyebrow"><BookOpen size={15}/> PERSONAL STUDY SPACE</div>
          <h1>공부할 과목을<br/><span>선택해 보세요.</span></h1>
          <p>과목별로 정리된 문제를 풀고, 틀린 문제는 해설과 함께 다시 복습할 수 있어요.</p>
          {isDemo && <div className="demo-banner"><CircleHelp size={16}/> 미리보기 모드입니다. 실제 공유·저장을 사용하려면 Supabase를 연결해 주세요.</div>}
        </section>
        <section className="section-block">
          <div className="section-heading"><div><span className="section-kicker">SUBJECTS</span><h2>과목 선택</h2></div><span className="muted">{subjects.length}개 과목</span></div>
          <div className="subject-grid">
            {subjects.map((s,i)=><button className="subject-card" key={s.id} onClick={()=>{setSelectedSubject(s);setScreen('chapters')}}>
              <span className={`subject-icon tone-${i%4}`}><BookOpen size={22}/></span><span className="subject-name">{s.name}</span><span className="subject-meta">{chapters.filter(c=>c.subject_id===s.id).length}개 단원</span><ChevronRight className="card-arrow" size={19}/>
            </button>)}
          </div>
          {!subjects.length && <div className="empty-state">아직 등록된 과목이 없습니다.</div>}
        </section>
      </>}

      {screen === 'chapters' && selectedSubject && <>
        <button className="back-link" onClick={()=>setScreen('home')}>← 과목 목록</button>
        <section className="page-intro"><div className="eyebrow"><BookOpen size={15}/> SUBJECT</div><h1>{title}</h1><p>풀고 싶은 단원을 선택해 주세요.</p></section>
        <div className="chapter-list">
          {chapters.filter(c=>c.subject_id===selectedSubject.id).map((c,i)=>{
            const count=questions.filter(q=>q.chapter_id===c.id).length
            return <button className="chapter-card" key={c.id} onClick={()=>{setSelectedChapter(c);setNotice('')}}>
              <span className="chapter-number">{String(i+1).padStart(2,'0')}</span><span className="chapter-info"><strong>{c.name}</strong><small>문제 {count}개</small></span><ChevronRight size={19}/>
            </button>
          })}
          {!chapters.some(c=>c.subject_id===selectedSubject.id) && <div className="empty-state">등록된 단원이 없습니다.</div>}
        </div>
        {selectedChapter && <div className="selected-chapter-panel">
          <div className="selected-head"><div><span className="section-kicker">SELECTED CHAPTER</span><h3>{selectedChapter.name}</h3></div><button className="icon-button" onClick={()=>setSelectedChapter(null)}><X size={18}/></button></div>
          <div className="chapter-stats"><span><ClipboardList size={16}/> {chapterQuestions.length}문제</span><span>객관식 학습</span></div>
          <button className="primary-button full" onClick={()=>beginQuiz(chapterQuestions)} disabled={!chapterQuestions.length}>문제 풀기 <ChevronRight size={18}/></button>
          <button className="secondary-button full" onClick={shareChapter}><Share2 size={17}/> 친구에게 단원 공유</button>
        </div>}
      </>}

      {screen === 'quiz' && activeQuestion && <>
        <div className="quiz-top"><button className="back-link" onClick={()=>setScreen('chapters')}>← 단원으로</button><span className="quiz-subject">{selectedSubject?.name} / {selectedChapter?.name}</span></div>
        <div className="quiz-progress"><div><span>{reviewMode?'오답 복습':'문제 풀이'}</span><strong>{current+1} <i>/</i> {quizQuestions.length}</strong></div><div className="progress-track"><span style={{width:`${((current+(checked?1:0))/quizQuestions.length)*100}%`}}/></div></div>
        <section className="question-panel">
          <span className="question-label">QUESTION {String(current+1).padStart(2,'0')}</span>
          <h2>{activeQuestion.question_text}</h2>
          <div className="option-list">
            {activeQuestion.options.map((option,i)=>{
              const isCorrect=checked && i===activeQuestion.answer_index
              const isWrong=checked && choice===i && i!==activeQuestion.answer_index
              return <button key={i} disabled={checked} onClick={()=>setChoice(i)} className={`option-button ${choice===i&&!checked?'selected':''} ${isCorrect?'correct':''} ${isWrong?'wrong':''}`}>
                <span className="option-letter">{String.fromCharCode(65+i)}</span><span>{option}</span>
                {isCorrect && <span className="option-status">정답</span>}
                {isWrong && <span className="option-status">오답</span>}
              </button>
            })}
          </div>
          {checked && <div className={`feedback ${choice===activeQuestion.answer_index?'good':'bad'}`}>
            <strong>{choice===activeQuestion.answer_index?'정답입니다.':'오답입니다.'}</strong>
            {choice!==activeQuestion.answer_index && <p>정답: {String.fromCharCode(65+activeQuestion.answer_index)}번</p>}
            {activeQuestion.explanation && <p>{activeQuestion.explanation}</p>}
          </div>}
          {!checked ? <button className="primary-button full" disabled={choice===null} onClick={submitAnswer}>정답 확인</button> : <button className="primary-button full" onClick={nextQuestion}>{current+1===quizQuestions.length?'결과 확인':'다음 문제'} <ChevronRight size={18}/></button>}
        </section>
      </>}

      {screen === 'result' && <>
        <section className="result-panel">
          <span className="result-icon"><GraduationCap size={30}/></span><span className="section-kicker">STUDY COMPLETE</span><h1>학습을 완료했어요.</h1>
          <div className="score-ring" style={{'--score':`${quizQuestions.length?Math.round(correctCount/quizQuestions.length*100):0}%`} as React.CSSProperties}><div><strong>{quizQuestions.length?Math.round(correctCount/quizQuestions.length*100):0}<small>%</small></strong><span>정답률</span></div></div>
          <div className="result-stats"><div><strong>{quizQuestions.length}</strong><span>전체 문제</span></div><div><strong>{correctCount}</strong><span>정답</span></div><div><strong>{wrongIds.length}</strong><span>오답</span></div></div>
          <button className="primary-button full" disabled={!wrongIds.length} onClick={()=>beginQuiz(quizQuestions.filter(q=>wrongIds.includes(q.id)),true)}><RotateCcw size={17}/> 틀린 문제 다시 풀기</button>
          <button className="secondary-button full" onClick={()=>{setScreen('chapters');setSelectedChapter(null)}}>단원 목록으로</button>
        </section>
      </>}

      {screen === 'admin' && <>
        <section className="page-intro"><div className="eyebrow"><LockKeyhole size={15}/> ADMINISTRATION</div><h1>관리자 페이지</h1><p>문제은행의 과목, 단원, 문제를 관리합니다.</p></section>
        {!configured ? <div className="setup-card"><ShieldCheck size={26}/><h3>데이터베이스 연결이 필요합니다.</h3><p>프로젝트의 README에 안내된 Supabase 설정을 완료하면 관리자 로그인과 문제 등록을 사용할 수 있습니다.</p></div>
        : !admin ? <div className="admin-login">
          <h3>관리자 로그인</h3><label>이메일<input value={email} onChange={e=>setEmail(e.target.value)} type="email" placeholder="admin@example.com"/></label>
          <label>비밀번호<input value={password} onChange={e=>setPassword(e.target.value)} type="password" placeholder="관리자 비밀번호"/></label>
          <button className="primary-button full" disabled={loading||!email||!password} onClick={login}>{loading?'로그인 중...':'로그인'}</button>
        </div> : <div className="admin-layout">
          <div className="admin-card"><div className="admin-card-title"><h3>과목 등록</h3><Plus size={18}/></div><div className="inline-form"><input value={draftSubject} onChange={e=>setDraftSubject(e.target.value)} placeholder="예: 임상화학"/><button className="small-primary" onClick={saveSubject}>추가</button></div></div>
          <div className="admin-card"><h3>단원 선택 및 등록</h3><select value={selectedSubject?.id??''} onChange={e=>setSelectedSubject(subjects.find(s=>s.id===e.target.value)??null)}><option value="">과목 선택</option>{subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select><div className="inline-form"><input value={draftChapter} onChange={e=>setDraftChapter(e.target.value)} placeholder="예: 1단원. 혈액의 구성"/><button className="small-primary" disabled={!selectedSubject} onClick={saveChapter}>추가</button></div></div>
          <div className="admin-card"><div className="admin-card-title"><h3>{editingId?'문제 수정':'문제 등록'}</h3><span className="muted">선지 2~8개</span></div><select value={selectedChapter?.id??''} onChange={e=>setSelectedChapter(chapters.find(c=>c.id===e.target.value)??null)}><option value="">단원 선택</option>{chapters.map(c=><option key={c.id} value={c.id}>{subjects.find(s=>s.id===c.subject_id)?.name} / {c.name}</option>)}</select>
            <label>문제<textarea value={draftQuestion} onChange={e=>setDraftQuestion(e.target.value)} placeholder="문제 내용을 입력해 주세요."/></label>
            <div className="option-editor">{draftOptions.map((v,i)=><label key={i}>선지 {i+1}<input value={v} onChange={e=>setDraftOptions(old=>old.map((x,j)=>j===i?e.target.value:x))} placeholder={`선지 ${i+1}`}/></label>)}</div>
            <button className="text-button add-option" onClick={()=>setDraftOptions(v=>v.length<8?[...v,'']:v)} disabled={draftOptions.length>=8}><Plus size={15}/> 선지 추가</button>
            <label>정답 번호<input type="number" min="1" max={draftOptions.filter(Boolean).length} value={draftAnswer} onChange={e=>setDraftAnswer(e.target.value)}/></label>
            <label>오답 이유 및 해설<textarea value={draftExplanation} onChange={e=>setDraftExplanation(e.target.value)} placeholder="오답일 때 보여줄 해설을 입력해 주세요."/></label>
            <div className="button-row"><button className="primary-button" disabled={!selectedChapter} onClick={saveQuestion}>{editingId?'수정 저장':'문제 등록'}</button>{editingId&&<button className="secondary-button" onClick={clearDraft}>취소</button>}</div>
          </div>
          <div className="admin-card"><div className="admin-card-title"><h3>문제 목록</h3><span className="muted">{questions.length}개</span></div>
            <div className="admin-question-list">{questions.map(q=><div className="admin-question" key={q.id}><div><strong>{q.question_text}</strong><small>{chapters.find(c=>c.id===q.chapter_id)?.name}</small></div><div className="button-row"><button className="mini-button" onClick={()=>{setSelectedChapter(chapters.find(c=>c.id===q.chapter_id)??null);editQuestion(q)}}>수정</button><button className="mini-button danger" onClick={()=>deleteQuestion(q.id)}>삭제</button></div></div>)}</div>
          </div>
          <div className="admin-card"><h3>CSV 일괄 등록 및 백업</h3><p className="muted">CSV 열: subject, chapter, question, option1~option8, answer, explanation</p><label className="upload-button"><Upload size={17}/> CSV 파일 가져오기<input type="file" accept=".csv,text/csv" onChange={e=>e.target.files?.[0]&&importCsv(e.target.files[0])}/></label><button className="secondary-button full" onClick={exportCsv}><Download size={17}/> 전체 문제 CSV 내보내기</button></div>
        </div>}
      </>}
    </main>
    <footer className="footer"><span>STUDY BANK</span><span>나만의 학습 공간</span></footer>
  </div>
}

export default App
