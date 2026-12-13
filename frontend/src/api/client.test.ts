import { ApiError, api, buildSearchQuery, tokenStore } from './client';

const mockFetch = (status: number, body: unknown) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  );

describe('api client', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sends the bearer token when signed in', async () => {
    tokenStore.set('abc');
    const fetchSpy = mockFetch(200, { events: [] });

    await api.listEvents();

    const [, init] = fetchSpy.mock.calls[0];
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer abc');
  });

  it('turns API errors into ApiError with the server message', async () => {
    mockFetch(409, { error: { code: 'NOT_ENOUGH_SEATS', message: 'Only 2 seats available' } });

    await expect(api.bookEvent('e1', 5)).rejects.toEqual(new ApiError(409, 'NOT_ENOUGH_SEATS', 'Only 2 seats available'));
  });

  it('omits empty filters from the search query', () => {
    expect(buildSearchQuery({ name: 'jazz', venue: '', category: '' })).toBe('name=jazz');
  });

  it('converts date filters into a full-day ISO range', () => {
    const query = new URLSearchParams(buildSearchQuery({ from: '2027-03-01', to: '2027-03-01' }));
    expect(new Date(query.get('from')!).getTime()).toBeLessThan(new Date(query.get('to')!).getTime());
  });
});
