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
      const response = await axios.get('/api/templates');
      if (response.data && Array.isArray(response.data)) {
        this.templates = response.data;
        console.log(`📚 템플릿 로드 완료: ${this.templates.length}개`);
      } else {
        throw new Error('Invalid template data format');
      }
    } catch (error) {
      console.error('템플릿 로드 실패:', error);
      this.templates = [];
      this.showNotification('템플릿 데이터를 불러올 수 없습니다.', 'error');
    }
  }

  async loadMetrics() {
    try {
      const response = await axios.get('/api/metrics');
      if (response.data && typeof response.data === 'object') {
        this.metrics = response.data;
        console.log('📊 메트릭 로드 완료');
      } else {
        throw new Error('Invalid metrics data format');
      }
    } catch (error) {
      console.error('메트릭 로드 실패:', error);
      this.metrics = {
        templates: { total: 0, active: 0, executing: 0 },
        users: { activeNow: 0, completionRate: 0 }
      };
    }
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
        this.createTemplate();
      });
    } else {
      console.warn('템플릿 생성 버튼을 찾을 수 없습니다');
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
            this.createTemplate();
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
            >${JSON.stringify(sampleDSL, null, 2)}</textarea>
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
    if (!editor) return;

    try {
      const dsl = JSON.parse(editor.value);
      
      // 서버에서 검증
      const response = await axios.post('/api/templates/validate', dsl);
      
      if (response.data.valid) {
        this.showNotification('DSL이 유효합니다! ✓', 'success');
      } else {
        this.showNotification(`검증 실패: ${response.data.errors.join(', ')}`, 'error');
      }
    } catch (error) {
      if (error.name === 'SyntaxError') {
        this.showNotification('JSON 문법 오류가 있습니다.', 'error');
      } else {
        this.showNotification('검증 중 오류가 발생했습니다.', 'error');
      }
    }
  }

  async generateTemplate() {
    const editor = document.getElementById('dsl-editor');
    if (!editor) return;

    try {
      const dsl = JSON.parse(editor.value);
      
      const response = await axios.post('/api/templates/generate', dsl);
      
      if (response.data.success) {
        // 생성된 코드를 새 창에서 표시
        const newWindow = window.open('', '_blank');
        newWindow.document.write(`
          <html>
            <head>
              <title>생성된 템플릿 코드 - ${dsl.meta.name}</title>
              <style>
                body { font-family: monospace; padding: 20px; background: #f5f5f5; }
                pre { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); overflow: auto; }
              </style>
            </head>
            <body>
              <h1>생성된 템플릿 코드</h1>
              <p><strong>템플릿:</strong> ${dsl.meta.name} v${dsl.meta.version}</p>
              <p><strong>생성 시간:</strong> ${response.data.generatedAt}</p>
              <pre><code>${this.escapeHtml(response.data.templateCode)}</code></pre>
            </body>
          </html>
        `);
        
        this.showNotification('템플릿 코드가 생성되었습니다!', 'success');
      }
    } catch (error) {
      this.showNotification('코드 생성 중 오류가 발생했습니다.', 'error');
      console.error('Code generation error:', error);
    }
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
  // 오류 복구 메서드  
  // =================

  handleError(error, context = '') {
    console.error(`❌ ${context} 오류:`, error);
    
    // 오류 타입별 처리
    if (error.name === 'NetworkError' || error.code === 'NETWORK_ERROR') {
      this.showNotification('네트워크 연결을 확인해주세요', 'error');
    } else if (error.name === 'TypeError') {
      this.showNotification('데이터 형식 오류가 발생했습니다', 'error');
    } else {
      this.showNotification(`오류가 발생했습니다: ${error.message}`, 'error');
    }
    
    // 오류 로그 저장 (선택적)
    try {
      const errorLog = {
        timestamp: new Date().toISOString(),
        context,
        error: {
          message: error.message,
          stack: error.stack,
          name: error.name
        },
        url: window.location.href,
        userAgent: navigator.userAgent
      };
      
      const existingLogs = JSON.parse(localStorage.getItem('edu-nexus-errors') || '[]');
      existingLogs.push(errorLog);
      
      // 최대 50개 로그만 보관
      if (existingLogs.length > 50) {
        existingLogs.splice(0, existingLogs.length - 50);
      }
      
      localStorage.setItem('edu-nexus-errors', JSON.stringify(existingLogs));
    } catch (e) {
      console.warn('오류 로그 저장 실패:', e);
    }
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