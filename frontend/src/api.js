const BASE_URL = 'https://tn2d1ewrfl.execute-api.us-west-2.amazonaws.com/prod';

let _userId = 'dev-user';
export const setApiUserId = (id) => { _userId = id; };

async function request(path, body, method = 'POST') {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: _userId, ...body }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || data.details || `HTTP ${res.status}`);
  return data;
}

export const analyseResume = (jobDescription, resumeBase64) => request('/analyse', { jobDescription, resumeBase64 });
export const getHistory = () => request('/history', {});
export const saveApplication = (fields) => request('/save', fields);
export const deleteApplication = (applicationId) => request('/delete', { applicationId }, 'DELETE');
export const updateApplication = (fields) => request('/update', fields);
