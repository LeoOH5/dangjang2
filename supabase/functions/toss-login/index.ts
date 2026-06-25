// Supabase Edge Function: toss-login
// ---------------------------------------------------------------------------
// 앱인토스 "토스 로그인" 서버 측 교환 엔드포인트.
//
// 흐름 (모두 서버에서 처리해야 함 — 클라이언트 금지):
//   1) 클라이언트(appLogin)가 authorizationCode 발급 → 이 함수로 POST
//   2) generate-token : authorizationCode → accessToken
//   3) login-me       : accessToken → userKey + 암호화된 PII(name 등)
//   4) role 분기:
//      - owner   : userKey 로 owners 화이트리스트 조회 → 사장님이면 세션토큰 발급
//      - customer: 화이트리스트 불필요. userKey + 복호화한 이름 반환
//
// 인증: 토스 파트너 API 는 별도 API 키가 아니라 **mTLS 인증서**로 인증한다.
//       (콘솔에서 인증서(.pem)+개인키 다운로드 → secrets 로 등록)
//
// 개인정보 복호화(이름): 동의 항목에서 "이름"을 받으면 login-me 의 name 은
//   AES-256-GCM 으로 암호화되어 온다. 콘솔에서 토스 로그인 등록 후 이메일로 받는
//   **복호화 키(base64) + AAD** 를 secrets 로 등록하면 이 함수가 평문 이름을 돌려준다.
//   (키 미설정이면 name 은 undefined → 클라이언트는 수동 입력으로 폴백)
//
// 배포:  supabase functions deploy toss-login --no-verify-jwt
// secrets:
//   TOSS_MTLS_CERT, TOSS_MTLS_KEY         (mTLS 인증서/개인키 PEM 문자열)
//   TOSS_DECRYPT_KEY, TOSS_DECRYPT_AAD    (이름 복호화용, 콘솔 이메일 수신값)
// ---------------------------------------------------------------------------

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const TOSS_API = 'https://apps-in-toss-api.toss.im'
const TOKEN_PATH = '/api-partner/v1/apps-in-toss/user/oauth2/generate-token'
const ME_PATH = '/api-partner/v1/apps-in-toss/user/oauth2/login-me'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

// mTLS 클라이언트(인증서 기반)를 1회 생성. secrets 가 없으면 null.
function makeTlsClient(): Deno.HttpClient | null {
  const cert = Deno.env.get('TOSS_MTLS_CERT') // .pem 인증서 내용 (PEM 문자열)
  const key = Deno.env.get('TOSS_MTLS_KEY') // 개인키 내용 (PEM 문자열)
  if (!cert || !key) return null
  // Deno: 클라이언트 인증서로 mTLS 연결
  return Deno.createHttpClient({ cert, key })
}

async function exchangeToken(
  client: Deno.HttpClient,
  authorizationCode: string,
  referrer: string,
): Promise<string> {
  const res = await fetch(`${TOSS_API}${TOKEN_PATH}`, {
    method: 'POST',
    client,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ authorizationCode, referrer }),
  })
  if (!res.ok) throw new Error(`TOKEN_${res.status}`)
  const data = await res.json()
  // 응답: { resultType, success: { accessToken, refreshToken, tokenType, expiresIn, scope } }
  const accessToken = data?.success?.accessToken ?? data?.accessToken
  if (!accessToken) throw new Error('NO_ACCESS_TOKEN')
  return accessToken
}

interface TossUser {
  userKey: string
  encName?: string // 암호화(base64)된 이름 — 동의 항목에 이름이 있을 때만
}

async function fetchUser(client: Deno.HttpClient, accessToken: string): Promise<TossUser> {
  const res = await fetch(`${TOSS_API}${ME_PATH}`, {
    method: 'GET',
    client,
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) throw new Error(`ME_${res.status}`)
  const data = await res.json()
  // 응답: { resultType, success: { userKey, scope, agreedTerms, name(암호화), phone(암호화) ... } }
  const s = data?.success ?? data
  const userKey = s?.userKey
  if (userKey == null) throw new Error('NO_USER_KEY')
  return { userKey: String(userKey), encName: s?.name ?? undefined }
}

// ── 개인정보 복호화 (AES-256-GCM) ─────────────────────────────────────────
// 토스 공식 스펙: base64(IV[12] || ciphertext || tag[16]). 키는 base64 인코딩,
// AAD 는 문자열 그대로 UTF-8. (login/develop.html 샘플 기준)
function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

async function decryptPII(encryptedBase64: string): Promise<string | undefined> {
  const keyB64 = Deno.env.get('TOSS_DECRYPT_KEY')
  const aad = Deno.env.get('TOSS_DECRYPT_AAD')
  if (!keyB64 || !aad) return undefined // 복호화 키 미설정 → 평문 못 구함
  try {
    const data = b64ToBytes(encryptedBase64)
    const iv = data.slice(0, 12)
    const ciphertextAndTag = data.slice(12) // WebCrypto 는 ciphertext||tag 를 함께 받음
    const key = await crypto.subtle.importKey(
      'raw',
      b64ToBytes(keyB64),
      { name: 'AES-GCM' },
      false,
      ['decrypt'],
    )
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(aad), tagLength: 128 },
      key,
      ciphertextAndTag,
    )
    return new TextDecoder().decode(plain)
  } catch {
    return undefined // 복호화 실패 시 평문 없이 진행(클라이언트 수동 입력 폴백)
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  try {
    const { authorizationCode, referrer, role } = await req.json()
    if (!authorizationCode) return json({ error: 'authorizationCode required' }, 400)

    const client = makeTlsClient()
    if (!client) return json({ error: '토스 로그인 인증서가 아직 설정되지 않았어요' }, 501)

    const accessToken = await exchangeToken(client, authorizationCode, referrer ?? 'DEFAULT')
    const user = await fetchUser(client, accessToken)
    const name = user.encName ? await decryptPII(user.encName) : undefined

    // ── 손님: 화이트리스트 불필요. userKey + 이름만 반환 ──────────────────
    if (role === 'customer') {
      return json({ customer: { key: user.userKey, name } }, 200)
    }

    // ── 사장님(기본): owners 화이트리스트 조회 ──────────────────────────
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )
    const { data: owner } = await supabase
      .from('owners')
      .select('id, name, market_id')
      .eq('toss_user_key', user.userKey)
      .maybeSingle()

    if (!owner) return json({ owner: null }, 403) // 입점 승인 안 된 토스 사용자

    // 사장님 쓰기 RPC 인증용 세션 토큰 발급 (owner_sessions)
    const token = crypto.randomUUID().replaceAll('-', '') + crypto.randomUUID().replaceAll('-', '')
    await supabase.from('owner_sessions').insert({ token, owner_id: owner.id })

    return json({
      owner: { id: owner.id, name: owner.name, marketId: owner.market_id ?? undefined, token },
    }, 200)
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'UNKNOWN'
    return json({ error: '로그인 처리 중 오류가 발생했어요', detail: msg }, 500)
  }
})

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
}
