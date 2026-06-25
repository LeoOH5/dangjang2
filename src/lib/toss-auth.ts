'use client'
// 토스 인증/환경 래퍼.
// 앱인토스 정책: "미니앱 내 로그인은 토스 로그인만 사용할 수 있어요."
// 이 모듈은 토스 웹뷰 안(toss/sandbox)에서는 토스 로그인을, 그 밖(web/개발)에서는
// 안전한 폴백을 제공한다. SDK는 항상 동적 import + try/catch 로 감싸서
// 토스 웹뷰 밖에서도 정적 빌드/로컬 개발이 깨지지 않도록 한다.

export type RunEnv = 'toss' | 'sandbox' | 'web'

let cachedEnv: RunEnv | null = null

// 토스 웹 프레임워크 SDK 를 브라우저에서만 지연 로딩한다.
async function sdk() {
  return await import('@apps-in-toss/web-framework')
}

/** 현재 실행 환경. 토스 앱이면 'toss', 샌드박스면 'sandbox', 그 외(일반 웹/개발)면 'web'. */
export async function getEnvironment(): Promise<RunEnv> {
  if (cachedEnv) return cachedEnv
  if (typeof window === 'undefined') return 'web'
  try {
    const m = await sdk()
    const env = m.getOperationalEnvironment()
    cachedEnv = env === 'toss' ? 'toss' : env === 'sandbox' ? 'sandbox' : 'web'
  } catch {
    // 토스 웹뷰 밖에서는 SDK 호출이 실패한다 → 일반 웹으로 간주
    cachedEnv = 'web'
  }
  return cachedEnv
}

/** 토스 앱/샌드박스 안에서 실행 중인지 여부. */
export async function isInToss(): Promise<boolean> {
  const e = await getEnvironment()
  return e === 'toss' || e === 'sandbox'
}

const LOCAL_CUSTOMER_KEY = 'dangjang-customer-key'

/**
 * 손님 식별용 안정 키.
 * - 토스 안: `getAnonymousKey()` 해시 (개인정보 최소수집)
 * - 웹/폴백: localStorage 에 1회 생성한 익명 키
 */
export async function getCustomerKey(): Promise<string> {
  if (typeof window === 'undefined') return 'web_unknown'
  try {
    const m = await sdk()
    const res = await m.getAnonymousKey()
    if (res && res !== 'ERROR' && res.type === 'HASH') return res.hash
  } catch {
    // 토스 밖 → 폴백
  }
  let k = localStorage.getItem(LOCAL_CUSTOMER_KEY)
  if (!k) {
    k = 'web_' + Math.random().toString(36).slice(2) + Date.now().toString(36)
    localStorage.setItem(LOCAL_CUSTOMER_KEY, k)
  }
  return k
}

/**
 * 토스 로그인 인가코드 발급. (토스 웹뷰 안에서만 동작)
 * 발급된 authorizationCode 는 서버(Edge Function)로 보내 accessToken/userKey 로 교환한다.
 */
export async function tossAppLogin(): Promise<{ authorizationCode: string; referrer: 'DEFAULT' | 'SANDBOX' }> {
  const m = await sdk()
  if (typeof m.appLogin !== 'function') {
    throw new Error('이 환경에서는 토스 로그인을 사용할 수 없어요')
  }
  return await m.appLogin()
}

// 토스 인가코드를 검증/교환하는 서버 엔드포인트(Supabase Edge Function 등).
// 콘솔에서 키 발급 후 .env.local 에 설정한다. 미설정이면 토스 로그인 버튼을 숨긴다.
const LOGIN_ENDPOINT = process.env.NEXT_PUBLIC_TOSS_LOGIN_ENDPOINT

/** 토스 로그인 서버가 설정되어 있는지. */
export function isTossLoginConfigured(): boolean {
  return Boolean(LOGIN_ENDPOINT)
}

export interface TossOwnerLoginResult {
  id: string
  name: string
  phone?: string
  marketId?: string
  token?: string // 서버 세션 토큰 (쓰기 RPC 인증)
}

/**
 * 사장님 토스 로그인.
 * 인가코드 발급 → 서버에서 userKey 교환 + owners 화이트리스트 조회 → 사장님 정보 반환.
 * 등록되지 않은(승인 안 된) 토스 사용자면 서버가 null/403 을 돌려준다.
 */
export async function ownerLoginWithToss(): Promise<TossOwnerLoginResult> {
  if (!LOGIN_ENDPOINT) {
    throw new Error('토스 로그인 서버가 아직 설정되지 않았어요')
  }
  const { authorizationCode, referrer } = await tossAppLogin()
  const res = await fetch(LOGIN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ authorizationCode, referrer, role: 'owner' }),
  })
  if (res.status === 403) {
    throw new Error('입점 승인된 사장님 계정이 아니에요. 입점 신청 후 이용해주세요.')
  }
  if (!res.ok) {
    throw new Error('토스 로그인에 실패했어요. 잠시 후 다시 시도해주세요.')
  }
  const data = await res.json()
  if (!data?.owner) {
    throw new Error('입점 승인된 사장님 계정이 아니에요.')
  }
  return data.owner as TossOwnerLoginResult
}

export interface TossCustomerLoginResult {
  key: string // 토스 userKey (앱 내 고유 식별자)
  name?: string // 복호화된 이름 (복호화 키 미설정이면 undefined)
}

/**
 * 손님 토스 로그인.
 * 인가코드 발급 → 서버에서 userKey 교환 + 이름 복호화 → { key, name } 반환.
 * 토스 웹뷰 밖이거나 서버 미설정/실패면 null (호출부는 수동 입력으로 폴백).
 */
export async function customerLoginWithToss(): Promise<TossCustomerLoginResult | null> {
  if (!LOGIN_ENDPOINT) return null
  if (!(await isInToss())) return null // 토스 밖에서는 appLogin 불가
  try {
    const { authorizationCode, referrer } = await tossAppLogin()
    const res = await fetch(LOGIN_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ authorizationCode, referrer, role: 'customer' }),
    })
    if (!res.ok) return null
    const data = await res.json()
    return (data?.customer ?? null) as TossCustomerLoginResult | null
  } catch {
    return null
  }
}
