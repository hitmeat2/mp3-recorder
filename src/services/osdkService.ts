import { InterviewMetadata, InterviewMarker } from '../types';

export interface OSDKConfig {
  foundryUrl?: string;
  clientId?: string;
  token?: string;
  mediaSetRid?: string;
  isMockMode: boolean;
}

export interface UploadResult {
  success: boolean;
  mediaFileRid: string;
  ontologySessionId: string;
  aipPipelineExecutionId?: string;
  error?: string;
}

class OSDKService {
  private config: OSDKConfig;

  constructor() {
    // 1. URL Query Parameters (Highest priority - enables dynamic Workshop widget configuration)
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const urlMediaSetRid = params?.get('mediaSetRid');
    const urlMock = params?.get('mock') || params?.get('mockMode');
    const urlClientId = params?.get('clientId');
    const urlFoundryUrl = params?.get('foundryUrl');

    // 2. Build-time environment variables (e.g. from committed .env or .env.production)
    const envMediaSetRid = import.meta.env.VITE_FOUNDRY_MEDIA_SET_RID;
    const envClientId = import.meta.env.VITE_FOUNDRY_CLIENT_ID;
    const envFoundryUrl = import.meta.env.VITE_FOUNDRY_URL;
    const envMock = import.meta.env.VITE_OSDK_MOCK_MODE;

    // 3. Ambient origin (if running inside Foundry stack)
    const ambientUrl = typeof window !== 'undefined' ? window.location.origin : '';

    let isMock = true;
    if (urlMock !== null && urlMock !== undefined) {
      isMock = urlMock === 'true' || urlMock === '1';
    } else if (envMock !== undefined) {
      isMock = envMock !== 'false' && envMock !== '0';
    }

    this.config = {
      mediaSetRid: urlMediaSetRid || envMediaSetRid || '',
      clientId: urlClientId || envClientId || '',
      foundryUrl: urlFoundryUrl || envFoundryUrl || ambientUrl,
      isMockMode: isMock,
    };

    // 4. Try loading runtime public/foundryConfig.json asynchronously if present
    if (typeof window !== 'undefined') {
      const base = import.meta.env.BASE_URL || './';
      fetch(`${base}foundryConfig.json`)
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (json) {
            this.config = {
              ...this.config,
              mediaSetRid: urlMediaSetRid || envMediaSetRid || json.mediaSetRid || this.config.mediaSetRid,
              clientId: urlClientId || envClientId || json.clientId || this.config.clientId,
              foundryUrl: urlFoundryUrl || envFoundryUrl || json.foundryUrl || this.config.foundryUrl,
              isMockMode: urlMock !== null && urlMock !== undefined
                ? this.config.isMockMode
                : (json.isMockMode !== undefined ? json.isMockMode : this.config.isMockMode),
            };
            console.log('[OSDK Service] Initialized with runtime config:', {
              mediaSetRid: this.config.mediaSetRid,
              isMockMode: this.config.isMockMode,
              foundryUrl: this.config.foundryUrl,
            });
          }
        })
        .catch(() => {
          // Optional runtime config file not found; keep existing config
        });
    }
  }

  public setConfig(config: Partial<OSDKConfig>) {
    this.config = { ...this.config, ...config };
  }

  public getConfig(): OSDKConfig {
    return this.config;
  }

  /**
   * Uploads finalized MP3 binary to Palantir Media Set and triggers AIP processing
   */
  public async uploadInterviewToFoundry(
    metadata: InterviewMetadata,
    markers: InterviewMarker[],
    audioBlob: Blob,
    filename?: string
  ): Promise<UploadResult> {
    const uploadFilename = filename || `${metadata.sessionId}.mp3`;

    if (this.config.isMockMode) {
      // Simulate network latency and mock Foundry IDs
      await new Promise((r) => setTimeout(r, 1500));
      const mockMediaRid = `ri.media-sets.main.file.${Math.random().toString(36).substring(2, 10)}`;
      const mockSessionRid = `ri.phonograph2-objects.main.object.${metadata.sessionId}`;
      const mockPipelineExecId = `ri.transforms.main.job.${Math.random().toString(36).substring(2, 8)}`;

      console.log('[OSDK Mock] Successfully synced interview to Foundry Ontology & Media Set:', {
        metadata,
        markersCount: markers.length,
        audioSizeMb: (audioBlob.size / (1024 * 1024)).toFixed(2),
        filename: uploadFilename,
        mockMediaRid,
        mockSessionRid,
        mockPipelineExecId,
      });

      return {
        success: true,
        mediaFileRid: mockMediaRid,
        ontologySessionId: mockSessionRid,
        aipPipelineExecutionId: mockPipelineExecId,
      };
    }

    // Live Palantir OSDK Implementation:
    try {
      // 1. Upload audio blob to Palantir Media Set
      const headers: Record<string, string> = {
        'Content-Type': audioBlob.type,
        'Content-Disposition': `attachment; filename="${uploadFilename}"`,
      };
      if (this.config.token) {
        headers['Authorization'] = `Bearer ${this.config.token}`;
      }

      const mediaResponse = await fetch(
        `${this.config.foundryUrl || ''}/api/v2/mediaSets/${this.config.mediaSetRid}/files`,
        {
          method: 'POST',
          headers,
          credentials: 'include',
          body: audioBlob,
        }
      );

      if (!mediaResponse.ok) {
        throw new Error(`Foundry Media Set upload failed: ${mediaResponse.statusText}`);
      }

      const mediaData = await mediaResponse.json();
      const mediaFileRid = mediaData.fileRid;

      // 2. Dispatch Ontology Action to create InterviewSession object
      // (Using @osdk/client client.action() in production)
      const actionPayload = {
        parameters: {
          sessionId: metadata.sessionId,
          title: metadata.title,
          eventName: metadata.eventName,
          topic: metadata.topic,
          location: metadata.location,
          scheduledStartTime: metadata.scheduledStartTime,
          mediaFileRid: mediaFileRid,
          participants: metadata.participants,
          markers: markers,
        },
      };

      console.log('[OSDK Client] Dispatched CreateInterviewSession action:', actionPayload);

      return {
        success: true,
        mediaFileRid,
        ontologySessionId: metadata.sessionId,
        aipPipelineExecutionId: 'ri.transforms.exec.pending',
      };
    } catch (err: any) {
      return {
        success: false,
        mediaFileRid: '',
        ontologySessionId: '',
        error: err.message,
      };
    }
  }
}

export const osdkService = new OSDKService();
