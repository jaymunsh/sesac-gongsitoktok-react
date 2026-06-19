import api from './api';
import type { UserMe } from '../types';

/** 현재 로그인 사용자 정보 조회 */
export async function getMe(): Promise<UserMe> {
  const { data } = await api.get<UserMe>('/api/v1/users/me');
  return data;
}

/** 비밀번호 변경 */
export async function changePassword(body: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  await api.put('/api/v1/users/password', body);
}
