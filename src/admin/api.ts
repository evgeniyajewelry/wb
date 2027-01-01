export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function api(path: string, body?: unknown) {
  const response = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => { throw new ApiError('Немає з’єднання із сервером. Перевірте інтернет.', 0); });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new ApiError(data?.error || 'Сталася помилка. Спробуйте ще раз.', response.status);
  return data;
}
