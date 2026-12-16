export async function readJsonResponse<T>(
  response: Response,
  operation: string
): Promise<T> {
  const body = await response.text();
  if (!body.trim()) {
    throw new Error(
      `${operation} returned an empty response (HTTP ${response.status}).`
    );
  }

  try {
    return JSON.parse(body) as T;
  } catch {
    throw new Error(
      `${operation} returned an invalid response (HTTP ${response.status}).`
    );
  }
}
