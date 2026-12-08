# Study Bank — 나만의 문제은행

과목 → 단원 → 객관식 문제 풀이, 오답 해설, 점수/정답률, 오답 복습, 관리자 로그인, CSV 일괄 등록, 공유 링크를 제공하는 React + Supabase 웹앱입니다.

## 1) 준비물
- Node.js 20 이상
- Supabase 계정 및 프로젝트
- Vercel 계정(배포용)

## 2) Supabase 설정
1. Supabase에서 새 프로젝트를 만듭니다.
2. `supabase/schema.sql` 내용을 SQL Editor에 붙여넣고 실행합니다.
3. Authentication → Users에서 관리자 계정을 직접 추가합니다. 이 이메일/비밀번호로 사이트의 관리자 메뉴에 로그인합니다.
4. Project Settings → API에서 Project URL과 anon/public key를 복사합니다.
5. 프로젝트 루트의 `.env.example`을 `.env`로 복사하고 값을 입력합니다.

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

**보안 안내:** 브라우저에는 anon key만 사용합니다. `service_role` 키는 절대 `.env`의 `VITE_` 변수로 넣거나 공개하지 마세요. 관리자 계정은 Supabase Authentication에서 관리합니다. 배포 전 Supabase의 이메일 인증/비밀번호 정책도 설정하세요.

## 3) 로컬 실행
```bash
npm install
npm run dev
```
터미널에 표시되는 주소로 접속합니다.

## 4) Vercel 배포
1. 이 폴더를 GitHub 저장소에 올립니다.
2. Vercel에서 해당 저장소를 Import합니다.
3. Framework Preset은 Vite로 설정합니다.
4. Environment Variables에 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`를 추가합니다.
5. Deploy를 누릅니다. 생성된 `https://...vercel.app` 주소를 친구에게 공유하면 됩니다.

## 5) 문제 CSV 일괄 등록 형식
관리자 화면에서 CSV를 가져올 수 있습니다. UTF-8 CSV 권장. 한 줄에 문제 하나씩 작성합니다.

| subject | chapter | question | option1 | option2 | option3 | option4 | option5 | answer | explanation |
|---|---|---|---|---|---|---|---|---|---|
| 면역학 | 과민반응 | 과민반응 설명으로 옳은 것은? | 보기1 | 보기2 | 보기3 | 보기4 | 보기5 | 2 | 오답 해설 |

- `answer`는 1부터 시작하는 정답 번호입니다.
- 선지는 2~8개까지 지원합니다. 빈 선지는 무시됩니다.
- `subject`, `chapter`, `question`, `answer`는 필수입니다.
- CSV 내보내기로 현재 문제를 백업할 수 있습니다.

## 6) 주요 동작
- 문제 풀이: 선지를 누르고 정답 확인 → 정답/오답 피드백 및 해설 표시 → 다음 문제
- 오답 복습: 한 회차의 오답만 다시 풀기
- 공유: 단원별 링크 복사. 링크에는 문제 데이터가 포함되지 않고 단원 ID만 포함됩니다.
- 관리자: Supabase Auth 계정으로 로그인해 과목/단원/문제 CRUD 및 CSV 가져오기/내보내기

## 7) 배포 전 점검
- 실제 과목/단원/문제를 등록합니다.
- 비로그인 창에서 문제 풀이가 되는지 확인합니다.
- 관리자 로그인 후에만 등록/수정/삭제가 되는지 확인합니다.
- 친구 기기에서 공유 URL을 열어 같은 문제가 보이는지 확인합니다.
