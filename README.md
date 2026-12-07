# CG MBASE 발주시스템 관리자 페이지

거래처 발주를 관리하는 관리자 화면입니다.
발주 확인·수정·취소, 거래처 승인, 제품·MOQ 관리, 발주서 양식·메일 관리, 접속 로그 확인을 합니다.

- 관리자 페이지: (배포 후 주소 기입)
- 거래처 발주 사이트: (배포 후 주소 기입) — 별도 저장소 `cgmbase-po`
- 데이터: Supabase (발주·거래처·제품·계정·메일 발송 기록)
- 메일·엑셀: Supabase Edge Function `po-api` (Resend 로 발송)
- 배포: GitHub Pages (이 저장소에 올리면 1~2분 뒤 자동 반영)

## 폴더 구조

메뉴 1개 = HTML 1개 + JS 1개 입니다. 빌드 과정 없이 이 폴더 그대로 배포됩니다 (Node.js 불필요).

```
cgmbase-po-admin/
├─ index.html              관리자 로그인 (비밀번호 재설정 메일 요청 포함)
├─ reset-password.html     새 비밀번호 설정 (초대·재설정 메일 링크)
├─ dashboard.html          대시보드 (FN-19 ~ 21)
├─ orders.html             발주내역 목록·검색·CSV (FN-22, 23, 28)
├─ order.html              발주 상세·수정·취소·EXCEL (?id=) (FN-24 ~ 27)
├─ partners.html           거래처 목록 (FN-29)
├─ partner.html            거래처 상세·승인·반려·삭제 (?id=) (FN-30 ~ 34)
├─ partner-new.html        거래처 직접 등록 (FN-30)
├─ products.html           제품 목록·추가·엑셀 다운로드 (FN-35 ~ 39)
├─ product.html            제품 수정·삭제 (?id=)
├─ products-import.html    제품 엑셀 일괄 등록 (FN-39)
├─ recipients.html         수신자 관리 (FN-40)
├─ order-form.html         발주서 양식 관리 (FN-41)
├─ templates.html          이메일 템플릿 (FN-42)
├─ access-logs.html        사용자 접속 로그 (FN-45)
├─ mail-logs.html          이메일 발송 로그 (FN-44, 46)
├─ settings.html           기본 설정 (FN-47)
├─ roles.html              권한 설정 (FN-48, 최고 관리자)
├─ 404.html
├─ assets/
│  ├─ css/admin.css        공통 스타일 (CG 색상표)
│  ├─ fonts/               Pretendard (저장소 안에 고정)
│  └─ js/
│     ├─ config.example.js 설정 예시 → 처음 한 번 config.js 로 복사해 값 입력
│     ├─ config.js         Supabase 주소·anon 키 (저장소에만 있음. 업데이트 때 덮어쓰지 않음)
│     ├─ core.js           공통: 권한 확인, 왼쪽 메뉴, 자동 로그아웃, 화면 출력, 관리자 공용 도우미
│     └─ pages/            메뉴별 스크립트 (파일명 = HTML 이름, index.html 은 login.js)
├─ vendor/                 Supabase·엑셀 라이브러리 (버전 고정)
├─ _headers                보안 헤더 (Cloudflare Pages / Netlify 용)
├─ robots.txt              검색 노출 차단
└─ .gitignore
```

메뉴 권한은 각 HTML 의 `<body data-perm="...">` 로 정합니다.
권한 키: `dashboard` `orders` `partners` `products` `mail` `logs` `settings` (최고 관리자는 전체).

## 설정 (assets/js/config.js)

처음 설치할 때 `config.example.js` 를 복사해 `config.js` 로 저장하고 값을 넣습니다.

| 항목 | 값 |
| --- | --- |
| SUPABASE_URL | Supabase → Project Settings → API 의 Project URL |
| SUPABASE_ANON_KEY | 같은 화면의 anon public 키 |
| SITE_URL | 이 관리자 페이지 주소 (끝에 / 없이) |
| PARTNER_SITE_URL | 거래처 사이트 주소 (거래처 비밀번호 재설정 메일용) |

- anon 키만 넣습니다. service_role 키는 절대 넣지 않습니다.
- 배포 파일(zip)에는 `config.js` 가 들어 있지 않으므로 업데이트할 때 덮어쓸 걱정이 없습니다.

## 업데이트 방법

1. 받은 `cgmbase-po-admin.zip` 압축을 풉니다.
2. GitHub 저장소 → Add file → Upload files 에 폴더 **안의 내용물 전체**를 끌어다 놓습니다.
3. Commit changes 후 Actions 탭에서 배포가 초록색 체크인지 확인합니다.
4. 시크릿 창(Ctrl+Shift+N)으로 관리자 페이지를 열어 확인합니다.

파일 몇 개만 받았을 때는 저장소에서 그 파일이 있는 폴더(예: `assets/js/pages/`)로 들어간 뒤 올립니다.

## 화면이 안 바뀔 때 (캐시)

GitHub Pages 와 브라우저가 JS·CSS 를 잠시 저장합니다(약 10분).
파일을 고쳤다면 모든 HTML 의 `?v=20261207c` 숫자를 새 날짜로 바꿔 주세요.
급하게 확인할 때는 시크릿 창으로 엽니다.

## 메뉴 추가 방법 (개발자용)

1. 기존 메뉴를 참고해 새 HTML 과 `assets/js/pages/` 의 JS 를 한 쌍 만듭니다. HTML 의 `data-perm` 에 권한 키를 넣습니다.
2. `core.js` 의 `NAV` (왼쪽 메뉴 목록)에 새 메뉴를 등록합니다.
3. DB 기능이 필요하면 Supabase 에 RLS 정책 또는 관리자 전용 함수를 추가합니다. 화면에서만 막는 것은 보안이 아닙니다.

## 보안 원칙

- 외부 CDN 스크립트와 인라인 스크립트를 쓰지 않습니다 (라이브러리는 `vendor/` 에 고정, 주소 검색만 Daum).
- 화면에 표시하는 모든 값은 `html``…`` 도우미로 글자로 바꿔 출력합니다 (`innerHTML` 에 직접 넣지 않음).
- 권한은 DB 의 RLS 규칙과 함수에서 다시 확인합니다. service_role 키는 Edge Function 안에만 있습니다.
- 권한 확인이 끝나기 전에는 화면을 숨깁니다 (`body.guarding`).
- 30분 동안 활동이 없으면 자동 로그아웃됩니다.
- GitHub 계정에 2단계 인증을 켜고, 저장소 쓰기 권한은 필요한 사람에게만 줍니다.

## 변경 이력

| 버전 | 날짜 | 내용 |
| --- | --- | --- |
| v1.1 | 2026-12-07 | GitHub Pages 같은 주소 아래 배포 지원 (로그인 저장 분리), 캐시 표시 20261207c |
| v1 | 2026-12-07 | 최초 배포. 기능정의서(2026-11-05) FN-19 ~ FN-48 |
