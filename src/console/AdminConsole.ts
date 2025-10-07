/**
 * Edu-Nexus Admin Console
 * 운영 도구 및 A/B 테스트 시스템
 */

import { ExperimentConfig, TemplateMetadata, PerformanceMetrics } from '../sdk/types.js';

export interface ConsoleConfig {
  apiBaseUrl: string;
  enableRealTimeMetrics: boolean;
  metricsInterval: number;
  experimentingEnabled: boolean;
}

export class AdminConsole {
  private experiments: Map<string, ExperimentManager> = new Map();
  private metricsCollector: MetricsCollector;
  private resourceMonitor: ResourceMonitor;

  constructor(private config: ConsoleConfig) {
    this.metricsCollector = new MetricsCollector(config);
    this.resourceMonitor = new ResourceMonitor(config);
    this.initialize();
  }

  private initialize(): void {
    this.setupUI();
    this.startMetricsCollection();
    this.loadExperiments();
  }

  /**
   * 콘솔 UI 생성
   */
  private setupUI(): void {
    // 콘솔이 이미 존재하는 경우 제거
    const existing = document.getElementById('edu-nexus-console');
    if (existing) {
      existing.remove();
    }

    const console = document.createElement('div');
    console.id = 'edu-nexus-console';
    console.innerHTML = this.generateConsoleHTML();
    
    // 스타일 적용
    const style = document.createElement('style');
    style.textContent = this.getConsoleCSS();
    document.head.appendChild(style);
    
    document.body.appendChild(console);
    this.bindEventHandlers();
  }

  /**
   * 콘솔 HTML 생성
   */
  private generateConsoleHTML(): string {
    return `
      <div class="console-wrapper">
        <div class="console-header">
          <h2>🎓 Edu-Nexus Console</h2>
          <div class="console-toggle">
            <button id="console-minimize">−</button>
            <button id="console-close">×</button>
          </div>
        </div>

        <div class="console-tabs">
          <button class="tab-button active" data-tab="overview">개요</button>
          <button class="tab-button" data-tab="templates">템플릿</button>
          <button class="tab-button" data-tab="resources">리소스</button>
          <button class="tab-button" data-tab="experiments">실험</button>
          <button class="tab-button" data-tab="metrics">메트릭</button>
        </div>

        <div class="console-content">
          <!-- 개요 탭 -->
          <div class="tab-content active" id="tab-overview">
            <div class="stats-grid">
              <div class="stat-card">
                <h3>활성 템플릿</h3>
                <div class="stat-value" id="active-templates">0</div>
              </div>
              <div class="stat-card">
                <h3>실행 중인 인스턴스</h3>
                <div class="stat-value" id="running-instances">0</div>
              </div>
              <div class="stat-card">
                <h3>총 사용자</h3>
                <div class="stat-value" id="total-users">0</div>
              </div>
              <div class="stat-card">
                <h3>평균 성능 점수</h3>
                <div class="stat-value" id="avg-performance">0</div>
              </div>
            </div>

            <div class="system-status">
              <h3>시스템 상태</h3>
              <div id="system-status-list"></div>
            </div>
          </div>

          <!-- 템플릿 관리 탭 -->
          <div class="tab-content" id="tab-templates">
            <div class="section-header">
              <h3>템플릿 관리</h3>
              <button id="refresh-templates" class="btn btn-primary">새로고침</button>
            </div>

            <div class="template-list" id="template-list">
              <!-- 동적으로 생성됨 -->
            </div>

            <div class="template-actions">
              <button id="deploy-template" class="btn btn-success">새 템플릿 배포</button>
              <button id="rollback-template" class="btn btn-warning">롤백</button>
            </div>
          </div>

          <!-- 리소스 관리 탭 -->
          <div class="tab-content" id="tab-resources">
            <div class="section-header">
              <h3>리소스 관리</h3>
              <button id="refresh-manifest" class="btn btn-primary">매니페스트 새로고침</button>
            </div>

            <div class="resource-info">
              <div class="info-item">
                <label>매니페스트 버전:</label>
                <span id="manifest-version">-</span>
              </div>
              <div class="info-item">
                <label>리소스 수:</label>
                <span id="resource-count">-</span>
              </div>
              <div class="info-item">
                <label>마지막 업데이트:</label>
                <span id="last-updated">-</span>
              </div>
            </div>

            <div class="cache-management">
              <h4>캐시 관리</h4>
              <button id="invalidate-cache" class="btn btn-warning">캐시 무효화</button>
              <button id="preload-resources" class="btn btn-primary">리소스 사전로드</button>
            </div>

            <div class="resource-list" id="resource-list">
              <!-- 동적으로 생성됨 -->
            </div>
          </div>

          <!-- A/B 테스트 탭 -->
          <div class="tab-content" id="tab-experiments">
            <div class="section-header">
              <h3>A/B 테스트 실험</h3>
              <button id="create-experiment" class="btn btn-success">새 실험 생성</button>
            </div>

            <div class="experiment-list" id="experiment-list">
              <!-- 동적으로 생성됨 -->
            </div>
          </div>

          <!-- 메트릭 탭 -->
          <div class="tab-content" id="tab-metrics">
            <div class="metrics-controls">
              <button id="export-metrics" class="btn btn-primary">메트릭 내보내기</button>
              <button id="clear-metrics" class="btn btn-danger">메트릭 초기화</button>
            </div>

            <div class="metrics-charts">
              <div class="chart-container">
                <canvas id="performance-chart"></canvas>
              </div>
              <div class="chart-container">
                <canvas id="usage-chart"></canvas>
              </div>
            </div>

            <div class="metrics-table" id="metrics-table">
              <!-- 동적으로 생성됨 -->
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * 콘솔 CSS
   */
  private getConsoleCSS(): string {
    return `
      #edu-nexus-console {
        position: fixed;
        top: 20px;
        right: 20px;
        width: 800px;
        max-height: 600px;
        background: #fff;
        border: 1px solid #ddd;
        border-radius: 8px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.15);
        z-index: 10000;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
      }

      .console-wrapper {
        display: flex;
        flex-direction: column;
        height: 100%;
      }

      .console-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 20px;
        background: #f8f9fa;
        border-bottom: 1px solid #dee2e6;
        border-radius: 8px 8px 0 0;
      }

      .console-header h2 {
        margin: 0;
        color: #495057;
        font-size: 16px;
        font-weight: 600;
      }

      .console-toggle button {
        border: none;
        background: #6c757d;
        color: white;
        width: 24px;
        height: 24px;
        border-radius: 4px;
        margin-left: 4px;
        cursor: pointer;
        font-size: 14px;
        line-height: 1;
      }

      .console-toggle button:hover {
        background: #5a6268;
      }

      .console-tabs {
        display: flex;
        background: #f8f9fa;
        border-bottom: 1px solid #dee2e6;
      }

      .tab-button {
        flex: 1;
        padding: 10px 16px;
        border: none;
        background: transparent;
        cursor: pointer;
        color: #6c757d;
        font-size: 13px;
        border-bottom: 2px solid transparent;
        transition: all 0.2s;
      }

      .tab-button:hover {
        background: rgba(0,0,0,0.05);
      }

      .tab-button.active {
        color: #007bff;
        border-bottom-color: #007bff;
        background: white;
      }

      .console-content {
        flex: 1;
        overflow-y: auto;
        padding: 20px;
      }

      .tab-content {
        display: none;
      }

      .tab-content.active {
        display: block;
      }

      .stats-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 16px;
        margin-bottom: 24px;
      }

      .stat-card {
        background: #f8f9fa;
        padding: 16px;
        border-radius: 6px;
        text-align: center;
      }

      .stat-card h3 {
        margin: 0 0 8px 0;
        font-size: 12px;
        color: #6c757d;
        text-transform: uppercase;
        font-weight: 500;
      }

      .stat-value {
        font-size: 24px;
        font-weight: bold;
        color: #495057;
      }

      .section-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 16px;
      }

      .section-header h3 {
        margin: 0;
        color: #495057;
      }

      .btn {
        padding: 8px 16px;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        font-size: 13px;
        font-weight: 500;
        text-decoration: none;
        display: inline-block;
        transition: all 0.2s;
      }

      .btn-primary {
        background: #007bff;
        color: white;
      }

      .btn-primary:hover {
        background: #0056b3;
      }

      .btn-success {
        background: #28a745;
        color: white;
      }

      .btn-success:hover {
        background: #1e7e34;
      }

      .btn-warning {
        background: #ffc107;
        color: #212529;
      }

      .btn-warning:hover {
        background: #d39e00;
      }

      .btn-danger {
        background: #dc3545;
        color: white;
      }

      .btn-danger:hover {
        background: #bd2130;
      }

      .info-item {
        display: flex;
        justify-content: space-between;
        padding: 8px 0;
        border-bottom: 1px solid #f1f3f4;
      }

      .info-item label {
        font-weight: 500;
        color: #495057;
      }

      .info-item span {
        color: #6c757d;
      }

      .template-list, .resource-list, .experiment-list {
        max-height: 300px;
        overflow-y: auto;
        border: 1px solid #dee2e6;
        border-radius: 4px;
      }

      .list-item {
        padding: 12px 16px;
        border-bottom: 1px solid #f1f3f4;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .list-item:last-child {
        border-bottom: none;
      }

      .item-info {
        flex: 1;
      }

      .item-title {
        font-weight: 500;
        color: #495057;
        margin-bottom: 4px;
      }

      .item-meta {
        font-size: 12px;
        color: #6c757d;
      }

      .item-actions {
        display: flex;
        gap: 8px;
      }

      .btn-sm {
        padding: 4px 8px;
        font-size: 11px;
      }

      .status-indicator {
        display: inline-block;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        margin-right: 8px;
      }

      .status-success {
        background: #28a745;
      }

      .status-warning {
        background: #ffc107;
      }

      .status-error {
        background: #dc3545;
      }

      .chart-container {
        margin-bottom: 24px;
        height: 200px;
      }

      .metrics-table {
        overflow-x: auto;
      }

      .metrics-table table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12px;
      }

      .metrics-table th,
      .metrics-table td {
        padding: 8px 12px;
        text-align: left;
        border-bottom: 1px solid #f1f3f4;
      }

      .metrics-table th {
        background: #f8f9fa;
        font-weight: 500;
        color: #495057;
      }

      /* 최소화 상태 */
      #edu-nexus-console.minimized {
        height: auto;
      }

      #edu-nexus-console.minimized .console-tabs,
      #edu-nexus-console.minimized .console-content {
        display: none;
      }
    `;
  }

  /**
   * 이벤트 핸들러 바인딩
   */
  private bindEventHandlers(): void {
    // 탭 전환
    document.querySelectorAll('.tab-button').forEach(button => {
      button.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        const tabId = target.dataset.tab;
        this.switchTab(tabId!);
      });
    });

    // 콘솔 제어
    document.getElementById('console-minimize')?.addEventListener('click', () => {
      this.toggleMinimize();
    });

    document.getElementById('console-close')?.addEventListener('click', () => {
      this.hideConsole();
    });

    // 리소스 관리
    document.getElementById('refresh-manifest')?.addEventListener('click', () => {
      this.refreshManifest();
    });

    document.getElementById('invalidate-cache')?.addEventListener('click', () => {
      this.invalidateCache();
    });

    // 실험 관리
    document.getElementById('create-experiment')?.addEventListener('click', () => {
      this.createExperiment();
    });

    // 메트릭 관리
    document.getElementById('export-metrics')?.addEventListener('click', () => {
      this.exportMetrics();
    });
  }

  /**
   * 탭 전환
   */
  private switchTab(tabId: string): void {
    // 모든 탭 버튼과 콘텐츠 비활성화
    document.querySelectorAll('.tab-button').forEach(button => {
      button.classList.remove('active');
    });
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.remove('active');
    });

    // 선택된 탭 활성화
    document.querySelector(`[data-tab="${tabId}"]`)?.classList.add('active');
    document.getElementById(`tab-${tabId}`)?.classList.add('active');

    // 탭별 데이터 로드
    this.loadTabData(tabId);
  }

  /**
   * 탭 데이터 로드
   */
  private loadTabData(tabId: string): void {
    switch (tabId) {
      case 'overview':
        this.updateOverview();
        break;
      case 'templates':
        this.updateTemplateList();
        break;
      case 'resources':
        this.updateResourceInfo();
        break;
      case 'experiments':
        this.updateExperimentList();
        break;
      case 'metrics':
        this.updateMetrics();
        break;
    }
  }

  /**
   * 개요 업데이트
   */
  private updateOverview(): void {
    // 실제 구현에서는 TemplateManager에서 데이터를 가져와야 함
    document.getElementById('active-templates')!.textContent = '3';
    document.getElementById('running-instances')!.textContent = '7';
    document.getElementById('total-users')!.textContent = '42';
    document.getElementById('avg-performance')!.textContent = '94';

    // 시스템 상태 업데이트
    const statusList = document.getElementById('system-status-list');
    if (statusList) {
      statusList.innerHTML = `
        <div class="list-item">
          <span class="status-indicator status-success"></span>
          Core System: 정상 작동
        </div>
        <div class="list-item">
          <span class="status-indicator status-success"></span>
          Resource Manager: 정상 작동
        </div>
        <div class="list-item">
          <span class="status-indicator status-warning"></span>
          Sandbox Controller: 부분 오류 (2/10)
        </div>
      `;
    }
  }

  /**
   * 템플릿 목록 업데이트
   */
  private updateTemplateList(): void {
    const templateList = document.getElementById('template-list');
    if (templateList) {
      templateList.innerHTML = `
        <div class="list-item">
          <div class="item-info">
            <div class="item-title">수학 연산 게임</div>
            <div class="item-meta">v1.2.3 • 활성 • 마지막 업데이트: 2시간 전</div>
          </div>
          <div class="item-actions">
            <button class="btn btn-sm btn-primary">수정</button>
            <button class="btn btn-sm btn-warning">중단</button>
          </div>
        </div>
        <div class="list-item">
          <div class="item-info">
            <div class="item-title">영어 단어 학습</div>
            <div class="item-meta">v2.1.0 • 활성 • 마지막 업데이트: 1일 전</div>
          </div>
          <div class="item-actions">
            <button class="btn btn-sm btn-primary">수정</button>
            <button class="btn btn-sm btn-warning">중단</button>
          </div>
        </div>
      `;
    }
  }

  /**
   * 리소스 정보 업데이트
   */
  private updateResourceInfo(): void {
    // 실제 구현에서는 ResourceManager에서 데이터를 가져와야 함
    document.getElementById('manifest-version')!.textContent = '1.0.15';
    document.getElementById('resource-count')!.textContent = '234';
    document.getElementById('last-updated')!.textContent = '30분 전';
  }

  /**
   * 실험 목록 업데이트
   */
  private updateExperimentList(): void {
    const experimentList = document.getElementById('experiment-list');
    if (experimentList) {
      experimentList.innerHTML = `
        <div class="list-item">
          <div class="item-info">
            <div class="item-title">UI 색상 테스트</div>
            <div class="item-meta">활성 • 50% 트래픽 • 7일 남음</div>
          </div>
          <div class="item-actions">
            <button class="btn btn-sm btn-primary">결과 보기</button>
            <button class="btn btn-sm btn-danger">중단</button>
          </div>
        </div>
      `;
    }
  }

  /**
   * 메트릭 업데이트
   */
  private updateMetrics(): void {
    const metricsTable = document.getElementById('metrics-table');
    if (metricsTable) {
      metricsTable.innerHTML = `
        <table>
          <thead>
            <tr>
              <th>템플릿</th>
              <th>실행 수</th>
              <th>평균 로드 시간</th>
              <th>완료율</th>
              <th>오류율</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>수학 연산 게임</td>
              <td>1,234</td>
              <td>0.45초</td>
              <td>94.2%</td>
              <td>0.8%</td>
            </tr>
            <tr>
              <td>영어 단어 학습</td>
              <td>856</td>
              <td>0.62초</td>
              <td>91.7%</td>
              <td>1.2%</td>
            </tr>
          </tbody>
        </table>
      `;
    }
  }

  /**
   * 매니페스트 새로고침
   */
  private async refreshManifest(): Promise<void> {
    try {
      // ResourceManager의 매니페스트 새로고침 호출
      console.log('매니페스트 새로고침 중...');
      // await this.resourceManager.loadManifest();
      this.updateResourceInfo();
      this.showNotification('매니페스트가 성공적으로 새로고침되었습니다.', 'success');
    } catch (error) {
      this.showNotification('매니페스트 새로고침 실패: ' + (error as Error).message, 'error');
    }
  }

  /**
   * 캐시 무효화
   */
  private invalidateCache(): void {
    // ResourceManager의 캐시 무효화 호출
    console.log('캐시 무효화 중...');
    this.showNotification('캐시가 무효화되었습니다.', 'success');
  }

  /**
   * 실험 생성
   */
  private createExperiment(): void {
    // 실험 생성 모달 또는 폼 표시
    console.log('새 실험 생성');
  }

  /**
   * 메트릭 내보내기
   */
  private exportMetrics(): void {
    const metrics = this.metricsCollector.exportMetrics();
    const blob = new Blob([JSON.stringify(metrics, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `edu-nexus-metrics-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    
    URL.revokeObjectURL(url);
  }

  /**
   * 콘솔 최소화/복원
   */
  private toggleMinimize(): void {
    const console = document.getElementById('edu-nexus-console');
    if (console) {
      console.classList.toggle('minimized');
    }
  }

  /**
   * 콘솔 숨기기
   */
  private hideConsole(): void {
    const console = document.getElementById('edu-nexus-console');
    if (console) {
      console.style.display = 'none';
    }
  }

  /**
   * 알림 표시
   */
  private showNotification(message: string, type: 'success' | 'error' | 'warning' = 'success'): void {
    // 간단한 알림 구현
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#ffc107'};
      color: white;
      padding: 12px 24px;
      border-radius: 4px;
      z-index: 10001;
      font-size: 14px;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
      notification.remove();
    }, 3000);
  }

  /**
   * 메트릭 수집 시작
   */
  private startMetricsCollection(): void {
    if (this.config.enableRealTimeMetrics) {
      setInterval(() => {
        this.updateOverview();
      }, this.config.metricsInterval);
    }
  }

  /**
   * 실험 로드
   */
  private loadExperiments(): void {
    if (this.config.experimentingEnabled) {
      // 실험 설정 로드
      console.log('A/B 테스트 실험 로드 중...');
    }
  }

  /**
   * 콘솔 표시
   */
  show(): void {
    const console = document.getElementById('edu-nexus-console');
    if (console) {
      console.style.display = 'block';
    } else {
      this.setupUI();
    }
  }

  /**
   * 콘솔 제거
   */
  destroy(): void {
    const console = document.getElementById('edu-nexus-console');
    if (console) {
      console.remove();
    }
  }
}

/**
 * 실험 관리자
 */
class ExperimentManager {
  constructor(private config: ExperimentConfig) {}

  start(): void {
    console.log(`Starting experiment: ${this.config.name}`);
  }

  stop(): void {
    console.log(`Stopping experiment: ${this.config.name}`);
  }

  getResults(): any {
    // 실험 결과 반환
    return {};
  }
}

/**
 * 메트릭 수집기
 */
class MetricsCollector {
  private metrics: PerformanceMetrics[] = [];

  constructor(private config: ConsoleConfig) {}

  collect(templateId: string, metrics: PerformanceMetrics): void {
    this.metrics.push({
      ...metrics,
      timestamp: Date.now()
    } as any);
  }

  exportMetrics(): PerformanceMetrics[] {
    return [...this.metrics];
  }

  clearMetrics(): void {
    this.metrics = [];
  }
}

/**
 * 리소스 모니터
 */
class ResourceMonitor {
  constructor(private config: ConsoleConfig) {}

  getStats(): any {
    return {
      memoryUsage: 0,
      networkLatency: 0,
      cacheHitRate: 0
    };
  }
}