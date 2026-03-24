import { apiClient } from './apiClient';

export async function joinSchemeRequest(schemeId: string, subscriberId: string) {
    try {
        return await apiClient.post('/api/join-requests', {
            scheme_id: schemeId,
            subscriber_id: subscriberId,
            status: 'PENDING'
        });
    } catch (error: any) {
        if (error.message?.includes('already')) {
            throw new Error('You have already requested to join this scheme.');
        }
        throw error;
    }
}

export async function hasRequested(schemeId: string, subscriberId: string) {
    try {
        const data = await apiClient.post('/api/join-requests/check', {
            scheme_id: schemeId,
            subscriber_id: subscriberId
        });
        return data.hasRequested;
    } catch {
        return false;
    }
}
