/**
 * Edu-Nexus SDK Types
 * Core-Template Contract 정의
 */

// 기본 데이터 타입 정의
export interface User {
  id: string;
  name: string;
  email?: string;
  role: 'student' | 'teacher' | 'admin';
  profile?: Record<string, any>;
}

export interface Activity {
  id: string;
  type: string;
  title: string;
  description?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface Attempt {
  id: string;
  activityId: string;
  userId: string;
  startTime: Date;
  endTime?: Date;
  score?: number;
  maxScore?: number;
  status: 'started' | 'completed' | 'failed' | 'timeout';
  data?: Record<string, any>;
}

// Template 컨텍스트 정의
export interface TemplateContext {
  user: User;
  activity: Activity;
  attempt?: Attempt;
  config: Record<string, any>;
  resources: ResourceManager;
}

// 리소스 관리자 인터페이스
export interface ResourceManager {
  getUrl(resourceId: string): Promise<string>;
  loadImage(resourceId: string): Promise<HTMLImageElement>;
  loadAudio(resourceId: string): Promise<HTMLAudioElement>;
  loadText(resourceId: string): Promise<string>;
  loadJson(resourceId: string): Promise<any>;
}

// 이벤트 시스템 정의
export interface TemplateEvent {
  type: string;
  data: any;
  timestamp: Date;
}

export interface ScoreEvent extends TemplateEvent {
  type: 'score';
  data: {
    score: number;
    maxScore: number;
    details?: Record<string, any>;
  };
}

export interface ProgressEvent extends TemplateEvent {
  type: 'progress';
  data: {
    percentage: number;
    step?: string;
    details?: Record<string, any>;
  };
}

export interface ErrorEvent extends TemplateEvent {
  type: 'error';
  data: {
    message: string;
    code?: string;
    details?: Record<string, any>;
  };
}

export interface CompleteEvent extends TemplateEvent {
  type: 'complete';
  data: {
    success: boolean;
    finalScore?: number;
    summary?: Record<string, any>;
  };
}

// Template Contract 인터페이스 (핵심 4개 훅)
export interface TemplateContract {
  /**
   * 템플릿 초기화
   * @param context - 템플릿 실행 컨텍스트
   */
  init(context: TemplateContext): Promise<void> | void;

  /**
   * 템플릿 렌더링
   * @param container - 렌더링할 DOM 컨테이너
   * @param data - 렌더링에 필요한 추가 데이터
   */
  render(container: HTMLElement, data?: any): Promise<void> | void;

  /**
   * 이벤트 처리
   * @param event - 수신된 이벤트
   * @param emit - 이벤트 발송 함수
   */
  onEvent(event: TemplateEvent, emit: (event: TemplateEvent) => void): void;

  /**
   * 템플릿 정리
   */
  dispose(): Promise<void> | void;
}

// 샌드박스 메시지 타입
export interface SandboxMessage {
  id: string;
  type: 'init' | 'render' | 'event' | 'dispose' | 'response' | 'error';
  payload: any;
  timestamp: Date;
}

// Template 메타데이터
export interface TemplateMetadata {
  name: string;
  version: string;
  description: string;
  author: string;
  tags: string[];
  schema: {
    context: Record<string, any>;
    config: Record<string, any>;
    events: Record<string, any>;
  };
  resources: string[];
  dependencies: string[];
  compatibility: string;
}

// 매니페스트 구조
export interface ResourceManifest {
  version: string;
  resources: {
    [resourceId: string]: {
      type: 'image' | 'audio' | 'video' | 'text' | 'json' | 'other';
      url: string;
      metadata?: Record<string, any>;
    };
  };
  lastUpdated: Date;
}

// A/B 테스트 설정
export interface ExperimentConfig {
  id: string;
  name: string;
  description: string;
  variants: {
    [variantId: string]: {
      name: string;
      weight: number;
      config: Record<string, any>;
    };
  };
  criteria: {
    userSegments?: string[];
    timeRange?: {
      start: Date;
      end: Date;
    };
  };
  metrics: string[];
}

// 성능 모니터링 메트릭
export interface PerformanceMetrics {
  loadTime: number;
  renderTime: number;
  memoryUsage: number;
  errorCount: number;
  userInteractions: number;
  completionRate: number;
}