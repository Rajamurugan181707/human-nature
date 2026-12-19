async function call(path, opts) {
  const r = await fetch(`/api${path}`, { headers: { 'Content-Type': 'application/json' }, ...opts });
  if (!r.ok) throw Object.assign(new Error((await r.json().catch(() => ({}))).error || r.statusText), { status: r.status });
  return r.status === 204 ? null : r.json();
}
export const listAssessments = (u) => call(`/u/${u}/assessments`);
export const saveAssessment = (u, inputs) => call(`/u/${u}/assessments`, { method: 'POST', body: JSON.stringify({ inputs }) });
export const deleteAssessment = (u, id) => call(`/u/${u}/assessments/${id}`, { method: 'DELETE' });
export const listChallenges = (u) => call(`/u/${u}/challenges`);
export const setChallenge = (u, id, daysDone) => call(`/u/${u}/challenges/${id}`, { method: 'PUT', body: JSON.stringify({ daysDone }) });
