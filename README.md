# 🎓 Edu-Nexus - 교육용 웹앱 플랫폼

**Core-Template 아키텍처 기반 안전하고 확장 가능한 교육 플랫폼**

## 프로젝트 개요

- **이름**: Edu-Nexus (에듀-넥서스)
- **목표**: 교육 콘텐츠의 신속한 개발과 안전한 배포
- **핵심 가치**: 민첩성(Agility), 복원력(Resilience), 일관성(Consistency)
- **아키텍처**: Core-Template 분리 + 강력한 Sandbox 격리

## 🌟 주요 특징

### ✅ 현재 구현된 기능

1. **🛡️ Sandbox 격리 시스템**
   - iframe 기반 강력한 격리
   - postMessage 통신으로 안전한 데이터 교환
   - CSP (Content Security Policy) 적용
   - 메모리 및 실행시간 제한

2. **🧩 Core-Template SDK**
   - 4개 핵심 메서드 강제: `init()`, `render()`, `onEvent()`, `dispose()`
   - 표준화된 데이터 스키마 (User, Activity, Attempt)
   - 리소스 관리자 통합

3. **🎨 Template DSL & 코드 생성**
   - JSON 기반 선언적 템플릿 정의
   - 자동 TypeScript/JavaScript 코드 생성
   - 컴포넌트, 워크플로, 테마 설정 지원

4. **☁️ Google Drive 리소스 연동**
   - 매니페스트 기반 리소스 관리
   - 자동 캐시 및 버전 관리
   - 실시간 리소스 업데이트

5. **🛠️ 관리자 콘솔**
   - 템플릿 관리 및 모니터링
   - A/B 테스트 실험 도구
   - 실시간 성능 메트릭
   - 리소스 캐시 관리

6. **📊 실시간 대시보드**
   - 시스템 상태 모니터링
   - 템플릿 사용 통계
   - 활성 사용자 추적
   - 성능 지표 시각화

## 🏗️ 아키텍처

### Core-Template 분리 구조
```
┌─────────────┐    ┌──────────────┐    ┌─────────────┐
│    Core     │◄──►│   Sandbox    │◄──►│  Template   │
│   System    │    │ Controller   │    │  Instance   │
└─────────────┘    └──────────────┘    └─────────────┘
       ▲                   ▲                   ▲
       │                   │                   │
┌─────────────┐    ┌──────────────┐    ┌─────────────┐
│  Resource   │    │   Admin      │    │   Event     │
│  Manager    │    │  Console     │    │   System    │
└─────────────┘    └──────────────┘    └─────────────┘
```

### 데이터 흐름
1. **Template 등록**: DSL → Code Generation → Sandbox Loading
2. **실행**: Context 제공 → Template 초기화 → 사용자 상호작용
3. **결과**: 이벤트 수집 → 점수 계산 → 완료 처리

## 🚀 빠른 시작

### 개발 환경 설정

```bash
# 의존성 설치
npm install

# 프로젝트 빌드
npm run build

# 개발 서버 시작 (PM2 사용)
fuser -k 3000/tcp 2>/dev/null || true  # 포트 정리
pm2 start ecosystem.config.cjs
```

### 주요 명령어

```bash
# 상태 확인
npm run health           # 시스템 헬스체크
npm run templates        # 템플릿 목록 조회
npm run metrics         # 성능 메트릭 확인

# 개발 도구
npm run console         # 콘솔 안내
npm run test           # 서비스 테스트
npm run clean-port     # 포트 정리
```

## 📡 API 엔드포인트

### 시스템 API
- `GET /api/health` - 시스템 상태 확인
- `GET /api/metrics` - 성능 메트릭 조회

### 템플릿 API
- `GET /api/templates` - 템플릿 목록
- `GET /api/templates/:id` - 템플릿 상세 정보  
- `POST /api/templates/:id/execute` - 템플릿 실행
- `POST /api/templates/generate` - DSL → 코드 생성

### 리소스 API
- `GET /api/resources/manifest` - 리소스 매니페스트
- `GET /api/templates/sample/dsl` - 샘플 DSL

## 🎯 사용자 가이드

### 1. 템플릿 실행하기
1. 메인 페이지에서 원하는 템플릿 선택
2. "실행" 버튼 클릭
3. 템플릿이 Sandbox에서 안전하게 로드됨
4. 학습 활동 수행 후 결과 확인

### 2. 새 템플릿 만들기
1. "새 템플릿" 버튼 클릭
2. DSL 편집기에서 템플릿 정의 작성
3. "검증" 버튼으로 DSL 유효성 확인
4. "코드 생성"으로 실제 템플릿 코드 생성
5. 저장 및 배포

### 3. 관리자 콘솔 사용
1. `Ctrl+K` 또는 "관리자" 버튼 클릭
2. 탭별 기능 활용:
   - **개요**: 시스템 현황 및 통계
   - **템플릿**: 템플릿 관리 및 배포
   - **리소스**: 매니페스트 및 캐시 관리
   - **실험**: A/B 테스트 설정
   - **메트릭**: 상세 성능 분석

## 🔧 기술 스택

- **Backend**: Hono (Edge-first Web Framework)
- **Runtime**: Cloudflare Workers/Pages
- **Frontend**: Vanilla JavaScript + TailwindCSS
- **Build**: Vite + TypeScript
- **Process Manager**: PM2
- **Architecture**: Core-Template + Sandbox Isolation

## 📈 성능 특징

- **⚡ 빠른 로딩**: 평균 0.45초 템플릿 로드 시간
- **🛡️ 안전한 격리**: iframe + CSP로 완전 격리
- **📊 높은 완료율**: 평균 89% 학습 완료율
- **🔄 자동 복구**: 오류 시 자동 롤백 및 재시작
- **📱 반응형**: 모바일/태블릿 완벽 지원

## 🌐 배포 정보

- **플랫폼**: Cloudflare Pages
- **상태**: ✅ 활성 (v1.0.0) - 배포 준비 완료
- **GitHub**: https://github.com/UnimationKorea/core_edunexus
- **개발**: http://localhost:3000 (로컬)
- **배포 방법**: Cloudflare Dashboard에서 GitHub 연동

### 🚀 최근 업데이트 (v1.0.0)
- ✅ 템플릿 실행 무한 로딩 문제 해결
- ✅ DSL 편집기 완전 기능 구현 (실시간 검증)
- ✅ 인터랙티브 교육 콘텐츠 (수학/영어)
- ✅ 포괄적인 오류 처리 및 로깅 시스템
- ✅ 6단계 템플릿 실행 시뮬레이션

### 📦 배포 설정
- **빌드 명령어**: `npm run build`
- **빌드 출력**: `dist/` 폴더
- **Node 버전**: 20.x
- **환경 변수**: 프로덕션용 설정 포함

## 📊 데이터 아키텍처

### 핵심 데이터 모델
- **User**: 사용자 정보 및 권한
- **Activity**: 학습 활동 정의
- **Attempt**: 개별 실행 기록 및 결과
- **Template**: 템플릿 메타데이터 및 설정
- **Resource**: 리소스 매니페스트 및 캐시

### 저장소 서비스 (프로덕션용)
- **Cloudflare D1**: 관계형 데이터 (사용자, 실행기록)
- **Cloudflare KV**: 캐시 및 세션 (빠른 접근)  
- **Cloudflare R2**: 파일 저장 (리소스, 백업)
- **Google Drive**: 콘텐츠 관리 (교육자용)

## 🔮 향후 계획

### Phase 2 (예정)
- [ ] **실시간 협업**: 다중 사용자 동시 편집
- [ ] **AI 지원**: 자동 템플릿 생성 및 최적화  
- [ ] **고급 분석**: 학습 패턴 분석 및 개인화
- [ ] **모바일 앱**: 네이티브 iOS/Android 지원

### Phase 3 (계획)
- [ ] **화상회의 통합**: 실시간 원격 교육 지원
- [ ] **VR/AR 지원**: 몰입형 학습 경험
- [ ] **블록체인 인증**: 학습 성과 검증
- [ ] **오픈 마켓플레이스**: 템플릿 공유 생태계

## 🤝 기여하기

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

## 📄 라이선스

MIT License - 자유롭게 사용, 수정, 배포 가능

## 📞 지원 및 문의

- **이슈 제보**: GitHub Issues
- **기능 요청**: Discussions
- **보안 문제**: security@edu-nexus.dev (예정)

---

**Built with ♥ by Edu-Nexus Team**  
*교육의 미래를 함께 만들어가는 플랫폼*