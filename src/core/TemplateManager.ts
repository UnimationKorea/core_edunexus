/**
 * Edu-Nexus Core - Template Manager
 * Template 라이프사이클 관리 및 Sandbox 통신
 */

import { 
  TemplateContract, 
  TemplateContext, 
  TemplateEvent, 
  TemplateMetadata,
  SandboxMessage,
  PerformanceMetrics
} from '../sdk/types.js';

export class TemplateManager {
  private templates: Map<string, TemplateInstance> = new Map();
  private eventBus: EventTarget = new EventTarget();
  
  constructor(
    private config: {
      sandboxOrigin: string;
      maxExecutionTime: number;
      memoryLimit: number;
      enableMetrics: boolean;
    }
  ) {}

  /**
   * Template 등록 및 로드
   */
  async registerTemplate(
    templateId: string, 
    metadata: TemplateMetadata,
    bundleUrl: string
  ): Promise<void> {
    try {
      const instance = new TemplateInstance(
        templateId,
        metadata,
        bundleUrl,
        this.config
      );

      await instance.load();
      this.templates.set(templateId, instance);

      console.log(`✅ Template registered: ${templateId}@${metadata.version}`);
    } catch (error) {
      console.error(`❌ Failed to register template: ${templateId}`, error);
      throw error;
    }
  }

  /**
   * Template 실행
   */
  async executeTemplate(
    templateId: string,
    context: TemplateContext,
    container: HTMLElement
  ): Promise<string> {
    const instance = this.templates.get(templateId);
    if (!instance) {
      throw new Error(`Template not found: ${templateId}`);
    }

    const executionId = `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    try {
      await instance.execute(executionId, context, container);
      
      // 이벤트 리스너 설정
      this.setupEventHandlers(instance, executionId);
      
      return executionId;
    } catch (error) {
      console.error(`❌ Failed to execute template: ${templateId}`, error);
      throw error;
    }
  }

  /**
   * Template 실행 중단
   */
  async stopExecution(executionId: string): Promise<void> {
    for (const [templateId, instance] of this.templates) {
      if (instance.hasExecution(executionId)) {
        await instance.stopExecution(executionId);
        return;
      }
    }
    throw new Error(`Execution not found: ${executionId}`);
  }

  /**
   * 이벤트 발송
   */
  sendEvent(executionId: string, event: TemplateEvent): void {
    for (const [templateId, instance] of this.templates) {
      if (instance.hasExecution(executionId)) {
        instance.sendEvent(executionId, event);
        return;
      }
    }
    console.warn(`Execution not found for event: ${executionId}`);
  }

  /**
   * 이벤트 리스너 등록
   */
  addEventListener(type: string, listener: EventListener): void {
    this.eventBus.addEventListener(type, listener);
  }

  /**
   * 성능 메트릭 수집
   */
  getMetrics(templateId: string): PerformanceMetrics | null {
    const instance = this.templates.get(templateId);
    return instance?.getMetrics() || null;
  }

  /**
   * Template 언로드
   */
  async unregisterTemplate(templateId: string): Promise<void> {
    const instance = this.templates.get(templateId);
    if (instance) {
      await instance.dispose();
      this.templates.delete(templateId);
      console.log(`🗑️ Template unregistered: ${templateId}`);
    }
  }

  private setupEventHandlers(instance: TemplateInstance, executionId: string): void {
    instance.addEventListener('template-event', (event: CustomEvent) => {
      const templateEvent = new CustomEvent('template-event', {
        detail: {
          executionId,
          templateId: instance.getTemplateId(),
          ...event.detail
        }
      });
      this.eventBus.dispatchEvent(templateEvent);
    });

    instance.addEventListener('template-error', (event: CustomEvent) => {
      const errorEvent = new CustomEvent('template-error', {
        detail: {
          executionId,
          templateId: instance.getTemplateId(),
          ...event.detail
        }
      });
      this.eventBus.dispatchEvent(errorEvent);
    });
  }
}

/**
 * 개별 Template 인스턴스 관리
 */
class TemplateInstance extends EventTarget {
  private sandbox: HTMLIFrameElement | null = null;
  private executions: Map<string, ExecutionContext> = new Map();
  private metrics: PerformanceMetrics;
  private loaded: boolean = false;

  constructor(
    private templateId: string,
    private metadata: TemplateMetadata,
    private bundleUrl: string,
    private config: any
  ) {
    super();
    this.metrics = {
      loadTime: 0,
      renderTime: 0,
      memoryUsage: 0,
      errorCount: 0,
      userInteractions: 0,
      completionRate: 0
    };
  }

  async load(): Promise<void> {
    const startTime = performance.now();

    try {
      // Sandbox iframe 생성
      this.sandbox = this.createSandbox();
      
      // Template 번들 로드
      await this.loadBundle();
      
      this.metrics.loadTime = performance.now() - startTime;
      this.loaded = true;
      
      console.log(`📦 Template loaded: ${this.templateId} (${this.metrics.loadTime.toFixed(2)}ms)`);
    } catch (error) {
      this.metrics.errorCount++;
      throw error;
    }
  }

  async execute(
    executionId: string,
    context: TemplateContext,
    container: HTMLElement
  ): Promise<void> {
    if (!this.loaded || !this.sandbox) {
      throw new Error('Template not loaded');
    }

    const startTime = performance.now();
    const execution = new ExecutionContext(executionId, context, container);
    
    this.executions.set(executionId, execution);

    try {
      // 1. 초기화
      await this.sendSandboxMessage('init', { context });
      
      // 2. 렌더링
      await this.sendSandboxMessage('render', { 
        containerId: this.setupContainer(container, executionId)
      });
      
      execution.renderTime = performance.now() - startTime;
      this.metrics.renderTime = Math.max(this.metrics.renderTime, execution.renderTime);
      
      console.log(`🎨 Template executed: ${executionId} (${execution.renderTime.toFixed(2)}ms)`);
    } catch (error) {
      this.metrics.errorCount++;
      throw error;
    }
  }

  async stopExecution(executionId: string): Promise<void> {
    const execution = this.executions.get(executionId);
    if (!execution) return;

    try {
      await this.sendSandboxMessage('dispose', { executionId });
      this.cleanupContainer(execution.container, executionId);
      this.executions.delete(executionId);
    } catch (error) {
      console.error(`Error stopping execution ${executionId}:`, error);
    }
  }

  sendEvent(executionId: string, event: TemplateEvent): void {
    if (!this.executions.has(executionId)) return;
    
    this.sendSandboxMessage('event', { 
      executionId, 
      event 
    }).catch(error => {
      console.error(`Error sending event to ${executionId}:`, error);
    });
  }

  hasExecution(executionId: string): boolean {
    return this.executions.has(executionId);
  }

  getTemplateId(): string {
    return this.templateId;
  }

  getMetrics(): PerformanceMetrics {
    return { ...this.metrics };
  }

  async dispose(): Promise<void> {
    // 모든 실행 중단
    const executionIds = Array.from(this.executions.keys());
    await Promise.all(
      executionIds.map(id => this.stopExecution(id))
    );

    // Sandbox 정리
    if (this.sandbox) {
      this.sandbox.remove();
      this.sandbox = null;
    }

    this.loaded = false;
  }

  private createSandbox(): HTMLIFrameElement {
    const iframe = document.createElement('iframe');
    
    // 강력한 샌드박스 설정
    iframe.sandbox.add(
      'allow-scripts',
      'allow-same-origin'
    );
    
    // CSP 설정
    iframe.style.cssText = `
      position: absolute;
      left: -9999px;
      top: -9999px;
      width: 1px;
      height: 1px;
      border: none;
    `;

    // PostMessage 통신 설정
    window.addEventListener('message', this.handleSandboxMessage.bind(this));

    document.body.appendChild(iframe);
    return iframe;
  }

  private async loadBundle(): Promise<void> {
    if (!this.sandbox) throw new Error('Sandbox not created');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta http-equiv="Content-Security-Policy" content="
          default-src 'self' 'unsafe-inline' 'unsafe-eval';
          script-src 'self' 'unsafe-inline' 'unsafe-eval' ${this.config.sandboxOrigin};
          connect-src 'self' ${this.config.sandboxOrigin};
        ">
        <title>Template: ${this.templateId}</title>
      </head>
      <body>
        <script src="${this.bundleUrl}"></script>
        <script>
          // Template 통신 어댑터
          window.templateAdapter = {
            sendMessage: function(type, payload) {
              parent.postMessage({
                id: Date.now() + '_' + Math.random(),
                type: type,
                payload: payload,
                timestamp: new Date(),
                templateId: '${this.templateId}'
              }, '*');
            }
          };

          // Template Contract 검증
          if (!window.template || typeof window.template !== 'object') {
            window.templateAdapter.sendMessage('error', {
              message: 'Template must export a valid contract object'
            });
          }

          // 메시지 리스너
          window.addEventListener('message', function(event) {
            if (event.origin !== '${this.config.sandboxOrigin}') return;
            
            const message = event.data;
            try {
              switch(message.type) {
                case 'init':
                  if (window.template.init) {
                    window.template.init(message.payload.context);
                  }
                  break;
                case 'render':
                  if (window.template.render) {
                    const container = parent.document.getElementById(message.payload.containerId);
                    window.template.render(container, message.payload.data);
                  }
                  break;
                case 'event':
                  if (window.template.onEvent) {
                    window.template.onEvent(message.payload.event, function(responseEvent) {
                      window.templateAdapter.sendMessage('template-event', responseEvent);
                    });
                  }
                  break;
                case 'dispose':
                  if (window.template.dispose) {
                    window.template.dispose();
                  }
                  break;
              }
              
              window.templateAdapter.sendMessage('response', {
                id: message.id,
                success: true
              });
            } catch (error) {
              window.templateAdapter.sendMessage('error', {
                id: message.id,
                message: error.message,
                stack: error.stack
              });
            }
          });
        </script>
      </body>
      </html>
    `;

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Bundle load timeout'));
      }, this.config.maxExecutionTime);

      const onLoad = () => {
        clearTimeout(timeout);
        resolve();
      };

      this.sandbox!.onload = onLoad;
      this.sandbox!.srcdoc = html;
    });
  }

  private async sendSandboxMessage(type: string, payload: any): Promise<any> {
    if (!this.sandbox) throw new Error('Sandbox not available');

    const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const message: SandboxMessage = {
      id: messageId,
      type: type as any,
      payload,
      timestamp: new Date()
    };

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error(`Message timeout: ${type}`));
      }, this.config.maxExecutionTime);

      const handleResponse = (event: MessageEvent) => {
        if (event.data.id === messageId) {
          clearTimeout(timeout);
          window.removeEventListener('message', handleResponse);
          
          if (event.data.type === 'error') {
            reject(new Error(event.data.payload.message));
          } else {
            resolve(event.data.payload);
          }
        }
      };

      window.addEventListener('message', handleResponse);
      this.sandbox!.contentWindow?.postMessage(message, '*');
    });
  }

  private handleSandboxMessage(event: MessageEvent): void {
    if (event.data.templateId !== this.templateId) return;

    const message = event.data;
    
    switch (message.type) {
      case 'template-event':
        this.dispatchEvent(new CustomEvent('template-event', {
          detail: message.payload
        }));
        this.metrics.userInteractions++;
        break;

      case 'error':
        this.dispatchEvent(new CustomEvent('template-error', {
          detail: message.payload
        }));
        this.metrics.errorCount++;
        break;

      case 'complete':
        this.metrics.completionRate = (this.metrics.completionRate + 1) / 2; // 간단한 평균
        break;
    }
  }

  private setupContainer(container: HTMLElement, executionId: string): string {
    const containerId = `template-container-${executionId}`;
    container.id = containerId;
    container.className = `edu-nexus-template-container ${this.templateId}`;
    return containerId;
  }

  private cleanupContainer(container: HTMLElement, executionId: string): void {
    container.innerHTML = '';
    container.removeAttribute('id');
    container.className = '';
  }
}

/**
 * 실행 컨텍스트
 */
class ExecutionContext {
  public renderTime: number = 0;

  constructor(
    public readonly id: string,
    public readonly context: TemplateContext,
    public readonly container: HTMLElement
  ) {}
}