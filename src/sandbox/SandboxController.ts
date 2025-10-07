/**
 * Edu-Nexus Sandbox Controller
 * Template Sandbox 격리 및 보안 제어
 */

import { SandboxMessage } from '../sdk/types.js';

export interface SandboxConfig {
  maxExecutionTime: number;
  memoryLimit: number;
  allowedOrigins: string[];
  enableCSP: boolean;
  restrictedAPIs: string[];
}

export class SandboxController {
  private sandboxes: Map<string, SandboxInstance> = new Map();
  
  constructor(private config: SandboxConfig) {
    this.setupGlobalHandlers();
  }

  /**
   * 새로운 Sandbox 생성
   */
  createSandbox(
    sandboxId: string, 
    templateCode: string, 
    permissions: SandboxPermissions
  ): SandboxInstance {
    const instance = new SandboxInstance(
      sandboxId,
      templateCode,
      permissions,
      this.config
    );
    
    this.sandboxes.set(sandboxId, instance);
    return instance;
  }

  /**
   * Sandbox 제거
   */
  destroySandbox(sandboxId: string): void {
    const instance = this.sandboxes.get(sandboxId);
    if (instance) {
      instance.destroy();
      this.sandboxes.delete(sandboxId);
    }
  }

  /**
   * 모든 Sandbox 정리
   */
  destroyAll(): void {
    for (const [id, instance] of this.sandboxes) {
      instance.destroy();
    }
    this.sandboxes.clear();
  }

  /**
   * Sandbox 통계
   */
  getStats() {
    return {
      activeSandboxes: this.sandboxes.size,
      instances: Array.from(this.sandboxes.entries()).map(([id, instance]) => ({
        id,
        status: instance.getStatus(),
        memoryUsage: instance.getMemoryUsage(),
        uptime: instance.getUptime()
      }))
    };
  }

  private setupGlobalHandlers(): void {
    // 전역 에러 핸들러
    window.addEventListener('error', (event) => {
      // Sandbox 관련 에러 필터링
      if (event.filename?.includes('sandbox')) {
        console.warn('Sandbox error captured:', event.error);
        event.preventDefault();
      }
    });

    // 전역 PostMessage 핸들러
    window.addEventListener('message', (event) => {
      const message = event.data as SandboxMessage;
      if (message && message.type && typeof message.payload === 'object') {
        this.handleSandboxMessage(event);
      }
    });
  }

  private handleSandboxMessage(event: MessageEvent): void {
    const message = event.data as SandboxMessage;
    
    // Origin 검증
    if (!this.config.allowedOrigins.includes('*') && 
        !this.config.allowedOrigins.includes(event.origin)) {
      console.warn('Rejected message from unauthorized origin:', event.origin);
      return;
    }

    // Sandbox 인스턴스 찾기
    for (const [id, instance] of this.sandboxes) {
      if (instance.getOrigin() === event.origin) {
        instance.handleMessage(message);
        break;
      }
    }
  }
}

/**
 * Sandbox 권한 설정
 */
export interface SandboxPermissions {
  allowScripts: boolean;
  allowForms: boolean;
  allowSameOrigin: boolean;
  allowTopNavigation: boolean;
  allowPopups: boolean;
  allowModals: boolean;
  allowPointerLock: boolean;
  customPermissions: string[];
}

/**
 * 개별 Sandbox 인스턴스
 */
export class SandboxInstance {
  private iframe: HTMLIFrameElement | null = null;
  private status: 'initializing' | 'ready' | 'running' | 'error' | 'destroyed' = 'initializing';
  private startTime: number = Date.now();
  private messageHandlers: Map<string, Function> = new Map();
  private executionTimer: number | null = null;
  private memoryMonitor: number | null = null;

  constructor(
    private sandboxId: string,
    private templateCode: string,
    private permissions: SandboxPermissions,
    private config: SandboxConfig
  ) {
    this.initialize();
  }

  /**
   * Sandbox 초기화
   */
  private async initialize(): Promise<void> {
    try {
      this.createIframe();
      await this.loadTemplate();
      this.setupMonitoring();
      this.status = 'ready';
      console.log(`✅ Sandbox ready: ${this.sandboxId}`);
    } catch (error) {
      this.status = 'error';
      console.error(`❌ Sandbox initialization failed: ${this.sandboxId}`, error);
      throw error;
    }
  }

  /**
   * iframe 생성 및 설정
   */
  private createIframe(): void {
    this.iframe = document.createElement('iframe');
    
    // Sandbox 권한 설정
    const sandboxPerms: string[] = [];
    if (this.permissions.allowScripts) sandboxPerms.push('allow-scripts');
    if (this.permissions.allowForms) sandboxPerms.push('allow-forms');
    if (this.permissions.allowSameOrigin) sandboxPerms.push('allow-same-origin');
    if (this.permissions.allowTopNavigation) sandboxPerms.push('allow-top-navigation');
    if (this.permissions.allowPopups) sandboxPerms.push('allow-popups');
    if (this.permissions.allowModals) sandboxPerms.push('allow-modals');
    if (this.permissions.allowPointerLock) sandboxPerms.push('allow-pointer-lock');
    
    sandboxPerms.push(...this.permissions.customPermissions);
    
    this.iframe.setAttribute('sandbox', sandboxPerms.join(' '));

    // 스타일 설정 (숨김)
    this.iframe.style.cssText = `
      position: absolute;
      left: -9999px;
      top: -9999px;
      width: 1px;
      height: 1px;
      border: none;
      opacity: 0;
      pointer-events: none;
    `;

    // ID 설정
    this.iframe.id = `sandbox-${this.sandboxId}`;
    
    document.body.appendChild(this.iframe);
  }

  /**
   * Template 로드
   */
  private async loadTemplate(): Promise<void> {
    if (!this.iframe) throw new Error('iframe not created');

    const html = this.generateSandboxHTML();
    
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Template load timeout'));
      }, this.config.maxExecutionTime);

      this.iframe!.onload = () => {
        clearTimeout(timeout);
        resolve();
      };

      this.iframe!.onerror = () => {
        clearTimeout(timeout);
        reject(new Error('Template load error'));
      };

      this.iframe!.srcdoc = html;
    });
  }

  /**
   * Sandbox HTML 생성
   */
  private generateSandboxHTML(): string {
    const cspHeader = this.config.enableCSP ? `
      <meta http-equiv="Content-Security-Policy" content="
        default-src 'self' 'unsafe-inline' 'unsafe-eval';
        script-src 'self' 'unsafe-inline' 'unsafe-eval';
        connect-src 'self';
        img-src 'self' data: blob:;
        media-src 'self' data: blob:;
        style-src 'self' 'unsafe-inline';
      ">
    ` : '';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        ${cspHeader}
        <title>Sandbox: ${this.sandboxId}</title>
        <style>
          body {
            margin: 0;
            padding: 0;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }
          
          .sandbox-container {
            position: relative;
            width: 100%;
            height: 100%;
          }

          .error-display {
            color: #e74c3c;
            background: #fdf2f2;
            padding: 10px;
            border: 1px solid #f5c6cb;
            border-radius: 4px;
            font-family: monospace;
            margin: 10px;
          }
        </style>
      </head>
      <body>
        <div class="sandbox-container" id="sandbox-root"></div>
        
        <script>
          (function() {
            'use strict';
            
            // Sandbox 환경 설정
            const SANDBOX_ID = '${this.sandboxId}';
            const MAX_EXECUTION_TIME = ${this.config.maxExecutionTime};
            const MEMORY_LIMIT = ${this.config.memoryLimit};
            
            // 제한된 API 차단
            const RESTRICTED_APIS = ${JSON.stringify(this.config.restrictedAPIs)};
            
            // API 차단 로직
            RESTRICTED_APIS.forEach(api => {
              if (window[api]) {
                window[api] = function() {
                  throw new Error('API access denied: ' + api);
                };
              }
            });

            // 메모리 모니터링
            let memoryUsage = 0;
            const checkMemory = () => {
              if (performance.memory) {
                memoryUsage = performance.memory.usedJSHeapSize;
                if (memoryUsage > MEMORY_LIMIT) {
                  throw new Error('Memory limit exceeded: ' + Math.round(memoryUsage / 1024 / 1024) + 'MB');
                }
              }
            };

            // 실행 시간 모니터링
            let executionStart = Date.now();
            const checkExecutionTime = () => {
              const elapsed = Date.now() - executionStart;
              if (elapsed > MAX_EXECUTION_TIME) {
                throw new Error('Execution time limit exceeded: ' + elapsed + 'ms');
              }
            };

            // 전역 에러 핸들러
            window.addEventListener('error', function(event) {
              sendMessage('error', {
                message: event.error?.message || event.message,
                filename: event.filename,
                lineno: event.lineno,
                colno: event.colno,
                stack: event.error?.stack
              });
            });

            window.addEventListener('unhandledrejection', function(event) {
              sendMessage('error', {
                message: 'Unhandled Promise rejection: ' + event.reason,
                stack: event.reason?.stack
              });
            });

            // 통신 함수
            function sendMessage(type, payload) {
              const message = {
                id: Date.now() + '_' + Math.random().toString(36).substr(2, 9),
                type: type,
                payload: payload,
                timestamp: new Date(),
                sandboxId: SANDBOX_ID
              };
              
              try {
                parent.postMessage(message, '*');
              } catch (error) {
                console.error('Failed to send message:', error);
              }
            }

            // 메시지 리스너
            window.addEventListener('message', function(event) {
              try {
                const message = event.data;
                if (!message || !message.type) return;

                // 실행 시간 및 메모리 체크
                checkExecutionTime();
                checkMemory();

                // 템플릿 메시지 처리
                if (window.template && typeof window.template === 'object') {
                  switch(message.type) {
                    case 'init':
                      if (typeof window.template.init === 'function') {
                        executionStart = Date.now();
                        window.template.init(message.payload.context);
                      }
                      break;
                      
                    case 'render':
                      if (typeof window.template.render === 'function') {
                        const container = document.getElementById(message.payload.containerId) || 
                                        document.getElementById('sandbox-root');
                        window.template.render(container, message.payload.data);
                      }
                      break;
                      
                    case 'event':
                      if (typeof window.template.onEvent === 'function') {
                        window.template.onEvent(message.payload.event, function(responseEvent) {
                          sendMessage('template-event', responseEvent);
                        });
                      }
                      break;
                      
                    case 'dispose':
                      if (typeof window.template.dispose === 'function') {
                        window.template.dispose();
                      }
                      break;
                  }
                }

                // 응답 전송
                sendMessage('response', {
                  id: message.id,
                  success: true,
                  memoryUsage: memoryUsage
                });

              } catch (error) {
                sendMessage('error', {
                  id: event.data?.id,
                  message: error.message,
                  stack: error.stack
                });
              }
            });

            // Template 코드 로드
            try {
              ${this.templateCode}
              
              // Template 계약 검증
              if (!window.template || typeof window.template !== 'object') {
                throw new Error('Template must export a valid contract object');
              }
              
              const requiredMethods = ['init', 'render', 'onEvent', 'dispose'];
              const missingMethods = requiredMethods.filter(method => 
                typeof window.template[method] !== 'function'
              );
              
              if (missingMethods.length > 0) {
                throw new Error('Template missing required methods: ' + missingMethods.join(', '));
              }
              
              sendMessage('ready', {
                sandboxId: SANDBOX_ID,
                memoryUsage: memoryUsage
              });
              
            } catch (error) {
              sendMessage('error', {
                message: 'Template initialization failed: ' + error.message,
                stack: error.stack
              });
              
              // 에러 표시
              document.body.innerHTML = \`
                <div class="error-display">
                  <h3>Template Error</h3>
                  <p><strong>Message:</strong> \${error.message}</p>
                  <pre>\${error.stack || 'No stack trace available'}</pre>
                </div>
              \`;
            }

            // 주기적 모니터링
            setInterval(() => {
              try {
                checkMemory();
                checkExecutionTime();
              } catch (error) {
                sendMessage('error', {
                  message: error.message,
                  type: 'monitoring'
                });
              }
            }, 1000);

          })();
        </script>
      </body>
      </html>
    `;
  }

  /**
   * 모니터링 설정
   */
  private setupMonitoring(): void {
    // 실행 시간 모니터링
    this.executionTimer = window.setInterval(() => {
      if (this.getUptime() > this.config.maxExecutionTime) {
        console.warn(`Sandbox execution timeout: ${this.sandboxId}`);
        this.destroy();
      }
    }, 1000);

    // 메모리 모니터링 (5초마다)
    this.memoryMonitor = window.setInterval(() => {
      // iframe의 performance.memory는 직접 접근 불가능하므로 
      // postMessage로 메모리 정보 요청
      this.sendMessage('memory-check', {});
    }, 5000);
  }

  /**
   * 메시지 전송
   */
  sendMessage(type: string, payload: any): void {
    if (!this.iframe?.contentWindow) return;

    const message: SandboxMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: type as any,
      payload,
      timestamp: new Date()
    };

    this.iframe.contentWindow.postMessage(message, '*');
  }

  /**
   * 메시지 핸들러 등록
   */
  onMessage(type: string, handler: Function): void {
    this.messageHandlers.set(type, handler);
  }

  /**
   * 메시지 처리
   */
  handleMessage(message: SandboxMessage): void {
    const handler = this.messageHandlers.get(message.type);
    if (handler) {
      try {
        handler(message.payload);
      } catch (error) {
        console.error(`Message handler error (${message.type}):`, error);
      }
    }

    // 기본 메시지 처리
    switch (message.type) {
      case 'ready':
        this.status = 'ready';
        break;
      case 'error':
        this.status = 'error';
        console.error(`Sandbox error (${this.sandboxId}):`, message.payload);
        break;
      case 'response':
        // 메모리 사용량 업데이트
        if (message.payload.memoryUsage) {
          // 메모리 사용량 저장 로직
        }
        break;
    }
  }

  /**
   * Sandbox 상태
   */
  getStatus(): string {
    return this.status;
  }

  /**
   * 메모리 사용량 (추정치)
   */
  getMemoryUsage(): number {
    // 실제 구현에서는 postMessage를 통해 정확한 값을 가져와야 함
    return 0;
  }

  /**
   * 업타임
   */
  getUptime(): number {
    return Date.now() - this.startTime;
  }

  /**
   * Origin 반환
   */
  getOrigin(): string {
    return this.iframe?.src || 'about:srcdoc';
  }

  /**
   * Sandbox 제거
   */
  destroy(): void {
    if (this.iframe) {
      this.iframe.remove();
      this.iframe = null;
    }

    if (this.executionTimer) {
      clearInterval(this.executionTimer);
      this.executionTimer = null;
    }

    if (this.memoryMonitor) {
      clearInterval(this.memoryMonitor);
      this.memoryMonitor = null;
    }

    this.status = 'destroyed';
    this.messageHandlers.clear();
    
    console.log(`🗑️ Sandbox destroyed: ${this.sandboxId}`);
  }
}