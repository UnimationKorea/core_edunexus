/**
 * Edu-Nexus Template DSL & Code Generator
 * JSON 스키마 기반 템플릿 자동 생성 시스템
 */

export interface TemplateDSL {
  meta: {
    name: string;
    version: string;
    description: string;
    author: string;
    category: 'quiz' | 'game' | 'interactive' | 'presentation' | 'assessment' | 'other';
    tags: string[];
    difficulty: 'beginner' | 'intermediate' | 'advanced';
  };

  config: {
    layout: LayoutConfig;
    theme: ThemeConfig;
    interactions: InteractionConfig[];
    scoring: ScoringConfig;
    resources: ResourceConfig[];
  };

  components: ComponentDefinition[];
  
  workflow: WorkflowDefinition;
  
  validation: ValidationRules;
}

export interface LayoutConfig {
  type: 'single-screen' | 'multi-step' | 'split-view' | 'modal-based';
  orientation: 'portrait' | 'landscape' | 'adaptive';
  responsive: boolean;
  containers: {
    header?: ContainerSpec;
    content: ContainerSpec;
    sidebar?: ContainerSpec;
    footer?: ContainerSpec;
    overlay?: ContainerSpec;
  };
}

export interface ContainerSpec {
  enabled: boolean;
  height?: string;
  width?: string;
  className?: string;
  style?: Record<string, string>;
}

export interface ThemeConfig {
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
  fontSize: {
    small: string;
    medium: string;
    large: string;
    xlarge: string;
  };
  borderRadius: string;
  shadows: boolean;
  animations: boolean;
  customCSS?: string;
}

export interface InteractionConfig {
  id: string;
  type: 'click' | 'drag' | 'input' | 'timer' | 'gesture' | 'voice';
  trigger: string; // CSS selector or component ID
  action: string;
  parameters?: Record<string, any>;
  feedback?: FeedbackConfig;
}

export interface FeedbackConfig {
  success?: {
    message?: string;
    sound?: string;
    animation?: string;
    duration?: number;
  };
  error?: {
    message?: string;
    sound?: string;
    animation?: string;
    duration?: number;
  };
  hint?: {
    message?: string;
    delay?: number;
  };
}

export interface ScoringConfig {
  enabled: boolean;
  maxScore: number;
  passingScore?: number;
  rubric: {
    [criteria: string]: {
      weight: number;
      maxPoints: number;
      description: string;
    };
  };
  autoGrade: boolean;
  showScore: 'immediate' | 'end' | 'never';
}

export interface ResourceConfig {
  id: string;
  type: 'image' | 'audio' | 'video' | 'text' | 'json' | 'font';
  source: string; // Resource ID in manifest
  preload: boolean;
  alt?: string;
  description?: string;
}

export interface ComponentDefinition {
  id: string;
  type: ComponentType;
  properties: Record<string, any>;
  children?: ComponentDefinition[];
  conditions?: ConditionRule[];
  events?: EventBinding[];
}

export type ComponentType = 
  | 'container' | 'text' | 'button' | 'image' | 'audio' | 'video'
  | 'input-text' | 'input-number' | 'select' | 'checkbox' | 'radio'
  | 'progress-bar' | 'timer' | 'score-display' | 'drag-drop'
  | 'multiple-choice' | 'fill-in-blank' | 'matching' | 'ordering'
  | 'drawing-canvas' | 'chart' | 'map' | 'timeline' | 'carousel';

export interface ConditionRule {
  when: string; // Expression like "score > 80" or "step === 'complete'"
  show?: boolean;
  hide?: boolean;
  enable?: boolean;
  disable?: boolean;
  addClass?: string;
  removeClass?: string;
  setProperty?: Record<string, any>;
}

export interface EventBinding {
  on: string; // Event name like 'click', 'change', 'complete'
  do: EventAction[];
}

export interface EventAction {
  type: 'emit-event' | 'set-property' | 'show-component' | 'hide-component' 
       | 'navigate-step' | 'play-sound' | 'show-feedback' | 'update-score'
       | 'validate-input' | 'save-data' | 'call-function';
  target?: string;
  parameters?: Record<string, any>;
}

export interface WorkflowDefinition {
  type: 'linear' | 'branching' | 'free-form';
  steps: WorkflowStep[];
  navigation: NavigationConfig;
}

export interface WorkflowStep {
  id: string;
  name: string;
  components: string[]; // Component IDs to show in this step
  conditions?: {
    entry?: string; // Condition to enter this step
    exit?: string;  // Condition to exit this step
  };
  nextStep?: string | ConditionalNext[];
  timeout?: number;
  autoAdvance?: boolean;
}

export interface ConditionalNext {
  condition: string;
  step: string;
}

export interface NavigationConfig {
  showProgress: boolean;
  allowBackward: boolean;
  showStepNumbers: boolean;
  confirmExit: boolean;
  saveProgress: boolean;
}

export interface ValidationRules {
  required: string[]; // Component IDs that are required
  custom: CustomValidation[];
}

export interface CustomValidation {
  id: string;
  expression: string; // JavaScript expression
  message: string;
  level: 'error' | 'warning' | 'info';
}

/**
 * Template Generator - DSL을 실제 코드로 변환
 */
export class TemplateGenerator {
  
  static generateTemplate(dsl: TemplateDSL): string {
    return `
/**
 * Generated Template: ${dsl.meta.name}
 * Version: ${dsl.meta.version}
 * Generated at: ${new Date().toISOString()}
 */

${this.generateImports()}

${this.generateThemeCSS(dsl.config.theme)}

${this.generateComponentClasses(dsl.components)}

${this.generateMainClass(dsl)}

// Export template contract
window.template = new ${this.getMainClassName(dsl.meta.name)}();
`;
  }

  private static generateImports(): string {
    return `
// Core dependencies (loaded via CDN or bundler)
// import { TemplateContract, TemplateContext, TemplateEvent } from '../sdk/types.js';
`;
  }

  private static generateThemeCSS(theme: ThemeConfig): string {
    return `
const THEME_CSS = \`
  :root {
    --primary-color: ${theme.primaryColor};
    --secondary-color: ${theme.secondaryColor};
    --background-color: ${theme.backgroundColor};
    --text-color: ${theme.textColor};
    --font-family: ${theme.fontFamily};
    --font-size-small: ${theme.fontSize.small};
    --font-size-medium: ${theme.fontSize.medium};
    --font-size-large: ${theme.fontSize.large};
    --font-size-xlarge: ${theme.fontSize.xlarge};
    --border-radius: ${theme.borderRadius};
  }

  .template-container {
    font-family: var(--font-family);
    background-color: var(--background-color);
    color: var(--text-color);
    min-height: 100vh;
    ${theme.animations ? 'transition: all 0.3s ease;' : ''}
  }

  .btn-primary {
    background-color: var(--primary-color);
    color: white;
    border: none;
    padding: 10px 20px;
    border-radius: var(--border-radius);
    font-size: var(--font-size-medium);
    cursor: pointer;
    ${theme.shadows ? 'box-shadow: 0 2px 4px rgba(0,0,0,0.1);' : ''}
    ${theme.animations ? 'transition: all 0.2s ease;' : ''}
  }

  .btn-primary:hover {
    opacity: 0.9;
    ${theme.shadows ? 'box-shadow: 0 4px 8px rgba(0,0,0,0.15);' : ''}
  }

  .card {
    background: white;
    border-radius: var(--border-radius);
    padding: 20px;
    ${theme.shadows ? 'box-shadow: 0 2px 8px rgba(0,0,0,0.1);' : 'border: 1px solid #e1e5e9;'}
    margin-bottom: 16px;
  }

  .text-small { font-size: var(--font-size-small); }
  .text-medium { font-size: var(--font-size-medium); }
  .text-large { font-size: var(--font-size-large); }
  .text-xlarge { font-size: var(--font-size-xlarge); }

  ${theme.animations ? `
  .fade-in {
    animation: fadeIn 0.3s ease-in;
  }

  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .slide-in {
    animation: slideIn 0.3s ease-out;
  }

  @keyframes slideIn {
    from { transform: translateX(-100%); }
    to { transform: translateX(0); }
  }
  ` : ''}

  ${theme.customCSS || ''}
\`;`;
  }

  private static generateComponentClasses(components: ComponentDefinition[]): string {
    return components.map(component => {
      return `
class Component_${component.id} {
  constructor(container, context, resources) {
    this.container = container;
    this.context = context;
    this.resources = resources;
    this.element = null;
    this.properties = ${JSON.stringify(component.properties, null, 2)};
    this.events = new Map();
    this.conditions = ${JSON.stringify(component.conditions || [], null, 2)};
  }

  render() {
    this.element = this.createElement();
    this.bindEvents();
    this.applyConditions();
    this.container.appendChild(this.element);
    return this.element;
  }

  createElement() {
    ${this.generateElementCreation(component)}
  }

  bindEvents() {
    ${this.generateEventBindings(component.events || [])}
  }

  applyConditions() {
    ${this.generateConditionLogic(component.conditions || [])}
  }

  updateProperty(key, value) {
    this.properties[key] = value;
    this.refresh();
  }

  refresh() {
    if (this.element && this.element.parentNode) {
      const parent = this.element.parentNode;
      this.element.remove();
      this.element = this.createElement();
      this.bindEvents();
      parent.appendChild(this.element);
    }
  }

  destroy() {
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
  }
}`;
    }).join('\n');
  }

  private static generateElementCreation(component: ComponentDefinition): string {
    switch (component.type) {
      case 'container':
        return `
    const div = document.createElement('div');
    div.id = '${component.id}';
    div.className = 'component-container ${component.properties.className || ''}';
    if (this.properties.style) {
      Object.assign(div.style, this.properties.style);
    }
    return div;`;

      case 'text':
        return `
    const element = document.createElement('${component.properties.tag || 'p'}');
    element.id = '${component.id}';
    element.className = 'component-text ${component.properties.className || ''}';
    element.textContent = this.properties.content || '';
    if (this.properties.html) {
      element.innerHTML = this.properties.content || '';
    }
    return element;`;

      case 'button':
        return `
    const button = document.createElement('button');
    button.id = '${component.id}';
    button.className = 'btn-primary component-button ${component.properties.className || ''}';
    button.textContent = this.properties.label || 'Button';
    button.disabled = this.properties.disabled || false;
    return button;`;

      case 'image':
        return `
    const img = document.createElement('img');
    img.id = '${component.id}';
    img.className = 'component-image ${component.properties.className || ''}';
    img.alt = this.properties.alt || '';
    
    // 리소스에서 이미지 URL 가져오기
    if (this.properties.resourceId) {
      this.resources.getUrl(this.properties.resourceId).then(url => {
        img.src = url;
      });
    } else if (this.properties.src) {
      img.src = this.properties.src;
    }
    
    return img;`;

      case 'input-text':
        return `
    const input = document.createElement('input');
    input.type = 'text';
    input.id = '${component.id}';
    input.className = 'component-input ${component.properties.className || ''}';
    input.placeholder = this.properties.placeholder || '';
    input.value = this.properties.value || '';
    input.required = this.properties.required || false;
    return input;`;

      case 'multiple-choice':
        return `
    const div = document.createElement('div');
    div.id = '${component.id}';
    div.className = 'component-multiple-choice ${component.properties.className || ''}';
    
    const question = document.createElement('div');
    question.className = 'question';
    question.textContent = this.properties.question || '';
    div.appendChild(question);
    
    const options = this.properties.options || [];
    options.forEach((option, index) => {
      const label = document.createElement('label');
      label.className = 'option';
      
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = '${component.id}_options';
      radio.value = option.value || index;
      
      const span = document.createElement('span');
      span.textContent = option.label || option;
      
      label.appendChild(radio);
      label.appendChild(span);
      div.appendChild(label);
    });
    
    return div;`;

      default:
        return `
    const div = document.createElement('div');
    div.id = '${component.id}';
    div.className = 'component-generic ${component.properties.className || ''}';
    div.textContent = 'Unsupported component type: ${component.type}';
    return div;`;
    }
  }

  private static generateEventBindings(events: EventBinding[]): string {
    return events.map(event => `
    if (this.element) {
      this.element.addEventListener('${event.on}', (e) => {
        ${event.do.map(action => this.generateEventAction(action)).join('\n        ')}
      });
    }`).join('\n');
  }

  private static generateEventAction(action: EventAction): string {
    switch (action.type) {
      case 'emit-event':
        return `
    if (window.templateEmitter) {
      window.templateEmitter({
        type: '${action.parameters?.eventType || 'custom'}',
        data: ${JSON.stringify(action.parameters || {})}
      });
    }`;

      case 'show-component':
        return `
    const targetElement = document.getElementById('${action.target}');
    if (targetElement) {
      targetElement.style.display = 'block';
    }`;

      case 'hide-component':
        return `
    const targetElement = document.getElementById('${action.target}');
    if (targetElement) {
      targetElement.style.display = 'none';
    }`;

      case 'update-score':
        return `
    if (window.templateEmitter) {
      window.templateEmitter({
        type: 'score',
        data: {
          score: ${action.parameters?.score || 0},
          maxScore: ${action.parameters?.maxScore || 100}
        }
      });
    }`;

      default:
        return `console.log('Unhandled event action: ${action.type}');`;
    }
  }

  private static generateConditionLogic(conditions: ConditionRule[]): string {
    if (conditions.length === 0) return '';

    return `
    // Condition evaluation logic
    ${conditions.map(condition => `
    try {
      if (${condition.when}) {
        ${condition.show ? 'this.element.style.display = "block";' : ''}
        ${condition.hide ? 'this.element.style.display = "none";' : ''}
        ${condition.enable ? 'this.element.disabled = false;' : ''}
        ${condition.disable ? 'this.element.disabled = true;' : ''}
        ${condition.addClass ? `this.element.classList.add('${condition.addClass}');` : ''}
        ${condition.removeClass ? `this.element.classList.remove('${condition.removeClass}');` : ''}
      }
    } catch (error) {
      console.warn('Condition evaluation error:', error);
    }`).join('\n')}`;
  }

  private static generateMainClass(dsl: TemplateDSL): string {
    const className = this.getMainClassName(dsl.meta.name);
    
    return `
class ${className} {
  constructor() {
    this.context = null;
    this.container = null;
    this.components = new Map();
    this.currentStep = 0;
    this.workflow = ${JSON.stringify(dsl.workflow, null, 2)};
    this.scoring = ${JSON.stringify(dsl.config.scoring, null, 2)};
    this.score = 0;
    this.emitEvent = null;
  }

  // Template Contract Implementation
  
  init(context) {
    this.context = context;
    
    // CSS 스타일 주입
    const style = document.createElement('style');
    style.textContent = THEME_CSS;
    document.head.appendChild(style);
    
    // 리소스 사전 로드
    this.preloadResources();
    
    console.log('Template initialized: ${dsl.meta.name}');
  }

  render(container, data = {}) {
    this.container = container;
    this.container.className = 'template-container';
    
    // 레이아웃 구조 생성
    this.setupLayout();
    
    // 컴포넌트 렌더링
    this.renderComponents();
    
    // 워크플로 시작
    this.startWorkflow();
    
    console.log('Template rendered');
  }

  onEvent(event, emit) {
    this.emitEvent = emit;
    
    // 글로벌 이벤트 에미터 설정
    window.templateEmitter = emit;
    
    switch (event.type) {
      case 'next-step':
        this.nextStep();
        break;
      case 'prev-step':
        this.prevStep();
        break;
      case 'submit':
        this.submit();
        break;
      case 'reset':
        this.reset();
        break;
      default:
        console.log('Unhandled event:', event);
    }
  }

  dispose() {
    // 컴포넌트 정리
    this.components.forEach(component => {
      if (component.destroy) {
        component.destroy();
      }
    });
    
    // 이벤트 리스너 제거
    if (this.container) {
      this.container.innerHTML = '';
    }
    
    // 글로벌 변수 정리
    delete window.templateEmitter;
    
    console.log('Template disposed');
  }

  // Internal Methods
  
  setupLayout() {
    const layout = ${JSON.stringify(dsl.config.layout, null, 2)};
    
    if (layout.containers.header?.enabled) {
      const header = document.createElement('div');
      header.className = 'template-header';
      header.id = 'template-header';
      this.container.appendChild(header);
    }
    
    const content = document.createElement('div');
    content.className = 'template-content';
    content.id = 'template-content';
    this.container.appendChild(content);
    
    if (layout.containers.sidebar?.enabled) {
      const sidebar = document.createElement('div');
      sidebar.className = 'template-sidebar';
      sidebar.id = 'template-sidebar';
      this.container.appendChild(sidebar);
    }
    
    if (layout.containers.footer?.enabled) {
      const footer = document.createElement('div');
      footer.className = 'template-footer';
      footer.id = 'template-footer';
      this.container.appendChild(footer);
    }
  }

  renderComponents() {
    const components = ${JSON.stringify(dsl.components.map(c => c.id), null, 2)};
    
    components.forEach(componentId => {
      const ComponentClass = window['Component_' + componentId];
      if (ComponentClass) {
        const container = document.getElementById('template-content');
        const component = new ComponentClass(container, this.context, this.context.resources);
        component.render();
        this.components.set(componentId, component);
      }
    });
  }

  startWorkflow() {
    if (this.workflow.steps.length > 0) {
      this.showStep(0);
    }
  }

  showStep(stepIndex) {
    const step = this.workflow.steps[stepIndex];
    if (!step) return;
    
    this.currentStep = stepIndex;
    
    // 모든 컴포넌트 숨기기
    this.components.forEach(component => {
      if (component.element) {
        component.element.style.display = 'none';
      }
    });
    
    // 현재 스텝의 컴포넌트만 보이기
    step.components.forEach(componentId => {
      const component = this.components.get(componentId);
      if (component && component.element) {
        component.element.style.display = 'block';
      }
    });
    
    // 자동 진행 설정
    if (step.autoAdvance && step.timeout) {
      setTimeout(() => {
        this.nextStep();
      }, step.timeout);
    }
  }

  nextStep() {
    if (this.currentStep < this.workflow.steps.length - 1) {
      this.showStep(this.currentStep + 1);
    } else {
      this.complete();
    }
  }

  prevStep() {
    if (this.workflow.navigation.allowBackward && this.currentStep > 0) {
      this.showStep(this.currentStep - 1);
    }
  }

  submit() {
    // 답안 수집 및 채점
    const answers = this.collectAnswers();
    const score = this.calculateScore(answers);
    
    this.emitEvent({
      type: 'complete',
      data: {
        success: true,
        finalScore: score,
        answers: answers,
        summary: {
          totalQuestions: this.getTotalQuestions(),
          correctAnswers: this.getCorrectAnswers(answers),
          timeSpent: this.getTimeSpent()
        }
      }
    });
  }

  reset() {
    this.score = 0;
    this.currentStep = 0;
    this.startWorkflow();
  }

  complete() {
    this.emitEvent({
      type: 'complete',
      data: {
        success: true,
        finalScore: this.score
      }
    });
  }

  preloadResources() {
    const resources = ${JSON.stringify(dsl.config.resources.filter(r => r.preload), null, 2)};
    
    resources.forEach(async (resource) => {
      try {
        switch (resource.type) {
          case 'image':
            await this.context.resources.loadImage(resource.source);
            break;
          case 'audio':
            await this.context.resources.loadAudio(resource.source);
            break;
          case 'text':
            await this.context.resources.loadText(resource.source);
            break;
          case 'json':
            await this.context.resources.loadJson(resource.source);
            break;
        }
      } catch (error) {
        console.warn('Failed to preload resource:', resource.id, error);
      }
    });
  }

  collectAnswers() {
    const answers = {};
    
    // 각 컴포넌트에서 답안 수집
    this.components.forEach((component, id) => {
      if (component.element) {
        const element = component.element;
        
        // 입력 필드
        if (element.tagName === 'INPUT') {
          answers[id] = element.value;
        }
        
        // 객관식
        const radios = element.querySelectorAll('input[type="radio"]:checked');
        if (radios.length > 0) {
          answers[id] = radios[0].value;
        }
        
        // 체크박스
        const checkboxes = element.querySelectorAll('input[type="checkbox"]:checked');
        if (checkboxes.length > 0) {
          answers[id] = Array.from(checkboxes).map(cb => cb.value);
        }
      }
    });
    
    return answers;
  }

  calculateScore(answers) {
    if (!this.scoring.enabled) return 0;
    
    // 간단한 채점 로직 (실제로는 더 복잡할 수 있음)
    let score = 0;
    let totalQuestions = 0;
    
    Object.entries(answers).forEach(([componentId, answer]) => {
      const component = this.components.get(componentId);
      if (component && component.properties.correctAnswer !== undefined) {
        totalQuestions++;
        if (answer === component.properties.correctAnswer) {
          score += this.scoring.maxScore / totalQuestions;
        }
      }
    });
    
    this.score = Math.round(score);
    return this.score;
  }

  getTotalQuestions() {
    let count = 0;
    this.components.forEach(component => {
      if (component.properties.correctAnswer !== undefined) {
        count++;
      }
    });
    return count;
  }

  getCorrectAnswers(answers) {
    let count = 0;
    Object.entries(answers).forEach(([componentId, answer]) => {
      const component = this.components.get(componentId);
      if (component && component.properties.correctAnswer === answer) {
        count++;
      }
    });
    return count;
  }

  getTimeSpent() {
    // 실제 구현에서는 시작 시간부터의 경과 시간 계산
    return Date.now() - (this.startTime || Date.now());
  }
}`;
  }

  private static getMainClassName(templateName: string): string {
    return templateName.replace(/[^a-zA-Z0-9]/g, '') + 'Template';
  }

  /**
   * 샘플 DSL 생성
   */
  static generateSampleDSL(): TemplateDSL {
    return {
      meta: {
        name: "수학 연산 퀴즈",
        version: "1.0.0",
        description: "기본적인 수학 연산을 연습하는 인터랙티브 퀴즈",
        author: "Edu-Nexus",
        category: "quiz",
        tags: ["math", "arithmetic", "quiz", "elementary"],
        difficulty: "beginner"
      },

      config: {
        layout: {
          type: "single-screen",
          orientation: "adaptive",
          responsive: true,
          containers: {
            header: { enabled: true, height: "60px" },
            content: { enabled: true },
            footer: { enabled: true, height: "50px" }
          }
        },

        theme: {
          primaryColor: "#007bff",
          secondaryColor: "#6c757d",
          backgroundColor: "#f8f9fa",
          textColor: "#333333",
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          fontSize: {
            small: "12px",
            medium: "14px",
            large: "18px",
            xlarge: "24px"
          },
          borderRadius: "6px",
          shadows: true,
          animations: true
        },

        interactions: [
          {
            id: "answer-submit",
            type: "click",
            trigger: "#submit-btn",
            action: "submit-answer",
            feedback: {
              success: {
                message: "정답입니다!",
                sound: "success-sound",
                animation: "bounce",
                duration: 2000
              },
              error: {
                message: "틀렸습니다. 다시 시도해보세요.",
                sound: "error-sound",
                animation: "shake",
                duration: 3000
              }
            }
          }
        ],

        scoring: {
          enabled: true,
          maxScore: 100,
          passingScore: 70,
          rubric: {
            correctness: {
              weight: 0.8,
              maxPoints: 80,
              description: "정답의 정확성"
            },
            speed: {
              weight: 0.2,
              maxPoints: 20,
              description: "답변 속도"
            }
          },
          autoGrade: true,
          showScore: "immediate"
        },

        resources: [
          {
            id: "success-sound",
            type: "audio",
            source: "audio/success.mp3",
            preload: true
          },
          {
            id: "error-sound",
            type: "audio",
            source: "audio/error.mp3",
            preload: true
          }
        ]
      },

      components: [
        {
          id: "question-title",
          type: "text",
          properties: {
            tag: "h2",
            content: "다음 계산의 결과는?",
            className: "question-title text-large"
          }
        },
        {
          id: "math-question",
          type: "text",
          properties: {
            tag: "div",
            content: "15 + 23 = ?",
            className: "math-expression text-xlarge"
          }
        },
        {
          id: "answer-choices",
          type: "multiple-choice",
          properties: {
            question: "정답을 선택하세요:",
            options: [
              { label: "35", value: "35" },
              { label: "38", value: "38" },
              { label: "40", value: "40" },
              { label: "42", value: "42" }
            ],
            correctAnswer: "38"
          },
          events: [
            {
              on: "change",
              do: [
                {
                  type: "emit-event",
                  parameters: {
                    eventType: "answer-selected"
                  }
                }
              ]
            }
          ]
        },
        {
          id: "submit-btn",
          type: "button",
          properties: {
            label: "답안 제출",
            className: "submit-button"
          },
          events: [
            {
              on: "click",
              do: [
                {
                  type: "emit-event",
                  parameters: {
                    eventType: "submit"
                  }
                }
              ]
            }
          ]
        },
        {
          id: "score-display",
          type: "text",
          properties: {
            tag: "div",
            content: "점수: 0",
            className: "score-display text-medium"
          }
        }
      ],

      workflow: {
        type: "linear",
        steps: [
          {
            id: "question-step",
            name: "문제 풀이",
            components: ["question-title", "math-question", "answer-choices", "submit-btn"],
            nextStep: "result-step"
          },
          {
            id: "result-step",
            name: "결과 확인",
            components: ["score-display"],
            autoAdvance: false
          }
        ],
        navigation: {
          showProgress: true,
          allowBackward: false,
          showStepNumbers: false,
          confirmExit: true,
          saveProgress: true
        }
      },

      validation: {
        required: ["answer-choices"],
        custom: [
          {
            id: "answer-selected",
            expression: "document.querySelector('input[name=\"answer-choices_options\"]:checked') !== null",
            message: "답을 선택해주세요.",
            level: "error"
          }
        ]
      }
    };
  }

  /**
   * DSL 유효성 검증
   */
  static validateDSL(dsl: any): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // 메타데이터 검증
    if (!dsl.meta || !dsl.meta.name || !dsl.meta.version) {
      errors.push("Meta information is required (name, version)");
    }

    // 컴포넌트 검증
    if (!dsl.components || !Array.isArray(dsl.components)) {
      errors.push("Components array is required");
    }

    // 워크플로 검증
    if (!dsl.workflow || !dsl.workflow.steps || !Array.isArray(dsl.workflow.steps)) {
      errors.push("Workflow with steps is required");
    }

    // 컴포넌트 ID 중복 검사
    if (dsl.components) {
      const ids = dsl.components.map((c: any) => c.id);
      const duplicates = ids.filter((id: string, index: number) => ids.indexOf(id) !== index);
      if (duplicates.length > 0) {
        errors.push(`Duplicate component IDs: ${duplicates.join(", ")}`);
      }
    }

    // 워크플로 - 컴포넌트 참조 검증
    if (dsl.workflow && dsl.components) {
      const componentIds = dsl.components.map((c: any) => c.id);
      dsl.workflow.steps?.forEach((step: any, index: number) => {
        const invalidRefs = step.components?.filter((id: string) => !componentIds.includes(id)) || [];
        if (invalidRefs.length > 0) {
          errors.push(`Step ${index} references invalid components: ${invalidRefs.join(", ")}`);
        }
      });
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}