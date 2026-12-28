// Если бэкенд размещён отдельно, здесь нужен только публичный URL API.
const apiBase = '/api';
const tokenKey = 'motor.crm.session';
export const forgetSession = () => sessionStorage.removeItem(tokenKey);

export async function request(path, method = 'GET', body) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  const token = sessionStorage.getItem(tokenKey);
  if (token) headers.Authorization = 'Bearer ' + token;
  let response;
  try {
    response = await fetch(apiBase + '/' + path, {
      method,
      headers,
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error('Нет связи с сервером CRM. Проверьте подключение и повторите запрос.');
  }
  if (response.status === 204) return;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    if (response.status === 401) forgetSession();
    throw Object.assign(new Error(data?.message || 'Сервер CRM недоступен. Повторите запрос позже.'), {
      status: response.status,
      fields: data?.fields,
    });
  }
  if (path === 'session' && method === 'POST' && data.token)
    sessionStorage.setItem(tokenKey, data.token);
  return data;
}
