// ============================================================
// 인증 관련 API 함수
// - 현재: mock 구현 (실제 요청 없이 localStorage 기반으로 동작)
// - 교체 방법: 각 함수 내부를 api.post('/auth/...') 호출로 바꾸면 됨
// ============================================================

import type { LoginRequest, SignupRequest, AuthResponse } from '../types';

const MOCK_DELAY = 800; // 실제 네트워크 지연 시뮬레이션 (ms)

/** 로그인: 이메일+비밀번호 검증 후 토큰 반환 */
export async function login(body: LoginRequest): Promise<AuthResponse> {
  // TODO: 실제 API 연동 시 아래 주석 해제 후 mock 코드 삭제
  // const { data } = await api.post<AuthResponse>('/auth/login', body);
  // return data;

  await new Promise((r) => setTimeout(r, MOCK_DELAY));

  // mock: 어떤 이메일/비밀번호든 성공으로 처리
  if (!body.email || !body.password) {
    throw new Error('이메일과 비밀번호를 입력해주세요.');
  }

  const mockResponse: AuthResponse = {
    accessToken: 'mock-token-abc123',
    user: {
      id: 'user-001',
      email: body.email,
      name: body.email.split('@')[0],
    },
  };

  localStorage.setItem('accessToken', mockResponse.accessToken);
  return mockResponse;
}

/** 회원가입: 사용자 정보 등록 */
export async function signup(body: SignupRequest): Promise<AuthResponse> {
  // TODO: 실제 API 연동 시 아래 주석 해제
  // const { data } = await api.post<AuthResponse>('/auth/signup', body);
  // return data;

  await new Promise((r) => setTimeout(r, MOCK_DELAY));

  const mockResponse: AuthResponse = {
    accessToken: 'mock-token-new-user',
    user: {
      id: 'user-002',
      email: body.email,
      name: body.name,
    },
  };

  localStorage.setItem('accessToken', mockResponse.accessToken);
  return mockResponse;
}

/** 로그아웃: 토큰 삭제 */
export async function logout(): Promise<void> {
  // TODO: 실제 API 연동 시 아래 주석 해제
  // await api.post('/auth/logout');

  localStorage.removeItem('accessToken');
}
