export async function checkInternet(fetchRequest = fetch) {
  try {
    const response = await fetchRequest('https://www.gstatic.com/generate_204', {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(5000),
    })
    if (response.body) await response.body.cancel()
    return { reachable: response.status === 204 }
  } catch (error) {
    if (error instanceof TypeError || (error instanceof Error && error.name === 'TimeoutError')) {
      return { reachable: false }
    }
    throw error
  }
}
