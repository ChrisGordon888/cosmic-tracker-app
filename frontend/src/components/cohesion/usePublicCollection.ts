import {useEffect, useState} from 'react';

const sources = {
    offerings: '/api/commerce/public',
    items: '/api/commerce/media/public',
};

export function usePublicCollection<T>(key: keyof typeof sources) {
    const [rows, setRows] = useState<T[] | null>(null);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        const request = new AbortController();
        async function load() {
            try {
                const response = await fetch(sources[key], {signal: request.signal});
                if (!response.ok) throw Error();
                const data = await response.json();
                if (!Array.isArray(data?.[key])) throw Error();
                if (!request.signal.aborted) setRows(data[key]);
            } catch {
                if (!request.signal.aborted) setFailed(true);
            }
        }
        void load();
        return () => request.abort();
    }, [key, attempt]);
    return {rows, failed, retry: () => {
        setFailed(false);
        setRows(null);
        setAttempt(n => n+1);
    }};
}
