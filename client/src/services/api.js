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

export function uploadMedia(roomId, userId, file, onProgress) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('media', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}/rooms/${roomId}/media`);
    xhr.setRequestHeader('x-user-id', userId);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        const percent = Math.min(100, Math.round((event.loaded / event.total) * 100));
        onProgress(percent, event.loaded, event.total);
      }
    };

    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        reject(new Error(`Backend server returned invalid response (${xhr.status}).`));
        return;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
      } else {
        reject(new Error(data?.error || 'Failed to upload media file.'));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading media file.'));
    };

    xhr.send(formData);
  });
}

export function getMediaUrl(roomId, mediaId = null) {
  const base = `${API_BASE}/rooms/${roomId}/media`;
  return mediaId ? `${base}?v=${encodeURIComponent(mediaId)}` : base;
}

export async function deleteRoomMedia(roomId, userId) {
  const res = await fetch(`${API_BASE}/rooms/${roomId}/media`, {
    method: 'DELETE',
    headers: {
      'x-user-id': userId
    }
  });
  return handleJsonResponse(res, 'Failed to delete uploaded media.');
}
