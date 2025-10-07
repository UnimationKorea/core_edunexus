/**
 * Edu-Nexus Core - Resource Manager
 * Google Drive 연동 및 리소스 관리 시스템
 */

import { ResourceManager, ResourceManifest } from '../sdk/types.js';

export class DriveResourceManager implements ResourceManager {
  private manifest: ResourceManifest | null = null;
  private cache: Map<string, any> = new Map();
  private loadingPromises: Map<string, Promise<any>> = new Map();

  constructor(
    private config: {
      manifestUrl: string;
      baseUrl: string;
      cacheTimeout: number;
      enableCache: boolean;
      retryAttempts: number;
    }
  ) {
    this.loadManifest();
    this.setupAutoRefresh();
  }

  /**
   * 매니페스트 로드 및 갱신
   */
  private async loadManifest(): Promise<void> {
    try {
      const response = await fetch(this.config.manifestUrl, {
        cache: 'no-cache',
        headers: {
          'Cache-Control': 'no-cache'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to load manifest: ${response.status}`);
      }

      const newManifest: ResourceManifest = await response.json();
      
      // 버전 체크 및 캐시 무효화
      if (this.manifest && this.manifest.version !== newManifest.version) {
        console.log(`📦 Manifest updated: ${this.manifest.version} → ${newManifest.version}`);
        this.invalidateCache();
      }

      this.manifest = newManifest;
      console.log(`✅ Manifest loaded: v${newManifest.version} (${Object.keys(newManifest.resources).length} resources)`);
    } catch (error) {
      console.error('❌ Failed to load resource manifest:', error);
      throw error;
    }
  }

  /**
   * 자동 갱신 설정
   */
  private setupAutoRefresh(): void {
    // 5분마다 매니페스트 체크
    setInterval(() => {
      this.loadManifest().catch(error => {
        console.warn('Manifest refresh failed:', error);
      });
    }, 5 * 60 * 1000);
  }

  /**
   * 리소스 URL 획득
   */
  async getUrl(resourceId: string): Promise<string> {
    if (!this.manifest) {
      await this.loadManifest();
    }

    const resource = this.manifest!.resources[resourceId];
    if (!resource) {
      throw new Error(`Resource not found: ${resourceId}`);
    }

    // 서명된 URL 또는 프록시 URL 반환
    return this.resolveResourceUrl(resource.url);
  }

  /**
   * 이미지 로드
   */
  async loadImage(resourceId: string): Promise<HTMLImageElement> {
    const cacheKey = `img:${resourceId}`;
    
    if (this.config.enableCache && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    if (this.loadingPromises.has(cacheKey)) {
      return this.loadingPromises.get(cacheKey)!;
    }

    const loadPromise = this.createImageLoadPromise(resourceId);
    this.loadingPromises.set(cacheKey, loadPromise);

    try {
      const image = await loadPromise;
      
      if (this.config.enableCache) {
        this.cache.set(cacheKey, image);
        this.scheduleExpiry(cacheKey);
      }
      
      return image;
    } finally {
      this.loadingPromises.delete(cacheKey);
    }
  }

  /**
   * 오디오 로드
   */
  async loadAudio(resourceId: string): Promise<HTMLAudioElement> {
    const cacheKey = `audio:${resourceId}`;
    
    if (this.config.enableCache && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    if (this.loadingPromises.has(cacheKey)) {
      return this.loadingPromises.get(cacheKey)!;
    }

    const loadPromise = this.createAudioLoadPromise(resourceId);
    this.loadingPromises.set(cacheKey, loadPromise);

    try {
      const audio = await loadPromise;
      
      if (this.config.enableCache) {
        this.cache.set(cacheKey, audio);
        this.scheduleExpiry(cacheKey);
      }
      
      return audio;
    } finally {
      this.loadingPromises.delete(cacheKey);
    }
  }

  /**
   * 텍스트 로드
   */
  async loadText(resourceId: string): Promise<string> {
    const cacheKey = `text:${resourceId}`;
    
    if (this.config.enableCache && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    if (this.loadingPromises.has(cacheKey)) {
      return this.loadingPromises.get(cacheKey)!;
    }

    const loadPromise = this.createTextLoadPromise(resourceId);
    this.loadingPromises.set(cacheKey, loadPromise);

    try {
      const text = await loadPromise;
      
      if (this.config.enableCache) {
        this.cache.set(cacheKey, text);
        this.scheduleExpiry(cacheKey);
      }
      
      return text;
    } finally {
      this.loadingPromises.delete(cacheKey);
    }
  }

  /**
   * JSON 로드
   */
  async loadJson(resourceId: string): Promise<any> {
    const text = await this.loadText(resourceId);
    return JSON.parse(text);
  }

  /**
   * 캐시 무효화
   */
  private invalidateCache(): void {
    this.cache.clear();
    this.loadingPromises.clear();
    console.log('🗑️ Resource cache invalidated');
  }

  /**
   * 리소스 URL 해결
   */
  private resolveResourceUrl(resourceUrl: string): string {
    // Google Drive 직접 링크를 뷰어 링크로 변환
    if (resourceUrl.includes('drive.google.com/file/d/')) {
      const fileId = resourceUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/)?.[1];
      if (fileId) {
        return `https://drive.google.com/uc?id=${fileId}&export=view`;
      }
    }

    // 상대 경로를 절대 경로로 변환
    if (resourceUrl.startsWith('/') || resourceUrl.startsWith('./')) {
      return `${this.config.baseUrl}${resourceUrl}`;
    }

    return resourceUrl;
  }

  /**
   * 이미지 로드 Promise 생성
   */
  private async createImageLoadPromise(resourceId: string): Promise<HTMLImageElement> {
    const url = await this.getUrl(resourceId);
    
    return new Promise((resolve, reject) => {
      const img = new Image();
      
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load image: ${resourceId}`));
      
      // CORS 설정
      img.crossOrigin = 'anonymous';
      img.src = url;

      // 타임아웃 설정
      setTimeout(() => {
        reject(new Error(`Image load timeout: ${resourceId}`));
      }, 10000);
    });
  }

  /**
   * 오디오 로드 Promise 생성
   */
  private async createAudioLoadPromise(resourceId: string): Promise<HTMLAudioElement> {
    const url = await this.getUrl(resourceId);
    
    return new Promise((resolve, reject) => {
      const audio = new Audio();
      
      const onCanPlay = () => {
        audio.removeEventListener('canplaythrough', onCanPlay);
        audio.removeEventListener('error', onError);
        resolve(audio);
      };

      const onError = () => {
        audio.removeEventListener('canplaythrough', onCanPlay);
        audio.removeEventListener('error', onError);
        reject(new Error(`Failed to load audio: ${resourceId}`));
      };

      audio.addEventListener('canplaythrough', onCanPlay);
      audio.addEventListener('error', onError);
      
      // CORS 설정
      audio.crossOrigin = 'anonymous';
      audio.preload = 'auto';
      audio.src = url;

      // 타임아웃 설정
      setTimeout(() => {
        reject(new Error(`Audio load timeout: ${resourceId}`));
      }, 15000);
    });
  }

  /**
   * 텍스트 로드 Promise 생성
   */
  private async createTextLoadPromise(resourceId: string): Promise<string> {
    const url = await this.getUrl(resourceId);
    let attempts = 0;

    const fetchWithRetry = async (): Promise<string> => {
      try {
        const response = await fetch(url, {
          headers: {
            'Cache-Control': 'no-cache'
          }
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        return await response.text();
      } catch (error) {
        attempts++;
        if (attempts < this.config.retryAttempts) {
          console.warn(`Retrying resource load (${attempts}/${this.config.retryAttempts}): ${resourceId}`);
          await new Promise(resolve => setTimeout(resolve, 1000 * attempts));
          return fetchWithRetry();
        }
        throw new Error(`Failed to load text resource after ${attempts} attempts: ${resourceId}`);
      }
    };

    return fetchWithRetry();
  }

  /**
   * 캐시 만료 스케줄링
   */
  private scheduleExpiry(cacheKey: string): void {
    setTimeout(() => {
      this.cache.delete(cacheKey);
    }, this.config.cacheTimeout);
  }

  /**
   * 매니페스트 정보 반환
   */
  getManifestInfo() {
    return this.manifest ? {
      version: this.manifest.version,
      resourceCount: Object.keys(this.manifest.resources).length,
      lastUpdated: this.manifest.lastUpdated
    } : null;
  }

  /**
   * 캐시 통계 반환
   */
  getCacheStats() {
    return {
      cacheSize: this.cache.size,
      loadingCount: this.loadingPromises.size,
      cacheEnabled: this.config.enableCache
    };
  }
}

/**
 * 매니페스트 생성 도우미
 */
export class ManifestGenerator {
  static generate(
    resources: Array<{
      id: string;
      type: 'image' | 'audio' | 'video' | 'text' | 'json' | 'other';
      url: string;
      metadata?: Record<string, any>;
    }>
  ): ResourceManifest {
    const manifest: ResourceManifest = {
      version: Date.now().toString(),
      lastUpdated: new Date(),
      resources: {}
    };

    resources.forEach(resource => {
      manifest.resources[resource.id] = {
        type: resource.type,
        url: resource.url,
        metadata: resource.metadata
      };
    });

    return manifest;
  }

  static validateManifest(manifest: any): manifest is ResourceManifest {
    return (
      manifest &&
      typeof manifest.version === 'string' &&
      manifest.lastUpdated instanceof Date &&
      typeof manifest.resources === 'object' &&
      Object.values(manifest.resources).every((resource: any) =>
        resource &&
        typeof resource.type === 'string' &&
        typeof resource.url === 'string'
      )
    );
  }
}