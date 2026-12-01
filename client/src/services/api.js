const API_BASE = '/api';

async function handleJsonResponse(res, defaultMsg) {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`Backend server unreachable or returned non-JSON response (${res.status}). Please verify server is running on port 5000.`);
  }

  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error('Failed to parse response from server.');
  }

  if (!res.ok) {
    throw new Error(data?.error || defaultMsg);
  }
  return data;
}

export async function fetchConfig() {
  try {
    const res = await fetch(`${API_BASE}/config`);
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) return null;
    return await res.json();
  } catch (err) {
    console.error('Failed to fetch config:', err);
    return null;
  }
}

export async function createRoom(nickname, profilePicture = null) {
  const res = await fetch(`${API_BASE}/rooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nickname, profilePicture })
  });
  return handleJsonResponse(res, 'Failed to create room.');
}

export async function joinRoom(roomId, nickname, profilePicture = null) {
  const res = await fetch(`${API_BASE}/rooms/${roomId}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nickname, profilePicture })
  });
  return handleJsonResponse(res, 'Failed to join room.');
}

export async function getRoom(roomId) {
  const res = await fetch(`${API_BASE}/rooms/${roomId}`);
  return handleJsonResponse(res, 'Room not found.');
}

export async function uploadMedia(roomId, userId, file) {
  const formData = new FormData();
  formData.append('media', file);

  const res = await fetch(`${API_BASE}/rooms/${roomId}/media`, {
    method: 'POST',
    headers: {
      'x-user-id': userId
    },
    body: formData
  });

  return handleJsonResponse(res, 'Failed to upload media file.');
}

export function getMediaUrl(roomId) {
  return `${API_BASE}/rooms/${roomId}/media`;
}
