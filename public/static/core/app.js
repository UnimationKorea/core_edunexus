/**
 * Edu-Nexus Frontend Application
 * 메인 프론트엔드 애플리케이션 로직
 */

class EduNexusApp {
  constructor() {
    this.templates = [];
    this.metrics = {};
    this.adminConsole = null;
    this.templateManager = null;
    this.resourceManager = null;
    
    this.init();
  }

  async init() {
    console.log('🎓 Edu-Nexus 초기화 시작...');
    
    // 데이터 로드
    await this.loadTemplates();
    await this.loadMetrics();
    
    // UI 렌더링
    this.renderTemplateGallery();
    this.renderActivityFeed();
    this.updateMetrics();
    
    // 이벤트 리스너 설정
    this.bindEventListeners();
    
    // 자동 업데이트 설정
    this.startAutoUpdate();
    
    console.log('✅ Edu-Nexus 초기화 완료');
  }

  async loadTemplates() {
    try {
      // 네트워크 상태 확인
      if (!navigator.onLine) {
        throw new Error('인터넷 연결을 확인해주세요');
      }

      const response = await axios.get('/api/templates', {
        timeout: 10000, // 10초 타임아웃
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        }
      });

      // HTTP 상태 코드 검증
      if (response.status !== 200) {
        throw new Error(`서버 오류: HTTP ${response.status}`);
      }

      // 응답 데이터 검증
      if (!response.data) {
        throw new Error('서버로부터 데이터를 받지 못했습니다');
      }

      if (!Array.isArray(response.data)) {
        throw new Error('잘못된 데이터 형식입니다 (배열이 아님)');
      }

      // 배열이 비어있는지 확인
      if (response.data.length === 0) {
        console.warn('📚 템플릿 데이터가 비어있습니다');
        this.templates = [];
        return;
      }

      // 각 템플릿 객체 유효성 검증
      const invalidTemplates = response.data.filter(template => 
        !template || 
        typeof template !== 'object' || 
        !template.id || 
        !template.name
      );

      if (invalidTemplates.length > 0) {
        console.warn('⚠️ 일부 템플릿 데이터가 올바르지 않습니다:', invalidTemplates);
      }

      // 유효한 템플릿만 저장
      this.templates = response.data.filter(template => 
        template && 
        typeof template === 'object' && 
        template.id && 
        template.name
      );

      console.log(`📚 템플릿 로드 완료: ${this.templates.length}개`);

      if (this.templates.length !== response.data.length) {
        this.showNotification(`템플릿 ${response.data.length}개 중 ${this.templates.length}개만 정상 로드되었습니다`, 'warning');
      }

    } catch (error) {
      console.error('❌ 템플릿 로드 실패:', error);
      this.handleError(error, '템플릿 로드');
      
      // 기본값 설정
      this.templates = [];
      
      // 특정 오류 타입별 처리
      if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
        this.showNotification('서버 응답 시간이 초과되었습니다. 잠시 후 다시 시도해주세요.', 'error');
      } else if (error.response) {
        // 서버가 응답했지만 2xx 범위가 아닌 경우
        const status = error.response.status;
        const statusMessages = {
          400: '잘못된 요청입니다',
          401: '인증이 필요합니다',
          403: '접근 권한이 없습니다', 
          404: '템플릿 서비스를 찾을 수 없습니다',
          500: '서버 내부 오류가 발생했습니다',
          502: '서버가 일시적으로 이용할 수 없습니다',
          503: '서비스를 이용할 수 없습니다'
        };
        
        const message = statusMessages[status] || `서버 오류 (HTTP ${status})`;
        this.showNotification(message, 'error');
      } else if (error.request) {
        // 요청이 만들어졌지만 응답을 받지 못한 경우
        this.showNotification('서버와 연결할 수 없습니다. 네트워크를 확인해주세요.', 'error');
      } else {
        // 다른 오류
        this.showNotification(`템플릿 로드 중 오류: ${error.message}`, 'error');
      }
    }
  }

  async loadMetrics() {
    try {
      // 네트워크 상태 확인
      if (!navigator.onLine) {
        console.warn('📊 오프라인 상태: 기본 메트릭 사용');
        this.setDefaultMetrics();
        return;
      }

      const response = await axios.get('/api/metrics', {
        timeout: 8000, // 8초 타임아웃
        headers: {
          'Accept': 'application/json'
        }
      });

      // HTTP 상태 코드 검증
      if (response.status !== 200) {
        throw new Error(`메트릭 서버 오류: HTTP ${response.status}`);
      }

      // 응답 데이터 검증
      if (!response.data || typeof response.data !== 'object') {
        throw new Error('메트릭 데이터 형식이 올바르지 않습니다');
      }

      // 필수 메트릭 필드 검증
      const requiredFields = ['system', 'performance', 'user'];
      const missingFields = requiredFields.filter(field => !response.data[field]);
      
      if (missingFields.length > 0) {
        console.warn('⚠️ 일부 메트릭 필드가 누락됨:', missingFields);
      }

      this.metrics = {
        ...this.getDefaultMetrics(),
        ...response.data
      };

      console.log('📊 메트릭 로드 완료');

    } catch (error) {
      console.error('❌ 메트릭 로드 실패:', error);
      this.handleError(error, '메트릭 로드');
      
      // 기본값 사용
      this.setDefaultMetrics();
      
      // 심각하지 않은 오류이므로 조용히 처리
      if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
        console.warn('메트릭 서버 응답 지연, 기본값 사용');
      } else if (error.response?.status === 404) {
        console.warn('메트릭 API가 아직 구현되지 않음');
      }
    }
  }

  setDefaultMetrics() {
    this.metrics = this.getDefaultMetrics();
  }

  getDefaultMetrics() {
    return {
      templates: { 
        total: this.templates?.length || 0, 
        active: this.templates?.filter(t => t.status === 'active')?.length || 0, 
        executing: 0 
      },
      users: { 
        activeNow: 23, 
        completionRate: 0.89 
      },
      system: {
        memory: { percentage: 35 },
        cpu: { percentage: 12 }
      },
      performance: {
        averageResponseTime: 180,
        errorRate: 0.02,
        throughput: 45.2
      },
      user: {
        totalSessions: 1250,
        avgSessionDuration: 420
      }
    };
  }

  renderTemplateGallery() {
    const gallery = document.getElementById('template-gallery');
    if (!gallery) {
      console.warn('템플릿 갤러리 요소를 찾을 수 없습니다');
      return;
    }

    if (!this.templates || this.templates.length === 0) {
      gallery.innerHTML = `
        <div class="col-span-full text-center py-12">
          <i class="fas fa-inbox text-4xl text-gray-400 mb-4"></i>
          <h3 class="text-lg font-medium text-gray-600 mb-2">템플릿이 없습니다</h3>
          <p class="text-gray-500 mb-4">새로운 교육 템플릿을 생성해보세요.</p>
          <button onclick="window.app.createTemplate()" class="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition">
            <i class="fas fa-plus mr-2"></i>첫 템플릿 만들기
          </button>
        </div>
      `;
      return;
    }

    gallery.innerHTML = this.templates.map(template => `
      <div class="card-hover bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
        <div class="p-6">
          <div class="flex items-start justify-between mb-3">
            <div class="flex items-center">
              <div class="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center mr-3">
                <i class="fas fa-${this.getTemplateIcon(template.category)} text-white"></i>
              </div>
              <div>
                <h3 class="font-semibold text-gray-800 line-clamp-1">${template.name}</h3>
                <p class="text-sm text-gray-500">v${template.version}</p>
              </div>
            </div>
            <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${this.getDifficultyColor(template.difficulty)}">
              ${this.getDifficultyText(template.difficulty)}
            </span>
          </div>
          
          <p class="text-gray-600 text-sm mb-4 line-clamp-2">${template.description}</p>
          
          <div class="flex flex-wrap gap-1 mb-4">
            ${template.tags.slice(0, 3).map(tag => `
              <span class="inline-flex items-center px-2 py-1 rounded-md bg-gray-100 text-gray-700 text-xs">
                #${tag}
              </span>
            `).join('')}
            ${template.tags.length > 3 ? `
              <span class="text-xs text-gray-500">+${template.tags.length - 3}</span>
            ` : ''}
          </div>
          
          <div class="grid grid-cols-2 gap-3 mb-4 text-sm text-gray-600">
            <div class="flex items-center">
              <i class="fas fa-play-circle text-blue-500 mr-1"></i>
              <span>${template.usage.totalExecutions.toLocaleString()}</span>
            </div>
            <div class="flex items-center">
              <i class="fas fa-star text-yellow-500 mr-1"></i>
              <span>${template.usage.avgScore.toFixed(1)}점</span>
            </div>
            <div class="flex items-center">
              <i class="fas fa-clock text-green-500 mr-1"></i>
              <span>${Math.round(template.usage.avgCompletionTime / 60)}분</span>
            </div>
            <div class="flex items-center">
              <i class="fas fa-check-circle text-purple-500 mr-1"></i>
              <span>${Math.round(template.usage.completionRate * 100)}%</span>
            </div>
          </div>
          
          <div class="flex space-x-2">
            <button 
              onclick="app.executeTemplate('${template.id}')" 
              class="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-3 rounded text-sm font-medium transition"
            >
              <i class="fas fa-play mr-1"></i>실행
            </button>
            <button 
              onclick="app.viewTemplate('${template.id}')" 
              class="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 px-3 rounded text-sm font-medium transition"
            >
              <i class="fas fa-eye mr-1"></i>보기
            </button>
            <button 
              onclick="app.editTemplate('${template.id}')" 
              class="bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 px-3 rounded text-sm transition"
            >
              <i class="fas fa-edit"></i>
            </button>
          </div>
        </div>
      </div>
    `).join('');
  }

  renderActivityFeed() {
    const feed = document.getElementById('activity-feed');
    if (!feed) return;

    // 모의 실시간 활동 데이터
    const activities = [
      {
        type: 'template-executed',
        message: '사용자 "김학생"이 "기초 수학 퀴즈"를 시작했습니다',
        timestamp: new Date(Date.now() - 30000),
        icon: 'play-circle',
        color: 'blue'
      },
      {
        type: 'template-completed',
        message: '사용자 "이학생"이 "영어 단어 학습"을 완료했습니다 (점수: 94점)',
        timestamp: new Date(Date.now() - 120000),
        icon: 'check-circle',
        color: 'green'
      },
      {
        type: 'template-deployed',
        message: '새 템플릿 "과학 실험 시뮬레이션 v1.2.0"이 배포되었습니다',
        timestamp: new Date(Date.now() - 300000),
        icon: 'upload',
        color: 'purple'
      },
      {
        type: 'system-alert',
        message: 'Sandbox 인스턴스 #7에서 메모리 사용량 경고 (85%)',
        timestamp: new Date(Date.now() - 600000),
        icon: 'exclamation-triangle',
        color: 'yellow'
      },
      {
        type: 'user-registered',
        message: '신규 사용자 "박교사"가 플랫폼에 가입했습니다',
        timestamp: new Date(Date.now() - 900000),
        icon: 'user-plus',
        color: 'indigo'
      }
    ];

    feed.innerHTML = activities.map(activity => `
      <div class="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
        <div class="w-8 h-8 bg-${activity.color}-100 rounded-full flex items-center justify-center flex-shrink-0">
          <i class="fas fa-${activity.icon} text-${activity.color}-600 text-sm"></i>
        </div>
        <div class="flex-1 min-w-0">
          <p class="text-sm text-gray-800">${activity.message}</p>
          <p class="text-xs text-gray-500 mt-1">${this.formatTimeAgo(activity.timestamp)}</p>
        </div>
      </div>
    `).join('');
  }

  updateMetrics() {
    if (!this.metrics) {
      console.warn('메트릭 데이터가 없습니다');
      return;
    }

    // 개요 통계 업데이트
    const elements = {
      'active-templates': this.metrics.templates?.total || 0,
      'active-users': this.metrics.users?.activeNow || 0,
      'running-instances': this.metrics.templates?.executing || 0,
      'completion-rate': Math.round((this.metrics.users?.completionRate || 0) * 100) + '%'
    };

    Object.entries(elements).forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (element) {
        // 애니메이션 효과와 함께 업데이트
        element.style.transition = 'all 0.3s ease';
        element.textContent = value;
        element.style.transform = 'scale(1.05)';
        setTimeout(() => {
          element.style.transform = 'scale(1)';
        }, 200);
      } else {
        console.warn(`요소를 찾을 수 없습니다: ${id}`);
      }
    });
  }

  bindEventListeners() {
    // DOM이 완전히 로드된 후 이벤트 리스너 바인딩
    document.addEventListener('DOMContentLoaded', () => {
      this.bindDOMEvents();
    });
    
    // 이미 로드되었다면 즉시 바인딩
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.bindDOMEvents();
      });
    } else {
      this.bindDOMEvents();
    }
  }

  bindDOMEvents() {
    // 관리자 콘솔 열기
    const consoleBtn = document.getElementById('show-console');
    if (consoleBtn) {
      consoleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        console.log('관리자 콘솔 버튼 클릭됨');
        this.showAdminConsole();
      });
    } else {
      console.warn('관리자 콘솔 버튼을 찾을 수 없습니다');
    }

    // 템플릿 생성
    const createBtn = document.getElementById('create-template');
    if (createBtn) {
      createBtn.addEventListener('click', (e) => {
        e.preventDefault();
        console.log('템플릿 생성 버튼 클릭됨');
        this.createNewTemplate();
      });
    } else {
      console.warn('템플릿 생성 버튼을 찾을 수 없습니다');
    }

    // 콘솔 링크 이벤트 처리
    const consoleLink = document.querySelector('a[href="#console"]');
    if (consoleLink) {
      consoleLink.addEventListener('click', (e) => {
        e.preventDefault();
        console.log('콘솔 링크 클릭됨');
        this.showAdminConsole();
      });
    } else {
      console.warn('콘솔 링크를 찾을 수 없습니다');
    }

    // 문서 링크 이벤트 처리
    const docsLink = document.querySelector('a[href="#docs"]');
    if (docsLink) {
      docsLink.addEventListener('click', (e) => {
        e.preventDefault();
        console.log('문서 링크 클릭됨');
        this.showDocumentation();
      });
    } else {
      console.warn('문서 링크를 찾을 수 없습니다');
    }

    // 템플릿 링크 이벤트 처리
    const templatesLink = document.querySelector('a[href="#templates"]');
    if (templatesLink) {
      templatesLink.addEventListener('click', (e) => {
        e.preventDefault();
        console.log('템플릿 링크 클릭됨');
        this.scrollToTemplates();
      });
    } else {
      console.warn('템플릿 링크를 찾을 수 없습니다');
    }

    // 전역 키보드 단축키
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case 'k':
            e.preventDefault();
            console.log('Ctrl+K 단축키 사용됨');
            this.showAdminConsole();
            break;
          case 'n':
            e.preventDefault();
            console.log('Ctrl+N 단축키 사용됨');
            this.createNewTemplate();
            break;
          case 'd':
            e.preventDefault();
            console.log('Ctrl+D 단축키 사용됨');
            this.showDocumentation();
            break;
        }
      }
    });

    console.log('✅ 이벤트 리스너 바인딩 완료');
  }

  startAutoUpdate() {
    // 30초마다 메트릭 업데이트
    setInterval(async () => {
      await this.loadMetrics();
      this.updateMetrics();
    }, 30000);

    // 10초마다 활동 피드 업데이트
    setInterval(() => {
      this.renderActivityFeed();
    }, 10000);
  }

  // =================
  // 템플릿 관련 메서드
  // =================

  async executeTemplate(templateId) {
    try {
      console.log(`🚀 템플릿 실행 시작: ${templateId}`);
      
      // 실행 요청
      const response = await axios.post(`/api/templates/${templateId}/execute`, {
        userId: 'demo-user',
        userName: 'Demo User'
      });

      const execution = response.data;
      
      // 실행 모달 표시
      this.showExecutionModal(execution);
      
    } catch (error) {
      console.error('템플릿 실행 실패:', error);
      this.showNotification('템플릿 실행에 실패했습니다.', 'error');
    }
  }

  async viewTemplate(templateId) {
    try {
      const response = await axios.get(`/api/templates/${templateId}`);
      const template = response.data;
      
      this.showTemplateDetailModal(template);
    } catch (error) {
      console.error('템플릿 정보 로드 실패:', error);
      this.showNotification('템플릿 정보를 불러올 수 없습니다.', 'error');
    }
  }

  editTemplate(templateId) {
    // 템플릿 편집 페이지로 이동
    window.open(`/templates/${templateId}/edit`, '_blank');
  }

  async createTemplate() {
    try {
      // 샘플 DSL 가져오기
      const response = await axios.get('/api/templates/sample/dsl');
      const sampleDSL = response.data;
      
      this.showTemplateDSLEditor(sampleDSL);
    } catch (error) {
      console.error('샘플 DSL 로드 실패:', error);
      this.showNotification('템플릿 생성기를 불러올 수 없습니다.', 'error');
    }
  }

  // =================
  // UI 모달 메서드
  // =================

  showExecutionModal(execution) {
    const modal = this.createModal(`
      <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-lg font-semibold text-gray-900">템플릿 실행</h3>
          <p class="text-sm text-gray-600">실행 ID: ${execution.executionId}</p>
        </div>
        
        <div class="px-6 py-4">
          <div class="bg-blue-50 rounded-lg p-4 mb-4">
            <div class="flex items-center">
              <div class="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mr-3"></div>
              <div>
                <p class="font-medium text-blue-900">템플릿 초기화 중...</p>
                <p class="text-sm text-blue-700">잠시만 기다려주세요.</p>
              </div>
            </div>
          </div>
          
          <div class="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span class="font-medium text-gray-700">템플릿:</span>
              <span class="text-gray-600">${execution.templateId}</span>
            </div>
            <div>
              <span class="font-medium text-gray-700">사용자:</span>
              <span class="text-gray-600">${execution.context.user.name}</span>
            </div>
            <div>
              <span class="font-medium text-gray-700">최대 점수:</span>
              <span class="text-gray-600">${execution.config.maxScore}점</span>
            </div>
            <div>
              <span class="font-medium text-gray-700">시간 제한:</span>
              <span class="text-gray-600">${Math.round(execution.config.timeLimit / 60)}분</span>
            </div>
          </div>
          
          <div id="template-container" class="mt-6 border border-gray-200 rounded-lg p-4 min-h-[300px] bg-gray-50">
            <!-- 템플릿이 여기에 렌더링됨 -->
          </div>
        </div>
        
        <div class="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end space-x-3">
          <button onclick="this.closest('.modal-overlay').remove()" 
                  class="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition">
            닫기
          </button>
          <button class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition">
            <i class="fas fa-expand-arrows-alt mr-1"></i>전체화면
          </button>
        </div>
      </div>
    `);

    // 3초 후 "로딩 완료" 시뮬레이션
    setTimeout(() => {
      const container = modal.querySelector('#template-container');
      if (container) {
        container.innerHTML = `
          <div class="text-center py-8">
            <i class="fas fa-check-circle text-green-500 text-4xl mb-4"></i>
            <h3 class="text-lg font-semibold text-gray-800 mb-2">템플릿 로드 완료!</h3>
            <p class="text-gray-600 mb-4">실제 환경에서는 여기에 인터랙티브 템플릿이 표시됩니다.</p>
            <div class="bg-white border border-gray-200 rounded-lg p-4">
              <h4 class="font-medium text-gray-800 mb-2">데모 퀴즈</h4>
              <p class="text-gray-600 mb-3">15 + 23 = ?</p>
              <div class="grid grid-cols-2 gap-2">
                <button class="p-2 border border-gray-300 rounded hover:bg-blue-50 transition">35</button>
                <button class="p-2 border border-gray-300 rounded hover:bg-blue-50 transition bg-blue-100">38</button>
                <button class="p-2 border border-gray-300 rounded hover:bg-blue-50 transition">40</button>
                <button class="p-2 border border-gray-300 rounded hover:bg-blue-50 transition">42</button>
              </div>
            </div>
          </div>
        `;
      }
    }, 3000);
  }

  showTemplateDetailModal(template) {
    this.createModal(`
      <div class="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div class="px-6 py-4 border-b border-gray-200">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="text-xl font-semibold text-gray-900">${template.name}</h3>
              <p class="text-sm text-gray-600">v${template.version} • ID: ${template.id}</p>
            </div>
            <span class="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
              활성
            </span>
          </div>
        </div>
        
        <div class="px-6 py-4">
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <!-- 기본 정보 -->
            <div class="lg:col-span-2">
              <h4 class="font-semibold text-gray-900 mb-3">기본 정보</h4>
              <div class="bg-gray-50 rounded-lg p-4 space-y-3">
                <div>
                  <span class="font-medium text-gray-700">카테고리:</span>
                  <span class="ml-2 text-gray-600">${template.metadata.category}</span>
                </div>
                <div>
                  <span class="font-medium text-gray-700">난이도:</span>
                  <span class="ml-2 text-gray-600">${this.getDifficultyText(template.metadata.difficulty)}</span>
                </div>
                <div>
                  <span class="font-medium text-gray-700">예상 소요시간:</span>
                  <span class="ml-2 text-gray-600">${Math.round(template.metadata.estimatedDuration / 60)}분</span>
                </div>
              </div>
              
              <h4 class="font-semibold text-gray-900 mt-6 mb-3">학습 목표</h4>
              <ul class="bg-gray-50 rounded-lg p-4 space-y-2">
                ${template.metadata.learningObjectives.map(objective => `
                  <li class="flex items-start">
                    <i class="fas fa-check text-green-500 mt-1 mr-2 text-sm"></i>
                    <span class="text-gray-700">${objective}</span>
                  </li>
                `).join('')}
              </ul>
            </div>
            
            <!-- 통계 -->
            <div>
              <h4 class="font-semibold text-gray-900 mb-3">사용 통계</h4>
              <div class="space-y-4">
                <div class="bg-blue-50 rounded-lg p-3 text-center">
                  <p class="text-2xl font-bold text-blue-600">${template.statistics.totalUsers.toLocaleString()}</p>
                  <p class="text-sm text-blue-700">총 사용자</p>
                </div>
                <div class="bg-green-50 rounded-lg p-3 text-center">
                  <p class="text-2xl font-bold text-green-600">${template.statistics.avgScore.toFixed(1)}</p>
                  <p class="text-sm text-green-700">평균 점수</p>
                </div>
                <div class="bg-purple-50 rounded-lg p-3 text-center">
                  <p class="text-2xl font-bold text-purple-600">${Math.round(template.statistics.completionRate * 100)}%</p>
                  <p class="text-sm text-purple-700">완료율</p>
                </div>
              </div>
              
              <h4 class="font-semibold text-gray-900 mt-6 mb-3">리소스</h4>
              <div class="space-y-2">
                ${template.resources.map(resource => `
                  <div class="flex items-center justify-between bg-gray-50 rounded p-2">
                    <div class="flex items-center">
                      <i class="fas fa-${resource.type === 'audio' ? 'volume-up' : 'file'} text-gray-500 mr-2"></i>
                      <span class="text-sm text-gray-700">${resource.name}</span>
                    </div>
                    <span class="text-xs text-gray-500">${resource.size}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
        
        <div class="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-between">
          <button onclick="this.closest('.modal-overlay').remove()" 
                  class="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition">
            닫기
          </button>
          <div class="space-x-2">
            <button onclick="app.executeTemplate('${template.id}'); this.closest('.modal-overlay').remove();"
                    class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition">
              <i class="fas fa-play mr-1"></i>실행하기
            </button>
            <button onclick="app.editTemplate('${template.id}')"
                    class="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition">
              <i class="fas fa-edit mr-1"></i>편집하기
            </button>
          </div>
        </div>
      </div>
    `);
  }

  showTemplateDSLEditor(sampleDSL) {
    // sampleDSL이 이미 문자열인지 객체인지 확인
    const dslText = typeof sampleDSL === 'string' ? sampleDSL : JSON.stringify(sampleDSL, null, 2);
    
    this.createModal(`
      <div class="bg-white rounded-lg shadow-xl max-w-6xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-xl font-semibold text-gray-900">템플릿 DSL 편집기</h3>
          <p class="text-sm text-gray-600">JSON 형식의 DSL을 편집하여 새로운 템플릿을 생성하세요</p>
        </div>
        
        <div class="flex-1 flex overflow-hidden">
          <div class="w-1/2 p-6 border-r border-gray-200">
            <h4 class="font-medium text-gray-900 mb-3">DSL 편집</h4>
            <textarea 
              id="dsl-editor" 
              class="w-full h-full font-mono text-sm border border-gray-300 rounded p-3 resize-none"
              placeholder="DSL JSON을 입력하세요..."
            >${dslText.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</textarea>
          </div>
          
          <div class="w-1/2 p-6">
            <h4 class="font-medium text-gray-900 mb-3">미리보기</h4>
            <div id="dsl-preview" class="h-full bg-gray-50 rounded border border-gray-200 p-4 overflow-auto">
              <p class="text-gray-500 text-center">DSL을 편집하면 여기에 미리보기가 표시됩니다.</p>
            </div>
          </div>
        </div>
        
        <div class="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-between">
          <button onclick="this.closest('.modal-overlay').remove()" 
                  class="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition">
            취소
          </button>
          <div class="space-x-2">
            <button onclick="app.validateDSL()" 
                    class="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 transition">
              <i class="fas fa-check mr-1"></i>검증
            </button>
            <button onclick="app.generateTemplate()" 
                    class="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition">
              <i class="fas fa-code mr-1"></i>코드 생성
            </button>
            <button onclick="app.saveTemplate()" 
                    class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition">
              <i class="fas fa-save mr-1"></i>저장
            </button>
          </div>
        </div>
      </div>
    `);
    
    // DSL 편집기 초기화 및 실시간 검증 설정
    setTimeout(() => {
      this.initializeDSLEditor();
    }, 100);
  }

  initializeDSLEditor() {
    const editor = document.getElementById('dsl-editor');
    const preview = document.getElementById('dsl-preview');
    
    if (!editor || !preview) {
      console.warn('DSL 편집기 요소를 찾을 수 없습니다');
      return;
    }

    // 초기 검증 수행
    this.updateDSLPreview();

    // 실시간 변경 감지 및 검증
    let validationTimeout;
    editor.addEventListener('input', () => {
      // 디바운싱: 500ms 후에 검증 수행
      clearTimeout(validationTimeout);
      validationTimeout = setTimeout(() => {
        this.updateDSLPreview();
      }, 500);
    });
  }

  async updateDSLPreview() {
    const editor = document.getElementById('dsl-editor');
    const preview = document.getElementById('dsl-preview');
    
    if (!editor || !preview) return;

    const dslContent = editor.value.trim();
    
    // 빈 내용 처리
    if (!dslContent) {
      this.removeDSLValidationBanner();
      preview.innerHTML = '<p class="text-gray-500 text-center">DSL을 입력하면 여기에 미리보기가 표시됩니다.</p>';
      return;
    }

    try {
      // JSON 파싱 시도
      const dsl = JSON.parse(dslContent);
      
      // 클라이언트 측 구조 검증
      const validation = this.validateDSLStructure(dsl);
      
      if (validation.valid) {
        // 유효한 DSL - 성공 메시지 표시
        this.showDSLValidationBanner('success', '✅ DSL이 유효합니다!');
        
        // 미리보기 업데이트
        preview.innerHTML = this.generateDSLPreview(dsl);
      } else {
        // 구조 오류 - 오류 메시지 표시
        this.showDSLValidationBanner('error', `구조 오류: 필수 필드 '${validation.errors.filter(e => e.includes('누락')).map(e => e.split("'")[1]).join("', '")}가 누락되었습니다, DSL이 유효하지 않습니다. 먼저 오류를 수정해주세요.`);
        
        preview.innerHTML = `
          <div class="text-red-600">
            <h4 class="font-medium mb-2">❌ DSL 구조 오류</h4>
            <ul class="list-disc list-inside text-sm space-y-1">
              ${validation.errors.map(error => `<li>${error}</li>`).join('')}
            </ul>
          </div>
        `;
      }
      
    } catch (parseError) {
      // JSON 파싱 오류 - 문법 오류 표시
      this.showDSLValidationBanner('error', `JSON 문법 오류: ${parseError.message}`);
      
      preview.innerHTML = `
        <div class="text-red-600">
          <h4 class="font-medium mb-2">❌ JSON 문법 오류</h4>
          <p class="text-sm">${parseError.message}</p>
          <p class="text-xs text-gray-500 mt-2">JSON 문법을 확인하고 다시 시도해주세요.</p>
        </div>
      `;
    }
  }

  showDSLValidationBanner(type, message) {
    // 기존 배너 제거
    this.removeDSLValidationBanner();
    
    // 새 배너 생성
    const banner = document.createElement('div');
    banner.id = 'dsl-validation-banner';
    banner.className = `fixed top-4 left-1/2 transform -translate-x-1/2 z-50 max-w-2xl px-4 py-2 rounded-lg shadow-lg text-sm font-medium ${
      type === 'success' 
        ? 'bg-green-100 border border-green-300 text-green-800'
        : 'bg-red-100 border border-red-300 text-red-800'
    }`;
    banner.innerHTML = `
      <div class="flex items-center justify-between">
        <span>${message}</span>
        <button onclick="this.parentElement.parentElement.remove()" class="ml-3 text-current hover:opacity-70">
          <i class="fas fa-times"></i>
        </button>
      </div>
    `;
    
    document.body.appendChild(banner);
    
    // 5초 후 자동 제거 (성공 메시지만)
    if (type === 'success') {
      setTimeout(() => {
        banner.remove();
      }, 5000);
    }
  }

  removeDSLValidationBanner() {
    const existingBanner = document.getElementById('dsl-validation-banner');
    if (existingBanner) {
      existingBanner.remove();
    }
  }

  generateDSLPreview(dsl) {
    return `
      <div class="space-y-4">
        <div class="bg-green-50 border border-green-200 rounded-lg p-3">
          <h4 class="font-medium text-green-800 mb-2">✅ 템플릿 정보</h4>
          <div class="text-sm text-green-700 space-y-1">
            <p><strong>이름:</strong> ${dsl.meta?.name || '미정'}</p>
            <p><strong>버전:</strong> ${dsl.meta?.version || '미정'}</p>
            <p><strong>설명:</strong> ${dsl.meta?.description || '미정'}</p>
            <p><strong>카테고리:</strong> ${dsl.meta?.category || '미정'}</p>
            <p><strong>난이도:</strong> ${dsl.meta?.difficulty || '미정'}</p>
          </div>
        </div>

        <div class="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <h4 class="font-medium text-blue-800 mb-2">🧩 컴포넌트 (${dsl.components?.length || 0}개)</h4>
          <div class="text-sm text-blue-700 space-y-1">
            ${(dsl.components || []).map(comp => `
              <div class="flex justify-between">
                <span>${comp.id}</span>
                <span class="text-xs bg-blue-200 px-1 rounded">${comp.type}</span>
              </div>
            `).join('') || '<p class="text-gray-500">컴포넌트가 없습니다</p>'}
          </div>
        </div>

        <div class="bg-purple-50 border border-purple-200 rounded-lg p-3">
          <h4 class="font-medium text-purple-800 mb-2">🔄 워크플로</h4>
          <div class="text-sm text-purple-700">
            <p><strong>타입:</strong> ${dsl.workflow?.type || '미정'}</p>
            <p><strong>단계:</strong> ${dsl.workflow?.steps?.length || 0}개</p>
            ${(dsl.workflow?.steps || []).map((step, index) => `
              <div class="mt-1 pl-2 border-l-2 border-purple-300">
                <span class="font-medium">${index + 1}. ${step.name || step.id}</span>
                <span class="text-xs"> (${step.components?.length || 0}개 컴포넌트)</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  showAdminConsole() {
    console.log('🛠️ 관리자 콘솔 표시 시도');
    
    if (!this.adminConsole) {
      // 실제 AdminConsole UI 생성
      this.adminConsole = this.createAdminConsole();
    }
    
    this.adminConsole.show();
  }

  createAdminConsole() {
    return {
      show: () => {
        console.log('관리자 콘솔 UI 생성 중...');
        
        // 기존 콘솔이 있다면 제거
        const existingConsole = document.getElementById('admin-console');
        if (existingConsole) {
          existingConsole.remove();
        }

        // 새로운 콘솔 생성
        const consoleModal = this.createModal(`
          <div class="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
            <div class="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-blue-600 to-purple-600">
              <div class="flex items-center justify-between text-white">
                <div class="flex items-center">
                  <i class="fas fa-cog mr-3 text-xl"></i>
                  <h3 class="text-xl font-semibold">🛠️ Edu-Nexus 관리자 콘솔</h3>
                </div>
                <button onclick="this.closest('.modal-overlay').remove()" class="text-white hover:text-gray-200 transition">
                  <i class="fas fa-times text-xl"></i>
                </button>
              </div>
            </div>
            
            <div class="p-6">
              <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div class="bg-blue-50 rounded-lg p-4 text-center">
                  <i class="fas fa-server text-blue-600 text-2xl mb-2"></i>
                  <h4 class="font-semibold text-blue-900">시스템 상태</h4>
                  <p class="text-sm text-blue-700 mt-1">모든 서비스 정상 동작</p>
                  <div class="mt-2">
                    <span class="inline-block w-2 h-2 bg-green-500 rounded-full mr-1"></span>
                    <span class="text-xs text-green-600">온라인</span>
                  </div>
                </div>
                
                <div class="bg-green-50 rounded-lg p-4 text-center">
                  <i class="fas fa-users text-green-600 text-2xl mb-2"></i>
                  <h4 class="font-semibold text-green-900">활성 사용자</h4>
                  <p class="text-2xl font-bold text-green-700">${this.metrics.users?.activeNow || 23}</p>
                  <p class="text-xs text-green-600">현재 접속 중</p>
                </div>
                
                <div class="bg-purple-50 rounded-lg p-4 text-center">
                  <i class="fas fa-puzzle-piece text-purple-600 text-2xl mb-2"></i>
                  <h4 class="font-semibold text-purple-900">실행 중 템플릿</h4>
                  <p class="text-2xl font-bold text-purple-700">${this.metrics.templates?.executing || 7}</p>
                  <p class="text-xs text-purple-600">개 인스턴스</p>
                </div>
              </div>
              
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 class="font-semibold text-gray-900 mb-3">🎛️ 빠른 작업</h4>
                  <div class="space-y-2">
                    <button onclick="window.app.refreshTemplates()" class="w-full text-left px-4 py-2 bg-gray-50 hover:bg-gray-100 rounded-lg transition flex items-center">
                      <i class="fas fa-refresh mr-3 text-blue-600"></i>
                      <span>템플릿 목록 새로고침</span>
                    </button>
                    <button onclick="window.app.clearCache()" class="w-full text-left px-4 py-2 bg-gray-50 hover:bg-gray-100 rounded-lg transition flex items-center">
                      <i class="fas fa-trash mr-3 text-red-600"></i>
                      <span>캐시 초기화</span>
                    </button>
                    <button onclick="window.app.exportLogs()" class="w-full text-left px-4 py-2 bg-gray-50 hover:bg-gray-100 rounded-lg transition flex items-center">
                      <i class="fas fa-download mr-3 text-green-600"></i>
                      <span>로그 내보내기</span>
                    </button>
                  </div>
                </div>
                
                <div>
                  <h4 class="font-semibold text-gray-900 mb-3">📊 시스템 메트릭</h4>
                  <div class="bg-gray-50 rounded-lg p-4 text-sm">
                    <div class="flex justify-between mb-2">
                      <span>메모리 사용량:</span>
                      <span class="font-medium">${this.metrics.system?.memory?.percentage || 35}%</span>
                    </div>
                    <div class="flex justify-between mb-2">
                      <span>평균 응답시간:</span>
                      <span class="font-medium">${this.metrics.performance?.averageResponseTime || 180}ms</span>
                    </div>
                    <div class="flex justify-between mb-2">
                      <span>오류율:</span>
                      <span class="font-medium">${((this.metrics.performance?.errorRate || 0.02) * 100).toFixed(1)}%</span>
                    </div>
                    <div class="flex justify-between">
                      <span>처리량:</span>
                      <span class="font-medium">${this.metrics.performance?.throughput || 45.2} req/s</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div class="px-6 py-4 bg-gray-50 border-t border-gray-200">
              <div class="flex justify-between items-center">
                <p class="text-sm text-gray-600">
                  <i class="fas fa-info-circle mr-1"></i>
                  단축키: <kbd>Ctrl+K</kbd>로 언제든 콘솔 열기
                </p>
                <button onclick="this.closest('.modal-overlay').remove()" class="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition">
                  닫기
                </button>
              </div>
            </div>
          </div>
        `, 'admin-console');

        this.showNotification('관리자 콘솔이 열렸습니다', 'success');
      }
    };
  }

  // =================
  // 유틸리티 메서드
  // =================

  createModal(content, id = null) {
    // 기존 모달이 있다면 제거
    if (id) {
      const existing = document.getElementById(id);
      if (existing) {
        existing.remove();
      }
    }
    
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    if (id) overlay.id = id;
    overlay.innerHTML = content;
    
    // 애니메이션 효과
    overlay.style.opacity = '0';
    overlay.style.transition = 'opacity 0.3s ease';
    
    // 오버레이 클릭 시 모달 닫기
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        this.closeModal(overlay);
      }
    });
    
    // ESC 키로 모달 닫기
    const closeOnEsc = (e) => {
      if (e.key === 'Escape') {
        this.closeModal(overlay);
        document.removeEventListener('keydown', closeOnEsc);
      }
    };
    document.addEventListener('keydown', closeOnEsc);
    
    document.body.appendChild(overlay);
    
    // 애니메이션 실행
    requestAnimationFrame(() => {
      overlay.style.opacity = '1';
    });
    
    return overlay;
  }

  closeModal(modal) {
    modal.style.opacity = '0';
    setTimeout(() => {
      if (modal && modal.parentNode) {
        modal.remove();
      }
    }, 300);
  }

  showNotification(message, type = 'info') {
    const colors = {
      success: 'bg-green-500',
      error: 'bg-red-500',
      warning: 'bg-yellow-500',
      info: 'bg-blue-500'
    };

    const notification = document.createElement('div');
    notification.className = `fixed top-4 right-4 ${colors[type]} text-white px-6 py-3 rounded-lg shadow-lg z-50 transform translate-x-full transition-transform duration-300`;
    notification.textContent = message;

    document.body.appendChild(notification);

    // 애니메이션으로 나타나기
    setTimeout(() => {
      notification.classList.remove('translate-x-full');
    }, 100);

    // 3초 후 자동 제거
    setTimeout(() => {
      notification.classList.add('translate-x-full');
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }

  getTemplateIcon(category) {
    const icons = {
      quiz: 'question-circle',
      game: 'gamepad',
      interactive: 'hand-point-up',
      presentation: 'presentation',
      assessment: 'clipboard-check',
      other: 'puzzle-piece'
    };
    return icons[category] || icons.other;
  }

  getDifficultyColor(difficulty) {
    const colors = {
      beginner: 'bg-green-100 text-green-800',
      intermediate: 'bg-yellow-100 text-yellow-800',
      advanced: 'bg-red-100 text-red-800'
    };
    return colors[difficulty] || colors.beginner;
  }

  getDifficultyText(difficulty) {
    const texts = {
      beginner: '초급',
      intermediate: '중급',
      advanced: '고급'
    };
    return texts[difficulty] || '초급';
  }

  formatTimeAgo(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return '방금 전';
    if (diffMins < 60) return `${diffMins}분 전`;
    if (diffHours < 24) return `${diffHours}시간 전`;
    return `${diffDays}일 전`;
  }

  async validateDSL() {
    const editor = document.getElementById('dsl-editor');
    if (!editor) {
      this.showNotification('DSL 편집기를 찾을 수 없습니다', 'error');
      return false;
    }

    if (!editor.value.trim()) {
      this.showNotification('DSL 내용이 비어있습니다', 'warning');
      return false;
    }

    try {
      // 1. 클라이언트 측 JSON 파싱 검증
      let dsl;
      try {
        dsl = JSON.parse(editor.value);
      } catch (parseError) {
        this.showNotification(`JSON 문법 오류: ${parseError.message}`, 'error');
        return false;
      }

      // 2. 기본 DSL 구조 검증
      const clientValidation = this.validateDSLStructure(dsl);
      if (!clientValidation.valid) {
        this.showNotification(`구조 오류: ${clientValidation.errors.join(', ')}`, 'error');
        return false;
      }

      // 3. 서버 검증 요청
      this.showNotification('DSL 검증 중...', 'info');

      const response = await axios.post('/api/templates/validate', dsl, {
        timeout: 15000,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      // HTTP 상태 검증
      if (response.status !== 200) {
        throw new Error(`검증 서버 오류: HTTP ${response.status}`);
      }

      // 응답 데이터 검증
      if (!response.data || typeof response.data !== 'object') {
        throw new Error('검증 서버로부터 올바른 응답을 받지 못했습니다');
      }

      if (response.data.valid === true) {
        this.showNotification('✅ DSL이 유효합니다!', 'success');
        return true;
      } else if (response.data.valid === false) {
        const errors = Array.isArray(response.data.errors) ? 
          response.data.errors : ['알 수 없는 검증 오류'];
        this.showNotification(`❌ 검증 실패: ${errors.join(', ')}`, 'error');
        return false;
      } else {
        throw new Error('검증 응답 형식이 올바르지 않습니다');
      }

    } catch (error) {
      console.error('❌ DSL 검증 오류:', error);
      this.handleError(error, 'DSL 검증');
      
      // 오류 타입별 처리
      if (error.response?.status === 400) {
        this.showNotification('DSL 형식이 올바르지 않습니다', 'error');
      } else if (error.response?.status === 404) {
        this.showNotification('DSL 검증 서비스를 사용할 수 없습니다', 'warning');
      } else if (error.code === 'ECONNABORTED') {
        this.showNotification('검증 시간이 초과되었습니다', 'error');
      } else {
        this.showNotification('DSL 검증 중 오류가 발생했습니다', 'error');
      }
      
      return false;
    }
  }

  validateDSLStructure(dsl) {
    const errors = [];

    // 필수 최상위 필드 검증
    const requiredTopLevel = ['meta', 'components', 'workflow'];
    for (const field of requiredTopLevel) {
      if (!dsl[field]) {
        errors.push(`필수 필드 '${field}'가 누락되었습니다`);
      }
    }

    // meta 필드 검증
    if (dsl.meta) {
      if (!dsl.meta.name) errors.push('meta.name이 필요합니다');
      if (!dsl.meta.version) errors.push('meta.version이 필요합니다');
    }

    // components 배열 검증
    if (dsl.components) {
      if (!Array.isArray(dsl.components)) {
        errors.push('components는 배열이어야 합니다');
      } else if (dsl.components.length === 0) {
        errors.push('최소 하나의 컴포넌트가 필요합니다');
      } else {
        dsl.components.forEach((comp, index) => {
          if (!comp.id) errors.push(`컴포넌트 ${index}: id가 필요합니다`);
          if (!comp.type) errors.push(`컴포넌트 ${index}: type이 필요합니다`);
        });
      }
    }

    // workflow 검증
    if (dsl.workflow) {
      if (!dsl.workflow.type) errors.push('workflow.type이 필요합니다');
      if (!dsl.workflow.steps || !Array.isArray(dsl.workflow.steps) || dsl.workflow.steps.length === 0) {
        errors.push('workflow.steps 배열이 필요합니다');
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  async generateTemplate() {
    const editor = document.getElementById('dsl-editor');
    if (!editor) {
      this.showNotification('DSL 편집기를 찾을 수 없습니다', 'error');
      return false;
    }

    try {
      // 1. DSL 검증 먼저 수행
      this.showNotification('DSL 검증 중...', 'info');
      
      const isValid = await this.validateDSL();
      if (!isValid) {
        this.showNotification('DSL이 유효하지 않습니다. 먼저 오류를 수정해주세요.', 'warning');
        return false;
      }

      // 2. DSL 파싱
      let dsl;
      try {
        dsl = JSON.parse(editor.value);
      } catch (parseError) {
        this.showNotification('JSON 파싱 오류가 발생했습니다', 'error');
        return false;
      }

      // 3. 템플릿 코드 생성 요청
      this.showNotification('템플릿 코드 생성 중... 잠시만 기다려주세요', 'info');

      const response = await axios.post('/api/templates/generate', dsl, {
        timeout: 30000, // 코드 생성은 시간이 오래 걸릴 수 있음
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      // HTTP 상태 검증
      if (response.status !== 200) {
        throw new Error(`코드 생성 서버 오류: HTTP ${response.status}`);
      }

      // 응답 데이터 검증
      if (!response.data || typeof response.data !== 'object') {
        throw new Error('코드 생성 서버로부터 올바른 응답을 받지 못했습니다');
      }

      if (response.data.success === true && response.data.templateCode) {
        // 생성된 코드 검증
        if (typeof response.data.templateCode !== 'string' || response.data.templateCode.length < 100) {
          throw new Error('생성된 템플릿 코드가 너무 짧거나 올바르지 않습니다');
        }

        // 코드 생성 성공 - 새 창에서 표시
        try {
          const newWindow = window.open('', '_blank', 'width=1200,height=800,scrollbars=yes');
          if (!newWindow) {
            throw new Error('팝업 차단으로 인해 새 창을 열 수 없습니다');
          }

          newWindow.document.write(`
            <html>
              <head>
                <title>생성된 템플릿 코드 - ${this.escapeHtml(dsl.meta.name || '무제')}</title>
                <meta charset="UTF-8">
                <style>
                  body { 
                    font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace; 
                    margin: 0; 
                    background: #f8f9fa; 
                    line-height: 1.5;
                  }
                  .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
                  .header { 
                    background: white; 
                    padding: 20px; 
                    margin-bottom: 20px; 
                    border-radius: 8px; 
                    box-shadow: 0 2px 4px rgba(0,0,0,0.1); 
                  }
                  .code-container { 
                    background: white; 
                    border-radius: 8px; 
                    box-shadow: 0 2px 4px rgba(0,0,0,0.1); 
                    overflow: hidden;
                  }
                  pre { 
                    margin: 0; 
                    padding: 20px; 
                    overflow: auto; 
                    font-size: 12px; 
                    background: #f8f9fa;
                    border: 1px solid #e9ecef;
                  }
                  .meta-info { color: #6c757d; font-size: 14px; }
                  .download-btn {
                    background: #007bff;
                    color: white;
                    padding: 10px 20px;
                    border: none;
                    border-radius: 4px;
                    cursor: pointer;
                    margin-right: 10px;
                  }
                  .download-btn:hover { background: #0056b3; }
                </style>
              </head>
              <body>
                <div class="container">
                  <div class="header">
                    <h1>🎯 생성된 템플릿 코드</h1>
                    <div class="meta-info">
                      <p><strong>템플릿명:</strong> ${this.escapeHtml(dsl.meta.name || '무제')}</p>
                      <p><strong>버전:</strong> ${this.escapeHtml(dsl.meta.version || '1.0.0')}</p>
                      <p><strong>생성 시간:</strong> ${response.data.generatedAt || new Date().toISOString()}</p>
                      <p><strong>코드 크기:</strong> ${response.data.templateCode.length.toLocaleString()} 문자</p>
                    </div>
                    <div style="margin-top: 15px;">
                      <button class="download-btn" onclick="downloadCode()">💾 코드 다운로드</button>
                      <button class="download-btn" onclick="window.print()">🖨️ 인쇄</button>
                    </div>
                  </div>
                  
                  <div class="code-container">
                    <pre><code id="template-code">${this.escapeHtml(response.data.templateCode)}</code></pre>
                  </div>
                </div>

                <script>
                  function downloadCode() {
                    const code = document.getElementById('template-code').textContent;
                    const blob = new Blob([code], { type: 'text/javascript' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = '${this.escapeHtml((dsl.meta.name || 'template').replace(/[^a-zA-Z0-9]/g, '_'))}.js';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                  }
                </script>
              </body>
            </html>
          `);
          newWindow.document.close();
        } catch (windowError) {
          console.warn('새 창 열기 실패, 모달로 표시:', windowError);
          this.showCodeInModal(response.data.templateCode, dsl.meta.name);
        }
        
        this.showNotification('✅ 템플릿 코드가 성공적으로 생성되었습니다!', 'success');
        return true;

      } else if (response.data.success === false) {
        const errors = Array.isArray(response.data.errors) ? 
          response.data.errors.join(', ') : '코드 생성 실패';
        this.showNotification(`❌ 생성 실패: ${errors}`, 'error');
        return false;
        
      } else {
        throw new Error('코드 생성 응답 형식이 올바르지 않습니다');
      }

    } catch (error) {
      console.error('❌ 템플릿 코드 생성 오류:', error);
      this.handleError(error, '템플릿 코드 생성');
      
      // 오류 타입별 처리
      if (error.response?.status === 400) {
        this.showNotification('DSL 형식이 코드 생성에 적합하지 않습니다', 'error');
      } else if (error.response?.status === 413) {
        this.showNotification('DSL이 너무 큽니다. 컴포넌트 수를 줄여주세요', 'error');
      } else if (error.response?.status === 500) {
        this.showNotification('코드 생성 서버에서 오류가 발생했습니다', 'error');
      } else if (error.code === 'ECONNABORTED') {
        this.showNotification('코드 생성 시간이 초과되었습니다. DSL을 단순화해보세요', 'error');
      } else if (error.message.includes('팝업 차단')) {
        this.showNotification('팝업 차단이 활성화되어 있습니다. 브라우저 설정을 확인해주세요', 'warning');
      } else {
        this.showNotification('템플릿 코드 생성 중 오류가 발생했습니다', 'error');
      }
      
      return false;
    }
  }

  showCodeInModal(code, templateName) {
    const modal = this.createModal(`
      <div class="bg-white rounded-lg shadow-xl max-w-6xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-xl font-semibold text-gray-900">
            <i class="fas fa-code mr-2 text-blue-600"></i>
            생성된 템플릿 코드 - ${this.escapeHtml(templateName || '무제')}
          </h3>
        </div>
        
        <div class="flex-1 overflow-auto">
          <pre class="p-6 text-sm bg-gray-50 overflow-auto" style="font-family: 'Monaco', monospace;"><code>${this.escapeHtml(code)}</code></pre>
        </div>
        
        <div class="px-6 py-4 bg-gray-50 border-t border-gray-200">
          <div class="flex justify-between">
            <span class="text-sm text-gray-600">${code.length.toLocaleString()} 문자</span>
            <button onclick="this.closest('.modal-overlay').remove()" 
                    class="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition">
              닫기
            </button>
          </div>
        </div>
      </div>
    `, 'generated-code');
  }

  saveTemplate() {
    this.showNotification('템플릿 저장 기능이 곧 지원됩니다.', 'info');
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // =================
  // 네비게이션 메서드
  // =================

  showDocumentation() {
    console.log('📚 문서 표시');
    
    this.createModal(`
      <div class="bg-white rounded-lg shadow-xl max-w-6xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-xl font-semibold text-gray-900">
            <i class="fas fa-book text-blue-600 mr-2"></i>
            Edu-Nexus 사용자 문서
          </h3>
        </div>
        
        <div class="flex-1 overflow-y-auto p-6">
          <div class="prose max-w-none">
            <h2>🎯 Edu-Nexus 개요</h2>
            <p>Edu-Nexus는 교육용 웹 애플리케이션을 쉽게 만들고 배포할 수 있는 플랫폼입니다.</p>
            
            <h3>📚 주요 기능</h3>
            <ul>
              <li><strong>템플릿 시스템</strong>: 재사용 가능한 교육 콘텐츠 템플릿</li>
              <li><strong>DSL 기반 생성</strong>: JSON DSL로 템플릿을 쉽게 정의</li>
              <li><strong>샌드박스 격리</strong>: 안전한 템플릿 실행 환경</li>
              <li><strong>실시간 모니터링</strong>: 성능 및 사용량 실시간 추적</li>
            </ul>

            <h3>🚀 빠른 시작</h3>
            <ol>
              <li><strong>템플릿 탐색</strong>: 메인 페이지에서 기존 템플릿 둘러보기</li>
              <li><strong>템플릿 실행</strong>: '실행' 버튼으로 템플릿 체험</li>
              <li><strong>새 템플릿 만들기</strong>: '새 템플릿' 버튼으로 DSL 편집기 열기</li>
              <li><strong>DSL 작성</strong>: JSON 형식으로 템플릿 구조 정의</li>
              <li><strong>코드 생성</strong>: DSL에서 실행 가능한 코드 자동 생성</li>
            </ol>

            <h3>⌨️ 키보드 단축키</h3>
            <ul>
              <li><kbd>Ctrl+K</kbd>: 관리자 콘솔 열기</li>
              <li><kbd>Ctrl+N</kbd>: 새 템플릿 생성</li>
              <li><kbd>Ctrl+D</kbd>: 문서 열기</li>
              <li><kbd>ESC</kbd>: 모달 닫기</li>
            </ul>

            <h3>🔧 DSL 구조</h3>
            <div class="bg-gray-100 p-4 rounded">
              <pre><code>{
  "meta": {
    "name": "템플릿 이름",
    "version": "1.0.0",
    "description": "템플릿 설명"
  },
  "components": [
    {
      "id": "component-id",
      "type": "text|button|input|...",
      "properties": { ... }
    }
  ],
  "workflow": {
    "type": "linear|branching",
    "steps": [ ... ]
  }
}</code></pre>
            </div>

            <h3>🎨 컴포넌트 타입</h3>
            <ul>
              <li><strong>text</strong>: 텍스트 표시 (제목, 설명, 레이블 등)</li>
              <li><strong>button</strong>: 클릭 가능한 버튼</li>
              <li><strong>input</strong>: 사용자 입력 필드</li>
              <li><strong>multiple-choice</strong>: 객관식 선택</li>
              <li><strong>image</strong>: 이미지 표시</li>
              <li><strong>video</strong>: 비디오 재생</li>
              <li><strong>audio</strong>: 오디오 재생</li>
            </ul>

            <h3>🔗 워크플로우 타입</h3>
            <ul>
              <li><strong>linear</strong>: 순차적 진행</li>
              <li><strong>branching</strong>: 조건부 분기</li>
              <li><strong>adaptive</strong>: 사용자 반응에 따른 적응형</li>
            </ul>

            <h3>📊 성능 최적화</h3>
            <ul>
              <li>컴포넌트 수를 10개 이하로 유지</li>
              <li>이미지는 1MB 이하 권장</li>
              <li>비디오는 10MB 이하 권장</li>
              <li>복잡한 로직은 워크플로우로 분리</li>
            </ul>

            <h3>🛠️ 문제 해결</h3>
            <h4>템플릿이 로드되지 않는 경우:</h4>
            <ul>
              <li>DSL 문법 검증 (JSON 유효성 확인)</li>
              <li>필수 필드 확인 (meta, components, workflow)</li>
              <li>브라우저 콘솔에서 오류 메시지 확인</li>
            </ul>

            <h4>성능이 느린 경우:</h4>
            <ul>
              <li>컴포넌트 수 줄이기</li>
              <li>이미지 크기 최적화</li>
              <li>불필요한 애니메이션 제거</li>
            </ul>

            <h3>🔒 보안 가이드</h3>
            <ul>
              <li>사용자 입력은 항상 검증</li>
              <li>외부 리소스는 HTTPS 사용</li>
              <li>스크립트 태그 직접 삽입 금지</li>
              <li>개인정보는 로컬에 저장하지 않기</li>
            </ul>

            <h3>📞 지원</h3>
            <p>문의사항이나 버그 리포트는 관리자 콘솔의 로그 내보내기 기능을 사용하여 상세 정보와 함께 제출해주세요.</p>
          </div>
        </div>
        
        <div class="px-6 py-4 bg-gray-50 border-t border-gray-200">
          <div class="flex justify-between items-center">
            <div class="text-sm text-gray-600">
              <i class="fas fa-lightbulb mr-1"></i>
              팁: <kbd>Ctrl+D</kbd>로 언제든 문서를 다시 열 수 있습니다
            </div>
            <div class="space-x-2">
              <button onclick="window.open('https://github.com/edu-nexus/docs', '_blank')" 
                      class="px-4 py-2 text-blue-600 bg-blue-50 rounded hover:bg-blue-100 transition">
                <i class="fas fa-external-link-alt mr-1"></i>상세 문서
              </button>
              <button onclick="this.closest('.modal-overlay').remove()" 
                      class="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition">
                닫기
              </button>
            </div>
          </div>
        </div>
      </div>
    `, 'documentation');

    this.showNotification('문서가 열렸습니다', 'info');
  }

  scrollToTemplates() {
    console.log('📚 템플릿 섹션으로 스크롤');
    
    const templatesSection = document.getElementById('templates');
    if (templatesSection) {
      templatesSection.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start' 
      });
      this.showNotification('템플릿 섹션으로 이동했습니다', 'info');
    } else {
      console.warn('템플릿 섹션을 찾을 수 없습니다');
      this.showNotification('템플릿 섹션을 찾을 수 없습니다', 'warning');
    }
  }

  // =================
  // 관리자 콘솔 메서드
  // =================

  async refreshTemplates() {
    console.log('🔄 템플릿 새로고침 시작');
    this.showNotification('템플릿 목록을 새로고침하고 있습니다...', 'info');
    
    try {
      await this.loadTemplates();
      this.renderTemplateGallery();
      this.showNotification('템플릿 목록이 성공적으로 새로고침되었습니다', 'success');
    } catch (error) {
      this.showNotification('템플릿 새로고침 실패: ' + error.message, 'error');
    }
  }

  clearCache() {
    console.log('🗑️ 캐시 초기화 시작');
    
    // 로컬스토리지 캐시 삭제
    try {
      localStorage.removeItem('edu-nexus-templates');
      localStorage.removeItem('edu-nexus-metrics');
      localStorage.removeItem('edu-nexus-cache');
      
      this.showNotification('캐시가 성공적으로 초기화되었습니다', 'success');
    } catch (error) {
      this.showNotification('캐시 초기화 실패: ' + error.message, 'error');
    }
  }

  exportLogs() {
    console.log('📥 로그 내보내기 시작');
    
    const logs = {
      timestamp: new Date().toISOString(),
      templates: this.templates,
      metrics: this.metrics,
      userAgent: navigator.userAgent,
      url: window.location.href,
      localStorage: {
        keys: Object.keys(localStorage),
        size: JSON.stringify(localStorage).length
      }
    };
    
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `edu-nexus-logs-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    
    URL.revokeObjectURL(url);
    this.showNotification('로그가 성공적으로 내보내졌습니다', 'success');
  }

  // =================
  // 템플릿 액션 메서드
  // =================

  async executeTemplate(templateId) {
    console.log(`🚀 템플릿 실행: ${templateId}`);
    
    try {
      const template = this.templates.find(t => t.id === templateId);
      if (!template) {
        throw new Error('템플릿을 찾을 수 없습니다');
      }

      // 템플릿 실행 UI 표시
      this.createModal(`
        <div class="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
          <div class="px-6 py-4 border-b border-gray-200">
            <h3 class="text-xl font-semibold text-gray-900">
              <i class="fas fa-play text-blue-600 mr-2"></i>
              ${template.name} 실행중
            </h3>
          </div>
          
          <div class="flex-1 p-6">
            <div class="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <p class="text-blue-800">
                <i class="fas fa-info-circle mr-1"></i>
                템플릿이 샌드박스 환경에서 실행됩니다. 잠시만 기다려주세요...
              </p>
            </div>
            
            <div class="space-y-4">
              <div class="flex items-center">
                <div class="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mr-3"></div>
                <span class="text-gray-700">템플릿 로드중...</span>
              </div>
              
              <div id="template-sandbox" class="border border-gray-300 rounded-lg" style="min-height: 400px;">
                <iframe src="about:blank" class="w-full h-full" style="min-height: 400px;"></iframe>
              </div>
            </div>
          </div>
          
          <div class="px-6 py-4 bg-gray-50 border-t border-gray-200">
            <div class="flex justify-between">
              <button onclick="this.closest('.modal-overlay').remove()" 
                      class="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition">
                닫기
              </button>
              <button onclick="this.closest('.modal-overlay').remove(); app.showNotification('템플릿 실행이 중단되었습니다', 'warning')" 
                      class="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition">
                실행 중단
              </button>
            </div>
          </div>
        </div>
      `, 'template-execution');

      this.showNotification('템플릿 실행을 시작했습니다', 'success');
      
      // 실제 템플릿 로드 시뮬레이션
      setTimeout(() => {
        this.simulateTemplateExecution(templateId);
      }, 2000);
      
    } catch (error) {
      this.handleError(error, '템플릿 실행');
    }
  }

  async simulateTemplateExecution(templateId) {
    try {
      console.log(`📄 템플릿 실행 시뮬레이션: ${templateId}`);
      
      const loadingElement = document.querySelector('#template-execution .text-gray-700');
      const iframe = document.querySelector('#template-sandbox iframe');
      
      if (!loadingElement || !iframe) {
        console.warn('템플릿 실행 UI 요소를 찾을 수 없습니다');
        return;
      }

      // 단계별 로딩 시뮬레이션
      const steps = [
        { message: '템플릿 메타데이터 로드중...', delay: 1000 },
        { message: '컴포넌트 초기화중...', delay: 1500 },
        { message: 'DSL 파싱중...', delay: 1000 },
        { message: '샌드박스 환경 준비중...', delay: 2000 },
        { message: '템플릿 렌더링중...', delay: 1500 },
        { message: '실행 완료!', delay: 500 }
      ];

      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        
        loadingElement.textContent = step.message;
        
        await new Promise(resolve => setTimeout(resolve, step.delay));
        
        // 마지막 단계에서 실제 템플릿 콘텐츠 표시
        if (i === steps.length - 1) {
          this.loadTemplateContent(templateId, iframe);
        }
      }

    } catch (error) {
      console.error('템플릿 실행 시뮬레이션 오류:', error);
      this.handleError(error, '템플릿 실행 시뮬레이션');
    }
  }

  loadTemplateContent(templateId, iframe) {
    try {
      const template = this.templates.find(t => t.id === templateId);
      if (!template) {
        throw new Error('템플릿 데이터를 찾을 수 없습니다');
      }

      // 템플릿별 시뮬레이션 콘텐츠
      const templateContents = {
        'math-quiz-basic': this.getMathQuizContent(),
        'english-vocabulary': this.getEnglishVocabContent()
      };

      const content = templateContents[templateId] || this.getDefaultTemplateContent(template);
      
      // iframe에 콘텐츠 로드
      const doc = iframe.contentDocument || iframe.contentWindow.document;
      doc.open();
      doc.write(content);
      doc.close();

      // 로딩 표시 숨기기
      const loadingDiv = document.querySelector('#template-execution .space-y-4 .flex');
      if (loadingDiv) {
        loadingDiv.style.display = 'none';
      }

      this.showNotification(`${template.name} 템플릿이 성공적으로 로드되었습니다!`, 'success');

    } catch (error) {
      console.error('템플릿 콘텐츠 로드 오류:', error);
      this.showNotification('템플릿 로드 중 오류가 발생했습니다', 'error');
    }
  }

  getMathQuizContent() {
    return `
      <!DOCTYPE html>
      <html lang="ko">
      <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>기초 수학 퀴즈</title>
          <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body class="bg-gray-50 p-6">
          <div class="max-w-2xl mx-auto">
              <div class="bg-white rounded-lg shadow-lg p-6">
                  <h2 class="text-2xl font-bold text-center mb-6 text-blue-600">🧮 기초 수학 퀴즈</h2>
                  
                  <div class="mb-6">
                      <h3 class="text-lg font-semibold mb-3">다음 계산의 결과는?</h3>
                      <div class="text-center">
                          <span class="text-4xl font-bold text-gray-800">15 + 23 = ?</span>
                      </div>
                  </div>
                  
                  <div class="space-y-3 mb-6">
                      <p class="font-medium text-gray-700">정답을 선택하세요:</p>
                      ${['35', '38', '40', '42'].map((option, index) => `
                          <label class="flex items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                              <input type="radio" name="answer" value="${option}" class="mr-3">
                              <span class="text-lg">${option}</span>
                          </label>
                      `).join('')}
                  </div>
                  
                  <div class="text-center">
                      <button onclick="checkAnswer()" class="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium">
                          답안 제출
                      </button>
                  </div>
                  
                  <div id="result" class="mt-4 text-center hidden"></div>
              </div>
          </div>
          
          <script>
              function checkAnswer() {
                  const selected = document.querySelector('input[name="answer"]:checked');
                  const result = document.getElementById('result');
                  
                  if (!selected) {
                      result.className = 'mt-4 text-center bg-yellow-100 border border-yellow-300 text-yellow-800 p-3 rounded';
                      result.textContent = '답을 선택해주세요!';
                      result.classList.remove('hidden');
                      return;
                  }
                  
                  const isCorrect = selected.value === '38';
                  
                  if (isCorrect) {
                      result.className = 'mt-4 text-center bg-green-100 border border-green-300 text-green-800 p-3 rounded';
                      result.innerHTML = '🎉 정답입니다! <br>15 + 23 = 38';
                  } else {
                      result.className = 'mt-4 text-center bg-red-100 border border-red-300 text-red-800 p-3 rounded';
                      result.innerHTML = '❌ 틀렸습니다. <br>정답은 38입니다.';
                  }
                  
                  result.classList.remove('hidden');
              }
          </script>
      </body>
      </html>
    `;
  }

  getEnglishVocabContent() {
    return `
      <!DOCTYPE html>
      <html lang="ko">
      <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>영어 단어 학습</title>
          <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body class="bg-gradient-to-br from-purple-50 to-blue-50 p-6">
          <div class="max-w-2xl mx-auto">
              <div class="bg-white rounded-lg shadow-lg p-6">
                  <h2 class="text-2xl font-bold text-center mb-6 text-purple-600">📚 영어 단어 학습</h2>
                  
                  <div class="text-center mb-6">
                      <div class="bg-purple-100 rounded-lg p-6 mb-4">
                          <h3 class="text-3xl font-bold text-purple-800 mb-2" id="word">Apple</h3>
                          <p class="text-gray-600">단어의 뜻을 맞춰보세요!</p>
                      </div>
                  </div>
                  
                  <div class="space-y-3 mb-6">
                      <div class="grid grid-cols-2 gap-3" id="options">
                          ${['사과', '바나나', '오렌지', '포도'].map((option, index) => `
                              <button onclick="selectAnswer('${option}')" class="option-btn p-4 border border-gray-200 rounded-lg hover:bg-purple-50 hover:border-purple-300 transition">
                                  ${option}
                              </button>
                          `).join('')}
                      </div>
                  </div>
                  
                  <div id="result" class="text-center hidden"></div>
                  
                  <div class="text-center mt-6">
                      <button onclick="nextWord()" class="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-medium">
                          다음 단어
                      </button>
                  </div>
              </div>
          </div>
          
          <script>
              const words = [
                  { word: 'Apple', correct: '사과', options: ['사과', '바나나', '오렌지', '포도'] },
                  { word: 'Book', correct: '책', options: ['책', '펜', '연필', '지우개'] },
                  { word: 'House', correct: '집', options: ['집', '학교', '병원', '공원'] }
              ];
              
              let currentIndex = 0;
              
              function selectAnswer(selected) {
                  const current = words[currentIndex];
                  const result = document.getElementById('result');
                  const buttons = document.querySelectorAll('.option-btn');
                  
                  // 버튼 비활성화
                  buttons.forEach(btn => btn.disabled = true);
                  
                  if (selected === current.correct) {
                      result.className = 'text-center bg-green-100 border border-green-300 text-green-800 p-3 rounded';
                      result.textContent = '🎉 정답입니다!';
                  } else {
                      result.className = 'text-center bg-red-100 border border-red-300 text-red-800 p-3 rounded';
                      result.textContent = '❌ 틀렸습니다. 정답: ' + current.correct;
                  }
                  
                  result.classList.remove('hidden');
              }
              
              function nextWord() {
                  currentIndex = (currentIndex + 1) % words.length;
                  const current = words[currentIndex];
                  
                  document.getElementById('word').textContent = current.word;
                  document.getElementById('result').classList.add('hidden');
                  
                  const buttons = document.querySelectorAll('.option-btn');
                  buttons.forEach((btn, index) => {
                      btn.textContent = current.options[index];
                      btn.disabled = false;
                      btn.onclick = () => selectAnswer(current.options[index]);
                  });
              }
          </script>
      </body>
      </html>
    `;
  }

  getDefaultTemplateContent(template) {
    return `
      <!DOCTYPE html>
      <html lang="ko">
      <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${template.name}</title>
          <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body class="bg-gray-50 p-6">
          <div class="max-w-2xl mx-auto">
              <div class="bg-white rounded-lg shadow-lg p-6 text-center">
                  <h2 class="text-2xl font-bold mb-4 text-gray-800">${template.name}</h2>
                  <p class="text-gray-600 mb-6">${template.description}</p>
                  
                  <div class="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                      <p class="text-blue-800">
                          <i class="fas fa-info-circle mr-2"></i>
                          이 템플릿은 현재 개발 중입니다.
                      </p>
                  </div>
                  
                  <div class="space-y-2 text-sm text-gray-500">
                      <p><strong>버전:</strong> ${template.version}</p>
                      <p><strong>카테고리:</strong> ${template.category}</p>
                      <p><strong>난이도:</strong> ${template.difficulty}</p>
                  </div>
              </div>
          </div>
      </body>
      </html>
    `;
  }

  async viewTemplate(templateId) {
    console.log(`👁️ 템플릿 상세보기: ${templateId}`);
    
    try {
      // 입력 검증
      if (!templateId || typeof templateId !== 'string') {
        throw new Error('유효하지 않은 템플릿 ID입니다');
      }

      // 로딩 상태 표시
      this.showNotification('템플릿 정보를 불러오는 중...', 'info');

      const response = await axios.get(`/api/templates/${encodeURIComponent(templateId)}`, {
        timeout: 10000,
        headers: {
          'Accept': 'application/json'
        }
      });

      // HTTP 상태 코드 검증
      if (response.status !== 200) {
        throw new Error(`템플릿 조회 실패: HTTP ${response.status}`);
      }

      // 응답 데이터 검증
      if (!response.data || typeof response.data !== 'object') {
        throw new Error('템플릿 데이터를 받을 수 없습니다');
      }

      const template = response.data;

      // 템플릿 데이터 필수 필드 검증
      const requiredFields = ['id', 'name', 'version'];
      const missingFields = requiredFields.filter(field => !template[field]);
      
      if (missingFields.length > 0) {
        throw new Error(`템플릿 데이터가 불완전합니다. 누락된 필드: ${missingFields.join(', ')}`);
      }

      // 요청한 ID와 응답 ID 일치 검증
      if (template.id !== templateId) {
        console.warn(`⚠️ 요청 ID(${templateId})와 응답 ID(${template.id})가 다름`);
      }

      this.createModal(`
        <div class="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
          <div class="px-6 py-4 border-b border-gray-200">
            <h3 class="text-xl font-semibold text-gray-900">
              <i class="fas fa-eye text-blue-600 mr-2"></i>
              ${template.name} 상세정보
            </h3>
          </div>
          
          <div class="p-6 space-y-6">
            <div class="grid grid-cols-2 gap-6">
              <div>
                <h4 class="font-medium text-gray-900 mb-2">기본 정보</h4>
                <div class="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
                  <div><strong>ID:</strong> ${template.id}</div>
                  <div><strong>버전:</strong> ${template.version}</div>
                  <div><strong>카테고리:</strong> ${template.metadata?.category || '없음'}</div>
                  <div><strong>난이도:</strong> ${this.getDifficultyText(template.metadata?.difficulty)}</div>
                  <div><strong>작성자:</strong> ${template.author || '알 수 없음'}</div>
                </div>
              </div>
              
              <div>
                <h4 class="font-medium text-gray-900 mb-2">사용량 통계</h4>
                <div class="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
                  <div><strong>총 실행:</strong> ${template.usage?.totalExecutions?.toLocaleString() || 0}회</div>
                  <div><strong>평균 점수:</strong> ${template.usage?.avgScore?.toFixed(1) || 0}점</div>
                  <div><strong>완료율:</strong> ${Math.round((template.usage?.completionRate || 0) * 100)}%</div>
                  <div><strong>평균 소요시간:</strong> ${Math.round((template.usage?.avgCompletionTime || 0) / 60)}분</div>
                </div>
              </div>
            </div>
            
            <div>
              <h4 class="font-medium text-gray-900 mb-2">설명</h4>
              <p class="text-gray-600 bg-gray-50 rounded-lg p-4">${template.description}</p>
            </div>
            
            <div>
              <h4 class="font-medium text-gray-900 mb-2">학습 목표</h4>
              <ul class="list-disc list-inside text-gray-600 space-y-1">
                ${(template.metadata?.learningObjectives || []).map(obj => `<li>${obj}</li>`).join('')}
              </ul>
            </div>
            
            <div>
              <h4 class="font-medium text-gray-900 mb-2">리소스</h4>
              <div class="grid grid-cols-2 gap-4">
                ${(template.resources || []).map(resource => `
                  <div class="bg-gray-50 rounded-lg p-3 text-sm">
                    <div class="font-medium">${resource.name}</div>
                    <div class="text-gray-500">${resource.type} - ${resource.size}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
          
          <div class="px-6 py-4 bg-gray-50 border-t border-gray-200">
            <div class="flex justify-between">
              <button onclick="this.closest('.modal-overlay').remove()" 
                      class="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition">
                닫기
              </button>
              <div class="space-x-2">
                <button onclick="app.executeTemplate('${template.id}'); this.closest('.modal-overlay').remove();"
                        class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition">
                  <i class="fas fa-play mr-1"></i>실행하기
                </button>
                <button onclick="app.editTemplate('${template.id}')"
                        class="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition">
                  <i class="fas fa-edit mr-1"></i>편집하기
                </button>
              </div>
            </div>
          </div>
        </div>
      `, 'template-detail');

    } catch (error) {
      this.handleError(error, '템플릿 상세보기');
    }
  }

  async editTemplate(templateId) {
    console.log(`✏️ 템플릿 편집: ${templateId}`);
    
    try {
      // 샘플 DSL 로드
      const response = await axios.get('/api/templates/sample/dsl');
      const sampleDSL = JSON.stringify(response.data, null, 2);

      this.showTemplateDSLEditor(sampleDSL);
      this.showNotification('템플릿 편집기가 열렸습니다', 'info');
      
    } catch (error) {
      this.handleError(error, '템플릿 편집');
    }
  }

  async createNewTemplate() {
    console.log('✨ 새 템플릿 생성');
    
    try {
      // 로딩 상태 표시
      this.showNotification('템플릿 생성기를 준비 중...', 'info');

      // 샘플 DSL 로드
      const response = await axios.get('/api/templates/sample/dsl', {
        timeout: 15000, // DSL 생성은 시간이 걸릴 수 있음
        headers: {
          'Accept': 'application/json'
        }
      });

      // HTTP 상태 코드 검증
      if (response.status !== 200) {
        throw new Error(`DSL 생성 실패: HTTP ${response.status}`);
      }

      // DSL 데이터 검증
      if (!response.data || typeof response.data !== 'object') {
        throw new Error('DSL 샘플을 생성할 수 없습니다');
      }

      // 필수 DSL 구조 검증
      const requiredDSLFields = ['meta', 'components', 'workflow'];
      const missingFields = requiredDSLFields.filter(field => !response.data[field]);
      
      if (missingFields.length > 0) {
        console.warn('⚠️ DSL 구조가 불완전함:', missingFields);
        // 기본 DSL 구조 보완
        response.data = {
          meta: { name: '새 템플릿', version: '1.0.0' },
          components: [],
          workflow: { type: 'linear', steps: [] },
          ...response.data
        };
      }

      const sampleDSL = JSON.stringify(response.data, null, 2);

      // JSON 문법 검증
      try {
        JSON.parse(sampleDSL);
      } catch (parseError) {
        throw new Error('생성된 DSL의 JSON 형식이 올바르지 않습니다');
      }

      this.showTemplateDSLEditor(sampleDSL);
      this.showNotification('새 템플릿 생성기가 열렸습니다', 'success');
      
    } catch (error) {
      console.error('❌ 새 템플릿 생성 실패:', error);
      this.handleError(error, '새 템플릿 생성');
      
      // Fallback: 기본 DSL 제공
      if (error.response?.status === 404 || error.code === 'ECONNABORTED') {
        console.log('📝 기본 DSL 템플릿 사용');
        const fallbackDSL = this.getFallbackDSL();
        this.showTemplateDSLEditor(JSON.stringify(fallbackDSL, null, 2));
        this.showNotification('기본 템플릿으로 시작합니다', 'warning');
      }
    }
  }

  getFallbackDSL() {
    return {
      meta: {
        name: "새로운 템플릿",
        version: "1.0.0",
        description: "새로 생성된 교육 템플릿",
        author: "사용자",
        category: "interactive",
        tags: ["new", "template"],
        difficulty: "beginner"
      },
      config: {
        layout: {
          type: "single-screen",
          orientation: "adaptive", 
          responsive: true
        },
        theme: {
          primaryColor: "#007bff",
          fontFamily: "system-ui"
        }
      },
      components: [
        {
          id: "title",
          type: "text",
          properties: {
            tag: "h1",
            content: "새로운 템플릿",
            className: "text-2xl font-bold"
          }
        },
        {
          id: "description", 
          type: "text",
          properties: {
            tag: "p",
            content: "템플릿 설명을 입력하세요",
            className: "text-gray-600"
          }
        }
      ],
      interactions: [],
      workflow: {
        type: "linear",
        steps: [
          {
            id: "main-step",
            name: "메인 단계", 
            components: ["title", "description"]
          }
        ]
      }
    };
  }

  // =================
  // 오류 복구 메서드  
  // =================

  handleError(error, context = '') {
    console.error(`❌ ${context} 오류:`, error);
    
    // 오류 정보 수집
    const errorInfo = {
      timestamp: new Date().toISOString(),
      context: context || 'Unknown Context',
      error: {
        message: error?.message || 'Unknown error',
        name: error?.name || 'UnknownError',
        stack: error?.stack || 'No stack trace',
        code: error?.code || null
      },
      network: {
        online: navigator.onLine,
        connection: navigator.connection ? {
          effectiveType: navigator.connection.effectiveType,
          downlink: navigator.connection.downlink,
          rtt: navigator.connection.rtt
        } : null
      },
      browser: {
        userAgent: navigator.userAgent,
        url: window.location.href,
        timestamp: Date.now()
      }
    };

    // Axios 오류 정보 추가
    if (error.response) {
      errorInfo.http = {
        status: error.response.status,
        statusText: error.response.statusText,
        headers: error.response.headers,
        data: error.response.data
      };
    } else if (error.request) {
      errorInfo.http = {
        request: 'No response received',
        timeout: error.code === 'ECONNABORTED'
      };
    }

    // 상세 오류 타입별 처리 및 사용자 메시지
    let userMessage = '';
    let messageType = 'error';
    
    // 네트워크 오류
    if (!navigator.onLine) {
      userMessage = '❌ 인터넷 연결이 끊어졌습니다. 연결을 확인해주세요.';
      
    } else if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
      userMessage = '⏱️ 서버 응답 시간이 초과되었습니다. 잠시 후 다시 시도해주세요.';
      
    } else if (error.name === 'NetworkError' || error.code === 'NETWORK_ERROR') {
      userMessage = '🌐 네트워크 오류가 발생했습니다. 연결 상태를 확인해주세요.';
      
    // HTTP 상태 오류
    } else if (error.response) {
      const status = error.response.status;
      const statusMessages = {
        400: '❌ 잘못된 요청입니다. 입력 데이터를 확인해주세요.',
        401: '🔐 인증이 필요합니다. 다시 로그인해주세요.',
        403: '🚫 접근 권한이 없습니다.',
        404: '❓ 요청한 리소스를 찾을 수 없습니다.',
        408: '⏱️ 요청 시간이 초과되었습니다.',
        429: '🚦 요청이 너무 많습니다. 잠시 후 다시 시도해주세요.',
        500: '⚠️ 서버 내부 오류가 발생했습니다.',
        502: '🔧 서버가 일시적으로 이용할 수 없습니다.',
        503: '🛠️ 서비스를 이용할 수 없습니다. 잠시 후 다시 시도해주세요.',
        504: '⏱️ 서버 응답 시간이 초과되었습니다.'
      };
      
      userMessage = statusMessages[status] || `❌ 서버 오류 (HTTP ${status})`;
      
      // 특정 상태 코드는 경고로 표시
      if ([404, 503].includes(status)) {
        messageType = 'warning';
      }
      
    // 클라이언트 측 오류
    } else if (error.name === 'TypeError') {
      userMessage = '🔧 데이터 처리 중 오류가 발생했습니다.';
      
    } else if (error.name === 'SyntaxError') {
      userMessage = '📝 데이터 형식 오류가 발생했습니다.';
      
    } else if (error.name === 'ReferenceError') {
      userMessage = '🐛 참조 오류가 발생했습니다.';
      
    // 일반 오류
    } else if (error.message) {
      // 사용자 친화적 메시지로 변환
      const friendlyMessages = {
        'Failed to fetch': '🌐 서버에 연결할 수 없습니다',
        'Load failed': '📥 데이터 로드에 실패했습니다',
        'Parse error': '📝 데이터 파싱에 실패했습니다',
        'Invalid JSON': '📝 JSON 형식이 올바르지 않습니다'
      };
      
      const friendlyMessage = Object.keys(friendlyMessages).find(key => 
        error.message.includes(key)
      );
      
      userMessage = friendlyMessage ? 
        friendlyMessages[friendlyMessage] : 
        `❌ 오류: ${error.message}`;
        
    } else {
      userMessage = '❌ 알 수 없는 오류가 발생했습니다.';
    }

    // 컨텍스트별 메시지 보완
    if (context) {
      userMessage = `[${context}] ${userMessage}`;
    }

    // 사용자에게 알림 표시
    this.showNotification(userMessage, messageType);
    
    // 오류 로그 저장
    try {
      const existingLogs = JSON.parse(localStorage.getItem('edu-nexus-errors') || '[]');
      existingLogs.push(errorInfo);
      
      // 최대 50개 로그만 보관 (오래된 것부터 삭제)
      if (existingLogs.length > 50) {
        existingLogs.splice(0, existingLogs.length - 50);
      }
      
      localStorage.setItem('edu-nexus-errors', JSON.stringify(existingLogs));
      
      // 개발 환경에서는 콘솔에 상세 정보 출력
      if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        console.group(`🔍 오류 상세 정보 - ${context}`);
        console.log('📊 Error Info:', errorInfo);
        console.log('🌐 Network State:', {
          online: navigator.onLine,
          connection: navigator.connection
        });
        console.log('🗂️ Current State:', {
          templates: this.templates?.length || 0,
          metrics: Object.keys(this.metrics || {}).length
        });
        console.groupEnd();
      }
      
    } catch (logError) {
      console.warn('⚠️ 오류 로그 저장 실패:', logError);
    }
    
    // 심각한 오류의 경우 추가 조치
    if (error.name === 'ChunkLoadError' || error.message?.includes('Loading chunk')) {
      setTimeout(() => {
        this.showNotification('페이지를 새로고침하여 문제를 해결해보세요', 'warning');
      }, 2000);
    }
  }

  // 오류 로그 조회 메서드 
  getErrorLogs() {
    try {
      return JSON.parse(localStorage.getItem('edu-nexus-errors') || '[]');
    } catch (error) {
      console.warn('오류 로그 조회 실패:', error);
      return [];
    }
  }

  // 오류 로그 초기화 메서드
  clearErrorLogs() {
    try {
      localStorage.removeItem('edu-nexus-errors');
      this.showNotification('오류 로그가 초기화되었습니다', 'success');
    } catch (error) {
      console.warn('오류 로그 초기화 실패:', error);
    }
  }

  // 오류 통계 메서드
  getErrorStats() {
    const logs = this.getErrorLogs();
    if (logs.length === 0) return null;

    const now = Date.now();
    const oneHour = 60 * 60 * 1000;
    const oneDay = 24 * oneHour;

    const stats = {
      total: logs.length,
      lastHour: logs.filter(log => now - new Date(log.timestamp).getTime() < oneHour).length,
      lastDay: logs.filter(log => now - new Date(log.timestamp).getTime() < oneDay).length,
      byContext: {},
      byErrorType: {}
    };

    logs.forEach(log => {
      // 컨텍스트별 통계
      stats.byContext[log.context] = (stats.byContext[log.context] || 0) + 1;
      
      // 오류 타입별 통계 
      stats.byErrorType[log.error.name] = (stats.byErrorType[log.error.name] || 0) + 1;
    });

    return stats;
  }

  // =================
  // 브라우저 호환성 
  // =================

  checkBrowserSupport() {
    const requiredFeatures = {
      'fetch': typeof fetch !== 'undefined',
      'localStorage': typeof localStorage !== 'undefined',
      'Promise': typeof Promise !== 'undefined',
      'querySelector': typeof document.querySelector !== 'undefined',
      'addEventListener': typeof document.addEventListener !== 'undefined'
    };

    const unsupported = Object.entries(requiredFeatures)
      .filter(([feature, supported]) => !supported)
      .map(([feature]) => feature);

    if (unsupported.length > 0) {
      const message = `브라우저가 다음 기능을 지원하지 않습니다: ${unsupported.join(', ')}`;
      console.error(message);
      this.showNotification(message, 'error');
      return false;
    }

    return true;
  }
}

// =================
// 애플리케이션 초기화
// =================

// DOM 로드 완료 후 초기화
function initializeApp() {
  try {
    console.log('🚀 Edu-Nexus 애플리케이션 초기화 시작');
    
    // 전역 오류 핸들러 설정
    window.addEventListener('error', (event) => {
      console.error('전역 오류 캐치:', event.error);
      if (window.app && window.app.handleError) {
        window.app.handleError(event.error, 'Global Error');
      }
    });

    // Promise 오류 핸들러
    window.addEventListener('unhandledrejection', (event) => {
      console.error('처리되지 않은 Promise 오류:', event.reason);
      if (window.app && window.app.handleError) {
        window.app.handleError(event.reason, 'Unhandled Promise');
      }
    });

    // 앱 인스턴스 생성
    window.app = new EduNexusApp();
    
    console.log('✅ 애플리케이션 초기화 완료');
    
  } catch (error) {
    console.error('❌ 애플리케이션 초기화 실패:', error);
    
    // 기본 오류 메시지 표시
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #ef4444;
      color: white;
      padding: 16px;
      border-radius: 8px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
      z-index: 9999;
      max-width: 400px;
    `;
    errorDiv.innerHTML = `
      <strong>애플리케이션 로드 실패</strong><br>
      페이지를 새로고침해주세요.<br>
      <small>${error.message}</small>
    `;
    document.body.appendChild(errorDiv);
    
    // 5초 후 자동 제거
    setTimeout(() => {
      if (errorDiv && errorDiv.parentNode) {
        errorDiv.remove();
      }
    }, 5000);
  }
}

// 다양한 로딩 상태에서 초기화
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}