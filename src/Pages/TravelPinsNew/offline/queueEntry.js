import {v4 as uuidv4} from 'uuid';

// 排隊超過這麼多天就醒目提醒使用者連上網路送出;要調只改這一個數(決策 24vsz-1 第 25 點)。
export const STALE_AFTER_DAYS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

export const newClientRef = () => uuidv4();

export const isStale = (entry, now = new Date()) =>
    now.getTime() - new Date(entry.queuedAt).getTime() > STALE_AFTER_DAYS * DAY_MS;

const readBytes = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
});

const storedFile = async (file, fallbackName) => ({
    name: file.name || fallbackName,
    mime: file.type || '',
    data: await readBytes(file),
});

const toFile = (stored) => new File([stored.data], stored.name, {type: stored.mime});

const previewUrl = (file) => {
    try {
        return URL.createObjectURL(file);
    } catch {
        return '';
    }
};

export async function buildQueueEntry({id, queuedAt, titleIsAuto, fields, photos = [], voiceNotes = []}) {
    const storedPhotos = await Promise.all(photos.map(async (photo) => (photo.file
        ? {type: 'file', ...(await storedFile(photo.file, 'photo.jpg'))}
        : {type: 'url', url: photo.url})));
    const storedVoiceNotes = await Promise.all(voiceNotes.map(async (note) => ({
        ...(await storedFile(note.file, 'voice-note.m4a')),
        duration: note.duration,
    })));
    return {
        id,
        queuedAt,
        titleIsAuto: !!titleIsAuto,
        error: null,
        fields,
        photos: storedPhotos,
        voiceNotes: storedVoiceNotes,
    };
}

export const entryPhotoItems = (entry) => entry.photos.map((photo, index) => {
    if (photo.type === 'url') return {key: `queued-url-${index}`, url: photo.url};
    const file = toFile(photo);
    return {key: `queued-photo-${index}`, url: '', file, preview: previewUrl(file)};
});

export const entryVoiceNoteItems = (entry) => entry.voiceNotes.map((note, index) => ({
    key: `queued-voice-${index}`,
    file: toFile(note),
    duration: note.duration,
}));

export const entryToPinData = (entry) => {
    const {trip_new_name: _tripNewName, post_links: _postLinks, ...fields} = entry.fields;
    return {
        ...fields,
        client_ref: entry.id,
        photos: entry.photos.map((photo) => (photo.type === 'url' ? {url: photo.url} : {file: toFile(photo)})),
        voice_notes: entry.voiceNotes.map((note) => ({file: toFile(note), duration: note.duration})),
    };
};
