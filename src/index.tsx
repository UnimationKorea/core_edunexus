/**
 * Edu-Nexus Main Application
 * 교육용 웹앱 플랫폼 - Core-Template 아키텍처
 */

import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'

// Core modules
import { TemplateManager } from './core/TemplateManager.js'
import { DriveResourceManager } from './core/ResourceManager.js'
import { SandboxController } from './sandbox/SandboxController.js'
import { AdminConsole } from './console/AdminConsole.js'
import { TemplateGenerator } from './sdk/TemplateGenerator.js'

const app = new Hono()

// CORS 설정
app.use('/api/*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization']
}))

// 정적 파일 서빙
app.use('/static/*', serveStatic({ root: './public' }))

// ===================
// API Routes
// ===================

// 시스템 상태 확인
app.get('/api/health', (c) => {
  return c.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    services: {
      templateManager: 'active',
      resourceManager: 'active',
      sandboxController: 'active',
      adminConsole: 'active'
    }
  })
})

// 템플릿 목록 조회
app.get('/api/templates', (c) => {
  // 실제로는 데이터베이스나 매니페스트에서 조회
  return c.json([
    {
      id: 'math-quiz-basic',
      name: '기초 수학 퀴즈',
      version: '1.0.0',
      category: 'quiz',
      difficulty: 'beginner',
      description: '덧셈, 뺄셈 기초 연산 퀴즈',
      tags: ['math', 'arithmetic', 'elementary'],
      author: 'Edu-Nexus Team',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-15T10:30:00Z',
      status: 'active',
      usage: {
        totalExecutions: 1234,
        avgCompletionTime: 180,
        avgScore: 87.5,
        completionRate: 0.92
      }
    },
    {
      id: 'english-vocabulary',
      name: '영어 단어 학습',
      version: '2.1.0',
      category: 'interactive',
      difficulty: 'intermediate',
      description: '인터랙티브 영어 단어 학습 게임',
      tags: ['english', 'vocabulary', 'language'],
      author: 'Language Team',
      createdAt: '2024-01-05T00:00:00Z',
      updatedAt: '2024-01-20T14:15:00Z',
      status: 'active',
      usage: {
        totalExecutions: 856,
        avgCompletionTime: 240,
        avgScore: 91.2,
        completionRate: 0.88
      }
    }
  ])
})

// 템플릿 상세 정보
app.get('/api/templates/:id', (c) => {
  const templateId = c.req.param('id')
  
  // 실제로는 데이터베이스에서 조회
  const mockTemplate = {
    id: templateId,
    name: '기초 수학 퀴즈',
    version: '1.0.0',
    metadata: {
      category: 'quiz',
      difficulty: 'beginner',
      estimatedDuration: 300,
      learningObjectives: [
        '기본 덧셈 연산 능력 향상',
        '빠른 계산 능력 개발',
        '수학적 사고력 증진'
      ]
    },
    config: {
      maxScore: 100,
      passingScore: 70,
      timeLimit: 600,
      allowRetry: true,
      showHints: true
    },
    resources: [
      {
        id: 'bg-music',
        type: 'audio',
        name: 'Background Music',
        size: '2.3MB'
      },
      {
        id: 'success-sound',
        type: 'audio',
        name: 'Success Sound',
        size: '156KB'
      }
    ],
    statistics: {
      totalUsers: 1234,
      avgScore: 87.5,
      completionRate: 0.92,
      avgDuration: 180,
      difficulty: {
        easy: 0.45,
        medium: 0.35,
        hard: 0.20
      }
    }
  }
  
  return c.json(mockTemplate)
})

// 템플릿 실행
app.post('/api/templates/:id/execute', async (c) => {
  const templateId = c.req.param('id')
  const body = await c.req.json()
  
  // 실행 세션 생성
  const executionId = `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  
  return c.json({
    executionId,
    templateId,
    userId: body.userId || 'anonymous',
    status: 'initialized',
    startTime: new Date().toISOString(),
    config: {
      maxScore: 100,
      timeLimit: 600
    },
    context: {
      user: {
        id: body.userId || 'anonymous',
        name: body.userName || 'Anonymous User',
        role: 'student'
      },
      activity: {
        id: templateId,
        type: 'quiz',
        title: '기초 수학 퀴즈'
      }
    }
  })
})

// 리소스 매니페스트 조회
app.get('/api/resources/manifest', (c) => {
  return c.json({
    version: '1.0.15',
    lastUpdated: new Date().toISOString(),
    resources: {
      'bg-music': {
        type: 'audio',
        url: '/static/assets/audio/background.mp3',
        metadata: { duration: 120, loop: true }
      },
      'success-sound': {
        type: 'audio',
        url: '/static/assets/audio/success.wav',
        metadata: { duration: 2 }
      },
      'math-bg-1': {
        type: 'image',
        url: '/static/assets/images/math-background-1.jpg',
        metadata: { width: 1920, height: 1080 }
      }
    }
  })
})

// 샘플 템플릿 DSL 생성
app.get('/api/templates/sample/dsl', (c) => {
  const sampleDSL = TemplateGenerator.generateSampleDSL()
  return c.json(sampleDSL)
})

// DSL을 템플릿 코드로 변환
app.post('/api/templates/generate', async (c) => {
  const dsl = await c.req.json()
  
  // DSL 유효성 검증
  const validation = TemplateGenerator.validateDSL(dsl)
  if (!validation.valid) {
    return c.json({ 
      success: false, 
      errors: validation.errors 
    }, 400)
  }
  
  // 템플릿 코드 생성
  const templateCode = TemplateGenerator.generateTemplate(dsl)
  
  return c.json({
    success: true,
    templateCode,
    metadata: dsl.meta,
    generatedAt: new Date().toISOString()
  })
})

// 시스템 메트릭
app.get('/api/metrics', (c) => {
  return c.json({
    system: {
      uptime: process.uptime?.() || 0,
      memory: {
        used: 45.2,
        total: 128,
        percentage: 35.3
      },
      cpu: {
        usage: 12.8,
        processes: 7
      }
    },
    templates: {
      total: 15,
      active: 12,
      executing: 3,
      averageLoadTime: 0.45
    },
    users: {
      activeNow: 23,
      todayTotal: 156,
      completionRate: 0.89
    },
    performance: {
      averageResponseTime: 180,
      errorRate: 0.02,
      throughput: 45.2
    }
  })
})

// ===================
// Main Application
// ===================

app.get('/', (c) => {
  return c.html(`
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>🎓 Edu-Nexus - 교육용 웹앱 플랫폼</title>
    
    <!-- 스타일 라이브러리 -->
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
    
    <!-- 차트 및 유틸리티 -->
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>
    
    <style>
        .gradient-bg {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }
        
        .card-hover {
            transition: transform 0.2s, box-shadow 0.2s;
        }
        
        .card-hover:hover {
            transform: translateY(-4px);
            box-shadow: 0 10px 25px rgba(0,0,0,0.1);
        }
        
        .pulse-animation {
            animation: pulse 2s infinite;
        }
        
        @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
        }
    </style>
</head>
<body class="bg-gray-50">
    <!-- 헤더 -->
    <header class="gradient-bg text-white shadow-lg">
        <div class="container mx-auto px-6 py-4">
            <div class="flex items-center justify-between">
                <div class="flex items-center space-x-3">
                    <i class="fas fa-graduation-cap text-2xl"></i>
                    <h1 class="text-2xl font-bold">Edu-Nexus</h1>
                    <span class="bg-white/20 px-2 py-1 rounded text-sm">v1.0.0</span>
                </div>
                <nav class="flex items-center space-x-6">
                    <a href="#templates" class="hover:text-blue-200 transition">템플릿</a>
                    <a href="#console" class="hover:text-blue-200 transition">콘솔</a>
                    <a href="#docs" class="hover:text-blue-200 transition">문서</a>
                    <button id="show-console" class="bg-white/20 hover:bg-white/30 px-3 py-1 rounded transition">
                        <i class="fas fa-cog mr-1"></i> 관리자
                    </button>
                </nav>
            </div>
        </div>
    </header>

    <!-- 메인 콘텐츠 -->
    <main class="container mx-auto px-6 py-8">
        <!-- 시스템 개요 -->
        <section class="mb-12">
            <div class="bg-white rounded-lg shadow-lg p-6">
                <h2 class="text-2xl font-bold mb-6 text-gray-800">
                    <i class="fas fa-tachometer-alt text-blue-600 mr-2"></i>
                    시스템 개요
                </h2>
                
                <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
                    <div class="text-center">
                        <div class="bg-blue-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-2">
                            <i class="fas fa-puzzle-piece text-blue-600 text-xl"></i>
                        </div>
                        <h3 class="font-semibold text-gray-800">활성 템플릿</h3>
                        <p class="text-2xl font-bold text-blue-600" id="active-templates">12</p>
                    </div>
                    
                    <div class="text-center">
                        <div class="bg-green-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-2">
                            <i class="fas fa-users text-green-600 text-xl"></i>
                        </div>
                        <h3 class="font-semibold text-gray-800">활성 사용자</h3>
                        <p class="text-2xl font-bold text-green-600" id="active-users">23</p>
                    </div>
                    
                    <div class="text-center">
                        <div class="bg-yellow-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-2">
                            <i class="fas fa-play-circle text-yellow-600 text-xl"></i>
                        </div>
                        <h3 class="font-semibold text-gray-800">실행 중</h3>
                        <p class="text-2xl font-bold text-yellow-600" id="running-instances">7</p>
                    </div>
                    
                    <div class="text-center">
                        <div class="bg-purple-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-2">
                            <i class="fas fa-chart-line text-purple-600 text-xl"></i>
                        </div>
                        <h3 class="font-semibold text-gray-800">완료율</h3>
                        <p class="text-2xl font-bold text-purple-600" id="completion-rate">89%</p>
                    </div>
                </div>
                
                <div class="bg-gray-50 rounded-lg p-4">
                    <h4 class="font-medium mb-2 text-gray-700">핵심 기능</h4>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div class="flex items-center">
                            <i class="fas fa-shield-alt text-blue-500 mr-2"></i>
                            <span>강력한 Sandbox 격리 시스템</span>
                        </div>
                        <div class="flex items-center">
                            <i class="fas fa-code text-green-500 mr-2"></i>
                            <span>Template DSL & 자동 코드 생성</span>
                        </div>
                        <div class="flex items-center">
                            <i class="fas fa-cloud text-purple-500 mr-2"></i>
                            <span>Google Drive 리소스 연동</span>
                        </div>
                        <div class="flex items-center">
                            <i class="fas fa-flask text-orange-500 mr-2"></i>
                            <span>A/B 테스트 & 실험 시스템</span>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- 템플릿 갤러리 -->
        <section id="templates" class="mb-12">
            <div class="bg-white rounded-lg shadow-lg p-6">
                <div class="flex items-center justify-between mb-6">
                    <h2 class="text-2xl font-bold text-gray-800">
                        <i class="fas fa-th-large text-blue-600 mr-2"></i>
                        템플릿 갤러리
                    </h2>
                    <button id="create-template" class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition">
                        <i class="fas fa-plus mr-1"></i> 새 템플릿
                    </button>
                </div>
                
                <div id="template-gallery" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <!-- 템플릿 카드들이 동적으로 로드됨 -->
                </div>
            </div>
        </section>

        <!-- 실시간 활동 -->
        <section class="mb-12">
            <div class="bg-white rounded-lg shadow-lg p-6">
                <h2 class="text-2xl font-bold mb-6 text-gray-800">
                    <i class="fas fa-activity text-red-600 mr-2"></i>
                    실시간 활동
                </h2>
                
                <div class="space-y-3" id="activity-feed">
                    <!-- 실시간 활동 로그가 여기에 표시됨 -->
                </div>
            </div>
        </section>
    </main>

    <!-- 푸터 -->
    <footer class="bg-gray-800 text-white py-8 mt-16">
        <div class="container mx-auto px-6 text-center">
            <div class="mb-4">
                <i class="fas fa-graduation-cap text-2xl text-blue-400 mb-2"></i>
                <h3 class="text-lg font-semibold">Edu-Nexus</h3>
                <p class="text-gray-400">교육 콘텐츠의 신속한 개발과 안전한 배포</p>
            </div>
            
            <div class="border-t border-gray-700 pt-4">
                <p class="text-gray-400 text-sm">
                    © 2024 Edu-Nexus Platform. Built with 
                    <span class="text-red-400">♥</span> using Hono + Cloudflare Workers
                </p>
            </div>
        </div>
    </footer>

    <script src="/static/core/app.js"></script>
</body>
</html>
  `)
})

export default app
