export type ConnectionStatus = 'Connected' | 'Disconnected' | 'Connecting' | 'Error';

export interface TranscriptSegment {
    speaker: string;
    text: string;
    start: number;
    end: number;
}

export interface Decision {
    decision: string;
    confidence: number;
    participants: string[];
    timestamp: string;
}

export interface Topic {
    title: string;
    summary: string;
    start: string;
    end: string;
}

export class BackendService {
    private static instance: BackendService;
    private ws: WebSocket | null = null;
    private reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
    
    private readonly backendUrl = 'ws://localhost:8000/ws/transcribe';
    
    private statusListeners: Set<(status: ConnectionStatus) => void> = new Set();
    private transcriptListeners: Set<(segments: TranscriptSegment[]) => void> = new Set();
    private summaryListeners: Set<(summary: string) => void> = new Set();
    private decisionListeners: Set<(decisions: Decision[]) => void> = new Set();
    private topicListeners: Set<(topics: Topic[]) => void> = new Set();
    private errorListeners: Set<(error: string) => void> = new Set();
    
    private currentStatus: ConnectionStatus = 'Disconnected';

    private constructor() {}

    public static getInstance(): BackendService {
        if (!BackendService.instance) {
            BackendService.instance = new BackendService();
        }
        return BackendService.instance;
    }

    public setAuthToken(token: string) {
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
            chrome.storage.local.set({ meetsaathi_access_token: token });
        }
        try {
            localStorage.setItem('meetsaathi_access_token', token);
        } catch {
            /* ignore storage errors */
        }
    }

    private getStoredToken(): Promise<string | null> {
        return new Promise((resolve) => {
            if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                chrome.storage.local.get(['meetsaathi_access_token'], (result: Record<string, any>) => {
                    const token = result?.meetsaathi_access_token;
                    if (typeof token === 'string' && token.length > 0) {
                        resolve(token);
                    } else {
                        resolve(this.getLocalStorageToken());
                    }
                });
            } else {
                resolve(this.getLocalStorageToken());
            }
        });
    }

    private getLocalStorageToken(): string | null {
        try {
            return localStorage.getItem('meetsaathi_access_token');
        } catch {
            return null;
        }
    }

    public async connect(explicitToken?: string) {
        if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
            return;
        }

        this.updateStatus('Connecting');
        
        try {
            const token = explicitToken || (await this.getStoredToken());
            let url = this.backendUrl;
            if (token) {
                url += `?token=${encodeURIComponent(token)}`;
            }

            this.ws = new WebSocket(url);

            this.ws.onopen = () => {
                console.log('WebSocket connected');
                this.updateStatus('Connected');
                if (this.reconnectTimeout) {
                    clearTimeout(this.reconnectTimeout);
                    this.reconnectTimeout = null;
                }
            };

            this.ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    
                    if (data.segments && Array.isArray(data.segments) && data.segments.length > 0) {
                        this.notifyTranscript(data.segments);
                    } 
                    
                    if (data.summary) {
                        this.notifySummary(data.summary);
                    }
                    
                    if (data.decisions && Array.isArray(data.decisions) && data.decisions.length > 0) {
                        this.notifyDecisions(data.decisions);
                    }
                    
                    if (data.topics && Array.isArray(data.topics) && data.topics.length > 0) {
                        this.notifyTopics(data.topics);
                    }
                    
                    if (data.error) {
                        this.notifyError(`Backend Error: ${data.error}`);
                    }
                } catch (e) {
                    console.warn('Non-JSON message received', event.data);
                }
            };

            this.ws.onerror = (error) => {
                console.error('WebSocket Error:', error);
                this.updateStatus('Error');
                this.notifyError('Failed to connect to backend.');
            };

            this.ws.onclose = () => {
                console.log('WebSocket disconnected');
                this.updateStatus('Disconnected');
                this.ws = null;
                this.scheduleReconnect();
            };
            
        } catch (err) {
            console.error("Failed to initialize WebSocket:", err);
            this.updateStatus('Error');
            this.scheduleReconnect();
        }
    }

    private scheduleReconnect() {
        if (!this.reconnectTimeout) {
            console.log('Scheduling reconnect in 3 seconds...');
            this.reconnectTimeout = setTimeout(() => {
                this.reconnectTimeout = null;
                this.connect();
            }, 3000);
        }
    }

    public disconnect() {
        if (this.reconnectTimeout) {
            clearTimeout(this.reconnectTimeout);
            this.reconnectTimeout = null;
        }
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
        this.updateStatus('Disconnected');
    }

    public sendAudioChunk(data: Blob | ArrayBuffer) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(data);
        } else {
            console.warn('Cannot send audio chunk. WebSocket is not open.');
        }
    }

    /**
     * Send a speaker event (participant name + timestamp) to the backend
     * via the existing /ws/transcribe WebSocket as a JSON text message.
     * The backend distinguishes text (speaker events) from binary (audio).
     */
    public sendSpeakerEvent(participantName: string, timestamp: number) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            const payload = JSON.stringify({
                type: 'SPEAKER_EVENT',
                participantName,
                timestamp,
            });
            this.ws.send(payload);
        }
    }

    /**
     * Tell the backend the local user's real name (from Google Meet profile).
     * The backend uses this as the fallback speaker name.
     */
    public sendLocalUserName(name: string) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            const payload = JSON.stringify({
                type: 'SET_LOCAL_USER',
                name,
            });
            this.ws.send(payload);
            console.log(`[BackendService] Sent local user name: ${name}`);
        }
    }

    public onStatusChange(callback: (status: ConnectionStatus) => void) {
        this.statusListeners.add(callback);
        callback(this.currentStatus);
        return () => this.statusListeners.delete(callback);
    }

    public onTranscript(callback: (segments: TranscriptSegment[]) => void) {
        this.transcriptListeners.add(callback);
        return () => this.transcriptListeners.delete(callback);
    }

    public onSummary(callback: (summary: string) => void) {
        this.summaryListeners.add(callback);
        return () => this.summaryListeners.delete(callback);
    }

    public onDecision(callback: (decisions: Decision[]) => void) {
        this.decisionListeners.add(callback);
        return () => this.decisionListeners.delete(callback);
    }
    
    public onTopic(callback: (topics: Topic[]) => void) {
        this.topicListeners.add(callback);
        return () => this.topicListeners.delete(callback);
    }

    public onError(callback: (error: string) => void) {
        this.errorListeners.add(callback);
        return () => this.errorListeners.delete(callback);
    }

    private updateStatus(status: ConnectionStatus) {
        this.currentStatus = status;
        this.statusListeners.forEach(listener => listener(status));
    }

    private notifyTranscript(segments: TranscriptSegment[]) {
        this.transcriptListeners.forEach(listener => listener(segments));
    }

    private notifySummary(summary: string) {
        this.summaryListeners.forEach(listener => listener(summary));
    }

    private notifyDecisions(decisions: Decision[]) {
        this.decisionListeners.forEach(listener => listener(decisions));
    }
    
    private notifyTopics(topics: Topic[]) {
        this.topicListeners.forEach(listener => listener(topics));
    }

    private notifyError(error: string) {
        this.errorListeners.forEach(listener => listener(error));
    }
}

export const backendService = BackendService.getInstance();
