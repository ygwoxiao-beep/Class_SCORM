import { useEffect, useRef, useState } from 'react'
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  BookOpen,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  FileArchive,
  FileText,
  Folder,
  Layers,
  Link,
  Menu,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  QrCode,
  Search,
  Settings,
  Share2,
  Sparkles,
  Trash2,
  Users,
  WandSparkles,
  X,
} from 'lucide-react'
import './App.css'

type Screen = 'course' | 'creator' | 'detail'
type CreatorStep = 'choose' | 'cloud' | 'online' | 'ready'
type BuiltinAgentId = 'general' | 'math' | 'language' | 'learning'
type BoardTabId = 'ranking' | 'accuracy'

const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

interface PublishedActivity {
  id: string
  name: string
  publishedAt: number
}

function describePublishedActivity(activity: PublishedActivity) {
  const date = new Date(activity.publishedAt)
  const month = date.getMonth() + 1
  const day = date.getDate()
  const weekday = weekdays[date.getDay()] ?? '周一'
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return {
    title: `${month}月${String(day).padStart(2, '0')}日 (${weekday}) ${activity.name}`,
    detail: `进行中　${month}月${day}日 ${weekday} ${hours}:${minutes} 开始　李老师　已参与 0/40`,
  }
}

const DEMO_WIDTH = 1356
const DEMO_HEIGHT = 756

function useDemoScale(pageWidth: number) {
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const fit = () => {
      const width = window.innerWidth || pageWidth
      const height = window.innerHeight || DEMO_HEIGHT
      const next = Math.min(1, width / pageWidth, height / DEMO_HEIGHT)
      setScale(next > 0 ? next : 1)
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [pageWidth])

  return scale
}

const activityAgents = [
  { id: 'general', name: '通用智能体' },
  { id: 'math', name: '数理诊断' },
  { id: 'language', name: '语言诊断' },
  { id: 'learning', name: '学情诊断' },
] as const satisfies readonly { id: BuiltinAgentId; name: string }[]

const BUILDER_PANEL_WIDTH = 400

const PRESET_PAGE_PROMPT = '帮我做一个数据看板，我想在顶部提供两个tab入口：分别是学生排名和试题正确率可视化表'

interface BoardTab {
  id: BoardTabId
  label: string
}

interface GeneratedPage {
  title: string
  tabs: BoardTab[]
}

interface CustomAgent {
  id: string
  name: string
  page: GeneratedPage
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
}

function uniqueAgentName(base: string, taken: readonly string[]) {
  if (!taken.includes(base)) return base
  let index = 2
  while (taken.includes(`${base} ${index}`)) index += 1
  return `${base} ${index}`
}

function buildPageFromPrompt(prompt: string):
  | { ok: true; name: string; page: GeneratedPage }
  | { ok: false; clarify: string } {
  const wantsRank = /排名/.test(prompt)
  const wantsAccuracy = /正确率|试题/.test(prompt)
  if (!wantsRank && !wantsAccuracy) {
    return {
      ok: false,
      clarify: '可以说得再具体一点。例如：顶部两个 Tab，分别是学生排名和试题正确率可视化表。',
    }
  }
  const tabs: BoardTab[] = []
  if (wantsRank) tabs.push({ id: 'ranking', label: '学生排名' })
  if (wantsAccuracy) tabs.push({ id: 'accuracy', label: '试题正确率可视化表' })
  const name = wantsRank && wantsAccuracy ? '数据看板' : wantsRank ? '学生排名' : '试题正确率'
  return { ok: true, name, page: { title: name, tabs } }
}

function describeGeneratedPage(name: string, page: GeneratedPage, updated: boolean) {
  const labels = page.tabs.map((tab) => tab.label).join('、')
  const action = updated ? '已更新' : '已生成'
  return `${action}「${name}」。顶部入口：${labels}。左侧页面已可以直接切换查看。`
}

const cloudFiles = [
  { name: '新建ClassIn板书_20260727_183630.edb', size: '4KB', date: '07月27日 18:36' },
  { name: '亡羊补牢-Bloom版本.edx', size: '1KB', date: '06月30日 19:43' },
  { name: '快人一步-单文件静态版.html', size: '58KB', date: '06月29日 16:07' },
  { name: '6.22大小屏进展汇报.edu', size: '1KB', date: '06月22日 16:07' },
]

function App() {
  const [screen, setScreen] = useState<Screen>('course')
  const [newDialogOpen, setNewDialogOpen] = useState(false)
  const [creatorStep, setCreatorStep] = useState<CreatorStep>('choose')
  const [activityName, setActivityName] = useState('初中物理《牛顿第三定律与动量守恒》')
  const [selectedCloudFile, setSelectedCloudFile] = useState(0)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [publishedActivities, setPublishedActivities] = useState<PublishedActivity[]>([])
  const [publishSuccessOpen, setPublishSuccessOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [detailExtended, setDetailExtended] = useState(false)
  const pageWidth = screen === 'detail' && detailExtended ? DEMO_WIDTH + BUILDER_PANEL_WIDTH : DEMO_WIDTH
  const scale = useDemoScale(pageWidth)

  const showToast = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2600)
  }

  const enterCreator = () => {
    setNewDialogOpen(false)
    setCreatorStep('choose')
    setScreen('creator')
  }

  const completeCreation = (name?: string) => {
    if (name) setActivityName(name.replace(/\.(zip|edb|edx|html)$/i, ''))
    setCreatorStep('ready')
    showToast('课件已生成，可继续预览、编辑和设置')
  }

  return (
    <div className="demo-viewport">
    <div className="demo-stage" style={{ width: pageWidth * scale, height: DEMO_HEIGHT * scale }}>
    <main className="app-shell" style={{ width: pageWidth, height: DEMO_HEIGHT, transform: `scale(${scale})` }}>
      {screen === 'course' && (
        <CoursePage
          activities={publishedActivities}
          onNew={() => {
            setPublishSuccessOpen(false)
            setNewDialogOpen(true)
          }}
          onOpenActivity={() => {
            setPublishSuccessOpen(false)
            setScreen('detail')
          }}
        />
      )}
      {screen === 'creator' && (
        <CreatorPage
          step={creatorStep}
          activityName={activityName}
          onBack={() => {
            if (creatorStep === 'choose') setScreen('course')
            else setCreatorStep('choose')
          }}
          onMode={(mode) => {
            if (mode === 'cloud') setCreatorStep('cloud')
            if (mode === 'online') setCreatorStep('online')
          }}
          onPreview={() => setPreviewOpen(true)}
          onRemove={() => setCreatorStep('choose')}
          onNameChange={setActivityName}
          onPublish={() => {
            const name = activityName.trim() || '未命名活动'
            setPublishedActivities((items) => [
              { id: `${Date.now()}-${items.length}`, name, publishedAt: Date.now() },
              ...items,
            ])
            setPreviewOpen(false)
            setCreatorStep('choose')
            setScreen('course')
            setPublishSuccessOpen(true)
          }}
        />
      )}
      {screen === 'detail' && <DetailPage onBack={() => setScreen('course')} onExtend={setDetailExtended} />}

      {newDialogOpen && <NewActivityDialog onClose={() => setNewDialogOpen(false)} onSelect={enterCreator} />}
      {creatorStep === 'cloud' && (
        <CloudPicker
          selected={selectedCloudFile}
          onSelect={setSelectedCloudFile}
          onClose={() => setCreatorStep('choose')}
          onImport={() => completeCreation(cloudFiles[selectedCloudFile].name)}
        />
      )}
      {creatorStep === 'online' && (
        <OnlineMaker onClose={() => setCreatorStep('choose')} onGenerate={() => completeCreation()} />
      )}
      {previewOpen && <PreviewDialog onClose={() => setPreviewOpen(false)} />}
      {publishSuccessOpen && screen === 'course' && (
        <PublishSuccessDialog onClose={() => setPublishSuccessOpen(false)} onNotify={showToast} />
      )}
      {toast && <div className="toast"><Check size={16} />{toast}</div>}

      <input
        ref={fileInputRef}
        className="visually-hidden"
        type="file"
        accept=".zip,.scorm"
        aria-label="上传 SCORM 文件"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) completeCreation(file.name)
        }}
      />
    </main>
    </div>
    </div>
  )
}

function ActivityRow({
  title,
  tag,
  detail,
  created,
  onOpen,
}: {
  title: string
  tag: string
  detail: string
  created?: boolean
  onOpen?: () => void
}) {
  return (
    <article
      className={created ? 'activity-row is-created' : 'activity-row'}
      role={onOpen ? 'button' : undefined}
      tabIndex={onOpen ? 0 : undefined}
      onClick={onOpen}
      onKeyDown={onOpen ? (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onOpen()
        }
      } : undefined}
    >
      <Activity size={18} />
      <div>
        <strong>{title}</strong>
        <span><b>{tag}</b> {detail}</span>
      </div>
    </article>
  )
}

function CoursePage({
  onNew,
  activities,
  onOpenActivity,
}: {
  onNew: () => void
  activities: PublishedActivity[]
  onOpenActivity: (activity: PublishedActivity) => void
}) {
  return (
    <section className="course-window">
      <header className="mac-toolbar">
        <div className="traffic-lights"><i /><i /><i /></div>
        <button className="text-button"><ArrowLeft size={16} /> 返回主页</button>
        <Search size={18} className="toolbar-search" />
        <div className="toolbar-pill">暂无课堂活动</div>
        <CircleHelp size={18} />
        <div className="toolbar-spacer" />
        <Share2 size={18} />
        <Menu size={18} />
      </header>
      <div className="course-layout">
        <aside className="course-sidebar">
          <div className="class-title">
            <div className="school-thumb">R</div>
            <div><strong>人大附2023级(3)班</strong><span>人民大学附属中学</span></div>
            <ChevronDown size={16} />
          </div>
          <NavSection title="课程" actions>
            <span>教辅：华师大一课一练</span>
            <span>拓展：海淀名师精课</span>
            <span>教育研究方案</span>
            <span className="active">新课程</span>
          </NavSection>
          <NavSection title="共创" actions>
            <span>🎄 语文学习小组</span>
            <span>　演讲与辩论艺术</span>
            <span>　古代文学经典与文化价值</span>
            <span>🎓 数学学习小组</span>
            <span>　回收站</span>
          </NavSection>
          <NavSection title="AI 应用" actions>
            <span>🔵 AI 助教</span>
            <span>🟣 AI 学术</span>
            <span>🟠 AI 学研</span>
            <span>🟢 AI 知识库</span>
          </NavSection>
        </aside>
        <section className="course-main">
          <div className="course-banner"><span /></div>
          <div className="course-heading">
            <div><h1>新课程</h1><div className="segmented"><button className="selected">全部</button><button>只看课堂</button></div></div>
            <div className="course-actions">
              <ArrowDown size={18} /><Settings size={18} /><Bot size={18} /><MoreHorizontal size={18} />
              <button className="dark-button" onClick={onNew}><Plus size={16} />新建</button>
            </div>
          </div>
          <div className="activity-list">
            {activities.map((activity) => {
              const view = describePublishedActivity(activity)
              return (
                <ActivityRow
                  key={activity.id}
                  title={view.title}
                  tag="智能活动"
                  detail={view.detail}
                  created
                  onOpen={() => onOpenActivity(activity)}
                />
              )
            })}
            <ActivityRow
              title="11月03日 (周一) 英语任务"
              tag="跟读"
              detail="进行中　7月15日 周二 17:35 开始　李老师　已参与 0/40"
            />
          </div>
        </section>
        <aside className="right-rail">
          <h3>成员 <ChevronRight size={16} /></h3>
          <div className="avatar">王</div>
          <h3>公告 <span>去创建 ›</span></h3>
          <h3>聊天 <ChevronRight size={16} /></h3>
          <h3>近期待办 <span>↗</span></h3>
          <div className="empty-state">暂无待办事项</div>
        </aside>
      </div>
    </section>
  )
}

function NavSection({ title, actions, children }: { title: string; actions?: boolean; children: React.ReactNode }) {
  return (
    <div className="nav-section">
      <div className="nav-title"><span>{title}</span>{actions && <span><Settings size={14} /><Plus size={15} /></span>}</div>
      <div className="nav-items">{children}</div>
    </div>
  )
}

function NewActivityDialog({ onClose, onSelect }: { onClose: () => void; onSelect: () => void }) {
  const activityTypes = [
    ['课堂', BookOpen], ['作业', FileText], ['训练', Activity], ['录播课', Play],
    ['学习资料', Folder], ['答题卡', FileText], ['讨论', Users], ['打卡', Check],
    ['(开放接口)SCORM', FileArchive], ['精准练习', Bot], ['分层练习', Layers],
  ] as const
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="发布活动">
      <section className="activity-dialog">
        <div className="dialog-title"><strong>发布活动</strong><span className="subject-pill">英语学科⌄</span><button aria-label="关闭发布活动" onClick={onClose}><X size={18} /></button></div>
        <p className="section-label">通用活动</p>
        <div className="featured-types">
          <article><div className="type-icon green"><BookOpen /></div><strong>课堂</strong><span>多模式实时师生互动授课，AI 赋能课堂分析与智能章节总结</span></article>
          <article><div className="type-icon cyan"><FileText /></div><strong>作业</strong><span>支持图片、语音、视频多格式作业提交，AI 智能自动批改</span></article>
        </div>
        <div className="type-grid">
          {activityTypes.slice(2).map(([label, Icon]) => (
            <button key={label} className={label === '精准练习' ? 'smart-type' : ''} onClick={label === '精准练习' || label === '分层练习' ? onSelect : undefined}>
              <Icon size={24} /><span>{label}</span>{label === '精准练习' && <em>推荐</em>}
            </button>
          ))}
        </div> 
        <p className="section-label lower-label">英语 AI 智能教学</p>
        <div className="type-grid compact">
          {['依据教材AI批量添加', '跟读(AI口语卡)', '听写', '背诵'].map((item) => <button key={item}><WandSparkles size={22} /><span>{item}</span></button>)}
        </div>
      </section>
    </div>
  )
}

interface CreatorPageProps {
  step: CreatorStep
  activityName: string
  onBack: () => void
  onMode: (mode: 'cloud' | 'online') => void
  onPreview: () => void
  onRemove: () => void
  onNameChange: (value: string) => void
  onPublish: () => void
}

function CloudPickArt() {
  return (
    <svg className="source-art" viewBox="0 0 280 180" aria-hidden="true">
      <defs>
        <linearGradient id="cloud-body" x1="70" y1="40" x2="210" y2="150" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#9ad4ff" />
          <stop offset="0.42" stopColor="#3b90ff" />
          <stop offset="1" stopColor="#1a6cf2" />
        </linearGradient>
        <linearGradient id="folder-face" x1="108" y1="78" x2="176" y2="148" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#e6eef7" />
        </linearGradient>
      </defs>
      <ellipse cx="140" cy="158" rx="72" ry="8" fill="#d7e6f8" />
      <g transform="translate(176 28) rotate(10)">
        <rect width="58" height="74" rx="7" fill="#f8fafc" stroke="#d3e1f0" />
        <rect x="10" y="16" width="24" height="4" rx="2" fill="#d3e0ee" />
        <rect x="10" y="26" width="36" height="3.5" rx="1.7" fill="#e3ebf4" />
        <rect x="10" y="35" width="20" height="3.5" rx="1.7" fill="#e3ebf4" />
      </g>
      <g transform="translate(196 48) rotate(18)">
        <rect width="48" height="62" rx="7" fill="#fff" stroke="#e1eaf4" />
        <rect x="8" y="14" width="20" height="3.5" rx="1.7" fill="#d7e2ee" />
        <rect x="8" y="23" width="30" height="3.5" rx="1.7" fill="#e6eef6" />
      </g>
      <ellipse cx="132" cy="98" rx="96" ry="34" fill="none" stroke="#c5daf6" strokeWidth="3.2" />
      <ellipse cx="96" cy="112" rx="32" ry="24" fill="#4aa6ff" />
      <ellipse cx="176" cy="86" rx="40" ry="30" fill="url(#cloud-body)" />
      <ellipse cx="132" cy="100" rx="48" ry="36" fill="url(#cloud-body)" />
      <rect x="88" y="100" width="100" height="40" rx="20" fill="url(#cloud-body)" />
      <ellipse cx="118" cy="92" rx="22" ry="12" fill="#fff" opacity="0.28" />
      <path d="M112 96h22l7 8h40a9 9 0 0 1 9 9v30a9 9 0 0 1-9 9h-76a9 9 0 0 1-9-9v-38a9 9 0 0 1 9-9h7z" fill="url(#folder-face)" />
      <path d="M112 96h20a7 7 0 0 1 7 7v5h-34v-3a9 9 0 0 1 7-9z" fill="#f3f7fb" />
      <path d="M58 48l4 8.4 8.6 3.6-8.6 4L58 73l-4-9-8.6-4 8.6-3.6z" fill="#79b4ff" />
      <path d="M74 30l2 4.2 4.4 1.8-4.4 2L74 42.2 72 38l-4.4-2 4.4-1.8z" fill="#c5e0ff" />
    </svg>
  )
}

function OnlineMakeArt() {
  return (
    <svg className="source-art" viewBox="0 0 280 180" aria-hidden="true">
      <ellipse cx="92" cy="108" rx="70" ry="46" fill="#dff6e8" />
      <ellipse cx="188" cy="78" rx="52" ry="36" fill="#e7f8ee" />
      <path d="M58 132h164c6 0 8 4 6 8H54c-2-4 0-8 4-8z" fill="#d5dde7" />
      <rect x="118" y="128" width="44" height="6" rx="2" fill="#c3ccd8" />
      <rect x="72" y="36" width="136" height="96" rx="12" fill="#243044" />
      <rect x="82" y="46" width="116" height="76" rx="5" fill="#f8fafc" />
      <rect x="94" y="58" width="40" height="30" rx="4" fill="#dbeafe" />
      <circle cx="106" cy="68" r="4" fill="#60a5fa" />
      <path d="M94 84l11-10 8 7 6-5 15 12H94z" fill="#3b82f6" />
      <rect x="144" y="60" width="42" height="6" rx="3" fill="#e5e7eb" />
      <rect x="144" y="74" width="34" height="6" rx="3" fill="#e5e7eb" />
      <rect x="144" y="88" width="24" height="6" rx="3" fill="#e5e7eb" />
      <path d="M196 70v26l7-7 9 13 5-3.5-9-13h11z" fill="#16a34a" />
      <circle cx="214" cy="118" r="20" fill="#1ec86a" />
      <path d="M214 109v18M205 118h18" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  )
}

function PerkIcon({ kind }: { kind: 'grid' | 'image' | 'chart' }) {
  if (kind === 'grid') {
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <rect x="1" y="1" width="5" height="5" rx="1.2" fill="currentColor" />
        <rect x="8" y="1" width="5" height="5" rx="1.2" fill="currentColor" />
        <rect x="1" y="8" width="5" height="5" rx="1.2" fill="currentColor" />
        <rect x="8" y="8" width="5" height="5" rx="1.2" fill="currentColor" />
      </svg>
    )
  }
  if (kind === 'image') {
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <rect x="1" y="2" width="12" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <circle cx="5" cy="6" r="1.2" fill="currentColor" />
        <path d="M2.2 10.2 5.2 7.4l2 1.8 1.6-1.4L11.8 11" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    )
  }
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M2 11.5V8.2M6 11.5V4.8M10 11.5V2.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function CreatorPage(props: CreatorPageProps) {
  const ready = props.step === 'ready'
  const [guideOpen, setGuideOpen] = useState(false)
  return (
    <section className="creator-window">
      <header className="creator-header">
        <button onClick={props.onBack}><ArrowLeft size={18} /></button>
        <strong>新建活动</strong>
        <div className="window-controls"><span>—</span><span>□</span><span>×</span></div>
      </header>
      <div className="creator-content">
        <div className={`creator-stage${ready ? ' is-ready' : ''}`}>
          {!ready ? (
            <div className="source-picker">
              <h2>选择一种方式，快速创建学习活动</h2>
              <div className="source-grid">
                <article className="source-card cloud">
                  <CloudPickArt />
                  <h3>从云盘选择课件</h3>
                  <p>快速选用已有课件</p>
                  <button type="button" onClick={() => props.onMode('cloud')}>
                    <Folder size={16} />
                    打开 ClassIn 云盘
                    <ChevronRight size={16} />
                  </button>
                </article>
                <article className="source-card online">
                  <span className="source-badge"><Pencil size={12} />灵活创作</span>
                  <OnlineMakeArt />
                  <h3>在线制作</h3>
                  <p>使用丰富模板，轻松创建互动活动</p>
                  <button type="button" onClick={() => props.onMode('online')}>
                    <Sparkles size={15} />
                    新建任务
                    <ChevronRight size={16} />
                  </button>
                  <div className="source-perks">
                    <span><PerkIcon kind="grid" />多种题型</span>
                    <i />
                    <span><PerkIcon kind="image" />精美模板</span>
                    <i />
                    <span><PerkIcon kind="chart" />即时反馈</span>
                  </div>
                </article>
              </div>
            </div>
          ) : (
            <div className="ready-card">
              <div className="cover-preview"><span>16 页</span></div>
              <div className="course-info">
                <div className="course-title-row">
                  <input value={props.activityName} onChange={(event) => props.onNameChange(event.target.value)} aria-label="活动名称" />
                  <div className="generated-badge"><Check size={13} /> 已生成 · 可编辑</div>
                  <button aria-label="编辑活动名称" onClick={() => document.querySelector<HTMLInputElement>('[aria-label="活动名称"]')?.focus()}><Pencil size={19} /></button>
                </div>
                <div className="course-meta">·　14.8 MB　·　<b>3 道互动试题</b></div>
                <div className="course-divider" />
                <div className="course-actions">
                  <button className="preview-button" onClick={props.onPreview}><Play size={16} fill="currentColor" />预览</button>
                  <button type="button" className="ready-remove" aria-label="删除活动" onClick={props.onRemove}>
                    <Trash2 size={14} strokeWidth={1.75} />
                    删除
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        <ActivitySettings />
      </div>
      <footer className="creator-footer">
        <button className="draft-button"><FileArchive size={17} />存草稿</button>
        <button className="publish-button" onClick={() => (ready ? props.onPublish() : setGuideOpen(true))}>发布</button>
      </footer>
      {guideOpen && <AddActivityGuide onClose={() => setGuideOpen(false)} />}
    </section>
  )
}

function ClassCover() {
  return (
    <svg className="publish-class-cover" viewBox="0 0 36 36" aria-hidden="true">
      <defs>
        <clipPath id="publish-class-cover-clip">
          <rect width="36" height="36" rx="7" />
        </clipPath>
      </defs>
      <g clipPath="url(#publish-class-cover-clip)">
        <rect width="36" height="36" fill="#c9dced" />
        <rect x="0" y="9" width="20" height="27" fill="#f4f0e8" />
        <rect x="3" y="13" width="3.5" height="11" fill="#2f7398" />
        <rect x="8.5" y="13" width="3.5" height="11" fill="#d9d0c4" />
        <rect x="14" y="5" width="22" height="31" fill="#e24b3a" />
        <rect x="18" y="10" width="4" height="6" fill="#f7f4ef" />
        <rect x="24" y="10" width="4" height="6" fill="#f8e3dc" />
        <rect x="18" y="19" width="4" height="6" fill="#f7f4ef" />
        <rect x="24" y="19" width="4" height="6" fill="#f8e3dc" />
        <rect x="18" y="28" width="4" height="8" fill="#f7f4ef" />
      </g>
    </svg>
  )
}

function ShareBirdIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M2.2 11.2 8.6 9.4 10.8 12.6 13 10.2 21.8 8.6 20.2 12.2 14.4 13.2 16.2 14.8 15.2 18.4 12.4 16.6 11.2 13.8 7.2 13.6 3 13.4Z"
      />
    </svg>
  )
}

function PublishSuccessDialog({ onClose, onNotify }: { onClose: () => void; onNotify: (message: string) => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const copyLink = () => {
    const pending = navigator.clipboard?.writeText(window.location.href)
    if (pending) void pending.catch(() => undefined)
    onNotify('链接已复制')
  }

  return (
    <div className="publish-success-layer" onClick={onClose}>
      <section
        className="publish-success"
        role="dialog"
        aria-modal="true"
        aria-labelledby="publish-success-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className="publish-success-close" aria-label="关闭发布成功" onClick={onClose}><X size={14} /></button>
        <div className="publish-success-mark" aria-hidden="true"><Check size={28} strokeWidth={3} /></div>
        <h2 id="publish-success-title">发布成功</h2>
        <div className="publish-share-card">
          <ClassCover />
          <div>
            <p>活动开始后自动分享到班级社群</p>
            <strong>人大附2023级(3)班（本班）</strong>
          </div>
        </div>
        <div className="publish-more"><i /><span>更多分享方式</span><i /></div>
        <div className="publish-share-actions">
          <button type="button" onClick={() => onNotify('已分享到班级社群')}>
            <span className="publish-share-icon dark"><ShareBirdIcon /></span>
            分享
          </button>
          <button type="button" onClick={copyLink}>
            <span className="publish-share-icon"><Link size={18} /></span>
            复制链接
          </button>
          <button type="button" onClick={() => onNotify('二维码海报已复制')}>
            <span className="publish-share-icon"><QrCode size={18} /></span>
            复制二维码海报
          </button>
        </div>
      </section>
    </div>
  )
}

function AddActivityGuide({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="添加智能活动">
      <section className="guide-dialog">
        <button type="button" className="guide-close" aria-label="关闭引导" onClick={onClose}><X size={18} /></button>
        <div className="guide-icon"><Bot size={26} /></div>
        <h2>请先添加智能活动</h2>
        <p>当前还没有可发布的活动。请先通过云盘选择或在线制作添加智能活动，完成后再发布。</p>
        <button type="button" className="publish-button" onClick={onClose}>去添加</button>
      </section>
    </div>
  )
}

function CloudPicker({ selected, onSelect, onClose, onImport }: { selected: number; onSelect: (index: number) => void; onClose: () => void; onImport: () => void }) {
  return (
    <div className="modal-backdrop dark" role="dialog" aria-modal="true" aria-label="从云盘选择文件" onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="cloud-dialog">
        <button type="button" className="float-close" aria-label="关闭" onClick={onClose}><X size={16} /></button>
        <div className="cloud-body">
          <aside><strong>我的云盘</strong><span>组织云盘</span><span>▣ 肖老师的课堂</span><span>　▣ 组织云盘2</span><span>　▣ 个人组织云盘</span></aside>
          <div className="file-area">
            <div className="file-toolbar"><h3>我的云盘</h3><label><Search size={15} /><input placeholder="搜索" /></label></div>
            <div className="breadcrumb">←　我的云盘　›　<strong>互动课件</strong></div>
            <div className="file-head"><span>文件名称</span><span>大小</span><span>修改日期 ↓</span></div>
            {cloudFiles.map((file, index) => (
              <button className={`file-row ${selected === index ? 'selected' : ''}`} key={file.name} onClick={() => onSelect(index)}>
                <i>{selected === index && <Check size={12} />}</i><FileText size={23} /><strong>{file.name}</strong><span>{file.size}</span><span>{file.date}</span>
              </button>
            ))}
          </div>
        </div>
        <footer><button className="publish-button" onClick={onImport}>导入</button></footer>
      </section>
    </div>
  )
}

function OnlineMaker({ onClose, onGenerate }: { onClose: () => void; onGenerate: () => void }) {
  const [prompt, setPrompt] = useState('')

  return (
    <div
      className="modal-backdrop dark"
      role="dialog"
      aria-modal="true"
      aria-label="在线制作课件"
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <section className="online-dialog">
        <button type="button" className="float-close" aria-label="关闭" onClick={onClose}><X size={16} /></button>
        <div className="online-maker-body">
          <div className="ai-maker-title"><WandSparkles />一句话生成专业级互动课件</div>
          <div className="prompt-box">
            <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="请告诉我你需要什么样的课件，例如：帮我生成初二物理《光的折射》互动课件，包含动画演示、课堂练习和数据回收。" />
            <button onClick={onGenerate} aria-label="生成课件"><Sparkles size={17} /></button>
          </div>
          <div className="template-tabs"><span>◷ 发现</span><strong>▣ 我的</strong></div>
          <div className="template-grid">
            <button onClick={onGenerate}><div className="template-art mint">整数运算小能手</div><span>整数运算小能手_互动课件.html</span></button>
            <button onClick={onGenerate}><div className="template-art yellow">数学运算大冒险</div><span>数学运算大冒险_互动课件.html</span></button>
          </div>
        </div>
      </section>
    </div>
  )
}

function CalendarIcon() {
  return (
    <svg className="settings-calendar" width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="2.15" y="3.15" width="13.7" height="12.2" rx="1.8" stroke="currentColor" strokeWidth="1.2" />
      <path d="M2.15 7.1h13.7" stroke="currentColor" strokeWidth="1.2" />
      <path d="M6 2.1v2.5M12 2.1v2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M5.4 10.05h1.15M8.4 10.05h1.15M11.4 10.05h1.15M5.4 12.55h1.15M8.4 12.55h1.15" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  )
}

function ChevronDownIcon() {
  return (
    <svg width="12" height="8" viewBox="0 0 12 8" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M1.1 1.25L6 6.05L10.9 1.25" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ChevronUpIcon() {
  return (
    <svg width="12" height="8" viewBox="0 0 12 8" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M1.1 6.75L6 1.95L10.9 6.75" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ChevronRightIcon() {
  return (
    <svg width="8" height="12" viewBox="0 0 8 12" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M1.25 1.1L6.05 6L1.25 10.9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function FieldRow({
  label,
  value,
  hint,
  chevron = 'down',
  onClick,
}: {
  label: string
  value: string
  hint?: string
  chevron?: 'down' | 'right'
  onClick?: () => void
}) {
  const content = (
    <>
      <div className="settings-field-body">
        <span className="settings-label">{label}</span>
        <span className="settings-value">{value}</span>
        <span className="settings-chevron">{chevron === 'right' ? <ChevronRightIcon /> : <ChevronDownIcon />}</span>
      </div>
      {hint && <p className="settings-hint">{hint}</p>}
    </>
  )
  if (!onClick) return <div className="settings-field">{content}</div>
  return (
    <button type="button" className="settings-field" onClick={onClick}>
      {content}
    </button>
  )
}

function SelectField({ label, value, options, hint }: { label: string; value: string; options: string[]; hint?: string }) {
  const [current, setCurrent] = useState(value)
  const [open, setOpen] = useState(false)
  return (
    <div className="settings-select">
      <FieldRow label={label} value={current} hint={hint} onClick={() => setOpen((opened) => !opened)} />
      {open && (
        <div className="settings-menu" role="listbox" aria-label={label}>
          {options.map((option) => (
            <button
              type="button"
              key={option}
              role="option"
              aria-selected={option === current}
              className={option === current ? 'selected' : ''}
              onClick={() => {
                setCurrent(option)
                setOpen(false)
              }}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function SettingsSwitch({ title, hint, defaultOn = false }: { title: string; hint?: string; defaultOn?: boolean }) {
  const [on, setOn] = useState(defaultOn)
  return (
    <div className={`settings-switch-row${hint ? ' with-hint' : ''}`}>
      <div>
        <strong>{title}</strong>
        {hint && <p className="settings-hint">{hint}</p>}
      </div>
      <button type="button" className="settings-toggle" role="switch" aria-checked={on} aria-label={title} onClick={() => setOn((value) => !value)}>
        <i />
      </button>
    </div>
  )
}

function ActivitySettings() {
  const [moreOpen, setMoreOpen] = useState(true)

  return (
    <aside className="creator-settings" aria-label="活动设置">
      <section className="settings-card">
        <div className="settings-line"><span>当前时间 开始</span><CalendarIcon /></div>
        <div className="settings-divider" />
        <div className="settings-line"><span>2026年1月12日 23:59 截止</span><CalendarIcon /></div>
        <div className="settings-divider" />
        <SelectField label="答题限时" value="不限时" options={['不限时', '30分钟', '45分钟', '60分钟']} />
      </section>

      <section className="settings-card">
        <SelectField label="评分方案" value="分数制(100分)" options={['分数制(100分)', '等第制', '完成制']} />
      </section>

      <button type="button" className="settings-more" aria-expanded={moreOpen} onClick={() => setMoreOpen((open) => !open)}>
        更多设置
        {moreOpen ? <ChevronUpIcon /> : <ChevronDownIcon />}
      </button>

      {moreOpen && (
        <>
          <section className="settings-card">
            <SelectField label="选择教师" value="李老师" hint="制定活动教师，接收相关通知" options={['李老师', '王老师', '张老师']} />
            <div className="settings-divider" />
            <SettingsSwitch title="允许活动结束后补交" defaultOn />
            <div className="settings-divider" />
            <SettingsSwitch title="允许新进班学生提交" hint="活动结束前生效" defaultOn />
          </section>

          <section className="settings-card">
            <FieldRow label="班级" value="人大附中高一二班·全员" chevron="right" />
          </section>
        </>
      )}
    </aside>
  )
}

function PreviewDialog({ onClose }: { onClose: () => void }) {
  return (
    <div className="modal-backdrop dark" role="dialog" aria-modal="true" aria-label="课件预览" onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="preview-dialog">
        <button type="button" className="float-close" aria-label="关闭预览" onClick={onClose}><X size={16} /></button>
        <div className="preview-stage"><div className="physics-orbit"><i /><i /><i /><strong>F₁₂ = -F₂₁</strong></div><h2>牛顿第三定律</h2><p>两个物体之间的作用力和反作用力总是大小相等、方向相反。</p></div>
        <footer><span>1 / 16</span><button onClick={onClose}>退出预览</button></footer>
      </section>
    </div>
  )
}

function AgentSwitcher({
  agentId,
  agents,
  onChange,
  onAdd,
}: {
  agentId: string
  agents: readonly { id: string; name: string }[]
  onChange: (agentId: string) => void
  onAdd: () => void
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const current = agents.find((agent) => agent.id === agentId) ?? agents[0]

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="agent-switcher" ref={rootRef}>
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {current.name}
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="agent-menu" role="menu" aria-label="切换智能体">
          {agents.map((agent) => {
            const selected = agent.id === agentId
            return (
              <button
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                key={agent.id}
                className={selected ? 'selected' : ''}
                onClick={() => {
                  onChange(agent.id)
                  setOpen(false)
                }}
              >
                <span>{agent.name}</span>
                {selected && <Check size={15} />}
              </button>
            )
          })}
          <button
            type="button"
            role="menuitem"
            className="agent-menu-add"
            onClick={() => {
              onAdd()
              setOpen(false)
            }}
          >
            <Plus size={15} />
            <span>手动添加</span>
          </button>
        </div>
      )}
    </div>
  )
}

function DetailPage({ onBack, onExtend }: { onBack: () => void; onExtend: (extended: boolean) => void }) {
  const [agentId, setAgentId] = useState('general')
  const [customAgents, setCustomAgents] = useState<CustomAgent[]>([])
  const [builderOpen, setBuilderOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [reportStudentId, setReportStudentId] = useState<string | null>(null)
  const messageSeq = useRef(0)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const threadRef = useRef<HTMLDivElement>(null)
  const mainRef = useRef<HTMLDivElement>(null)
  const agents = [...activityAgents, ...customAgents.map(({ id, name }) => ({ id, name }))]
  const selectedCustom = customAgents.find((agent) => agent.id === agentId)
  const reportStudent = studentReports.find((student) => student.id === reportStudentId) ?? null
  const showStudentOps = !selectedCustom && reportStudent !== null

  useEffect(() => {
    onExtend(builderOpen)
    return () => onExtend(false)
  }, [builderOpen, onExtend])

  useEffect(() => {
    if (!builderOpen) return
    inputRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setBuilderOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [builderOpen])

  useEffect(() => {
    const node = threadRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages, builderOpen])

  useEffect(() => {
    setReportStudentId(null)
  }, [agentId])

  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0
  }, [reportStudentId])

  const openBuilder = () => {
    setBuilderOpen(true)
    setEditingId(null)
    setMessages([])
    setDraft('')
  }

  const submitPrompt = (raw: string, source: 'composer' | 'preset') => {
    const text = raw.trim()
    if (!text) return
    messageSeq.current += 1
    const userId = `user-${messageSeq.current}`
    const result = buildPageFromPrompt(text)
    if (!result.ok) {
      messageSeq.current += 1
      const reply = result.clarify
      setMessages((current) => [
        ...current,
        { id: userId, role: 'user', text },
        { id: `assistant-${messageSeq.current}`, role: 'assistant', text: reply },
      ])
      if (source === 'composer') setDraft('')
      return
    }

    const editing = customAgents.find((agent) => agent.id === editingId)
    const taken = customAgents.filter((agent) => agent.id !== editing?.id).map((agent) => agent.name)
    const name = uniqueAgentName(result.name, taken)
    const nextId = editing?.id ?? `custom-${customAgents.length + 1}`
    const nextAgent: CustomAgent = { id: nextId, name, page: result.page }
    setCustomAgents((current) => (
      editing ? current.map((agent) => (agent.id === editing.id ? nextAgent : agent)) : [...current, nextAgent]
    ))
    if (!editing) setEditingId(nextId)
    setAgentId(nextId)
    messageSeq.current += 1
    const reply = describeGeneratedPage(name, result.page, Boolean(editing))
    setMessages((current) => [
      ...current,
      { id: userId, role: 'user', text },
      { id: `assistant-${messageSeq.current}`, role: 'assistant', text: reply },
    ])
    if (source === 'composer') setDraft('')
  }

  return (
    <section className="detail-window">
      <header className="detail-header">
        <button onClick={onBack}><ArrowLeft size={18} /></button>
        <div className="activity-logo"><Activity /></div>
        <div><h1>初中物理《牛顿第三定律与动量守恒》 <em>进行中</em></h1><p>三年二班　李老师　2月31日 09:00 至 1月21日 10:00</p></div>
        <div className="detail-header-actions">
          <button type="button"><Share2 size={16} />分享</button>
          <AgentSwitcher agentId={agentId} agents={agents} onChange={setAgentId} onAdd={openBuilder} />
        </div>
      </header>
      <div className="detail-layout">
        <section className={showStudentOps ? 'detail-content has-ops' : 'detail-content'}>
          {showStudentOps && reportStudent ? (
            <>
              <div className="detail-main" ref={mainRef}>
                <StudentReport student={reportStudent} onBack={() => setReportStudentId(null)} />
              </div>
              <StudentOpsList
                students={studentReports}
                activeId={reportStudentId}
                onOpen={setReportStudentId}
              />
            </>
          ) : (
            <AnalysisDashboard
              agentId={agentId}
              customPage={selectedCustom?.page}
              onViewReport={selectedCustom ? undefined : setReportStudentId}
            />
          )}
        </section>
        {builderOpen && (
          <PageBuilder
            agents={agents}
            agentId={agentId}
            messages={messages}
            draft={draft}
            inputRef={inputRef}
            threadRef={threadRef}
            onDraft={setDraft}
            onSelectAgent={setAgentId}
            onSubmit={() => submitPrompt(draft, 'composer')}
            onPreset={() => submitPrompt(PRESET_PAGE_PROMPT, 'preset')}
            onClose={() => setBuilderOpen(false)}
          />
        )}
      </div>
    </section>
  )
}

function PageBuilder({
  agents,
  agentId,
  messages,
  draft,
  inputRef,
  threadRef,
  onDraft,
  onSelectAgent,
  onSubmit,
  onPreset,
  onClose,
}: {
  agents: readonly { id: string; name: string }[]
  agentId: string
  messages: ChatMessage[]
  draft: string
  inputRef: React.RefObject<HTMLTextAreaElement | null>
  threadRef: React.RefObject<HTMLDivElement | null>
  onDraft: (value: string) => void
  onSelectAgent: (agentId: string) => void
  onSubmit: () => void
  onPreset: () => void
  onClose: () => void
}) {
  return (
    <aside className="builder-panel" aria-label="AI 构建对话">
      <header>
        <Sparkles size={16} />
        <strong>构建动态页面</strong>
        <button type="button" aria-label="关闭构建对话" onClick={onClose}><X size={16} /></button>
      </header>
      <div className="builder-thread" ref={threadRef}>
        <p className="builder-intro">描述你想要的页面，我会在左侧直接生成可交互界面。</p>
        <div className="builder-preset-block">
          <span>预制提问</span>
          <button type="button" onClick={onPreset}>{PRESET_PAGE_PROMPT}</button>
        </div>
        {messages.map((message) => (
          <p key={message.id} className={`builder-bubble ${message.role}`}>{message.text}</p>
        ))}
      </div>
      <div className="builder-footer">
        <nav className="builder-shortcuts" aria-label="快捷智能体">
          {agents.map((agent) => (
            <button
              type="button"
              key={agent.id}
              aria-pressed={agent.id === agentId}
              onClick={() => onSelectAgent(agent.id)}
            >
              {agent.name}
            </button>
          ))}
        </nav>
        <form
          className="builder-composer"
          onSubmit={(event) => {
            event.preventDefault()
            onSubmit()
          }}
        >
          <textarea
            ref={inputRef}
            value={draft}
            aria-label="页面需求"
            placeholder="描述要生成的动态页面"
            rows={3}
            onChange={(event) => onDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                onSubmit()
              }
            }}
          />
          <button type="submit">发送</button>
        </form>
      </div>
    </aside>
  )
}

type MetricItem = { label: string; value: string; tone: string; hint: string }
type BarRow = readonly [label: string, value: string, color: string]
type MasteryRow = readonly [label: string, value: string]
type FocusItem = { label: string; value: string; tone: 'ok' | 'mid' | 'risk' }

const generalMetrics: MetricItem[] = [
  { label: '风险预警学生', value: '3人', tone: 'red', hint: '概念 / 操作 / 列式' },
  { label: '薄弱知识维度', value: '3类', tone: 'orange', hint: '概念 / 操作 / 列式' },
  { label: '已批有效均分', value: '76分', tone: 'blue', hint: '概念 / 操作 / 列式' },
  { label: '作业提交率', value: '90%', tone: 'green', hint: '36 / 40人已提交' },
]

const agentDashboards: Record<BuiltinAgentId, {
  contentTitle: string
  metrics: MetricItem[]
  treeTitle: string | null
  focusTitle: string
  focus: FocusItem[]
  progressTitle: string
  progress: BarRow[]
  masteryTitle: string
  mastery: MasteryRow[]
}> = {
  general: {
    contentTitle: '活动内容',
    metrics: generalMetrics,
    treeTitle: '知识成长树',
    focusTitle: '',
    focus: [],
    progressTitle: '三阶闯关漏斗流向',
    progress: [
      ['关卡 1：基础巩固', '100%', '#22c55e'],
      ['关卡 2：提高加强', '83.3%', '#3b82f6'],
      ['关卡 3：思维拓展', '50%', '#a855f7'],
    ],
    masteryTitle: '核心知识点掌握度分布',
    mastery: [
      ['相互作用力公式计算', '94%'],
      ['一元二次方程解法', '88%'],
      ['牛顿定律综合题', '75%'],
      ['二次函数图像判断', '61%'],
    ],
  },
  math: {
    contentTitle: '数理诊断',
    metrics: [
      { label: '薄弱知识点', value: '1个', tone: 'red', hint: '杨辉三角的边界与相邻和' },
      { label: '未诊断知识点', value: '11个', tone: 'orange', hint: '数列与数表待诊断' },
      { label: '已掌握知识点', value: '0个', tone: 'blue', hint: '完成诊断后点亮' },
      { label: '诊断覆盖率', value: '8%', tone: 'green', hint: '1 / 12 个知识点已诊断' },
    ],
    treeTitle: '数理知识诊断',
    focusTitle: '',
    focus: [],
    progressTitle: '数理能力诊断进度',
    progress: [
      ['概念识别', '42%', '#22c55e'],
      ['运算推导', '28%', '#3b82f6'],
      ['综合应用', '15%', '#a855f7'],
    ],
    masteryTitle: '数理知识点诊断分布',
    mastery: [
      ['等差数列求和', '18%'],
      ['等比数列求和', '12%'],
      ['通项归纳', '9%'],
      ['杨辉三角', '6%'],
    ],
  },
  language: {
    contentTitle: '语言诊断',
    metrics: [
      { label: '表达风险学生', value: '5人', tone: 'red', hint: '口语 / 写作低于达标线' },
      { label: '薄弱语言能力', value: '2项', tone: 'orange', hint: '语法结构、词汇运用' },
      { label: '语言综合均分', value: '71分', tone: 'blue', hint: '阅读 / 词汇 / 语法 / 口语' },
      { label: '诊断完成率', value: '86%', tone: 'green', hint: '31 / 36人已完成' },
    ],
    treeTitle: null,
    focusTitle: '语言能力诊断',
    focus: [
      { label: '阅读理解', value: '72%', tone: 'mid' },
      { label: '词汇运用', value: '64%', tone: 'mid' },
      { label: '语法结构', value: '51%', tone: 'risk' },
      { label: '口语表达', value: '80%', tone: 'ok' },
    ],
    progressTitle: '语言任务完成流向',
    progress: [
      ['听读输入', '92%', '#22c55e'],
      ['词汇语法', '74%', '#3b82f6'],
      ['表达输出', '58%', '#a855f7'],
    ],
    masteryTitle: '语言微技能掌握度',
    mastery: [
      ['主旨概括', '81%'],
      ['细节定位', '76%'],
      ['句式转换', '63%'],
      ['书面表达', '55%'],
    ],
  },
  learning: {
    contentTitle: '学情诊断',
    metrics: [
      { label: '连续未提交', value: '4人', tone: 'red', hint: '近两次活动未交' },
      { label: '进步停滞学生', value: '6人', tone: 'orange', hint: '分数波动低于 5 分' },
      { label: '班级有效均分', value: '76分', tone: 'blue', hint: '已批 36 份' },
      { label: '按时提交率', value: '90%', tone: 'green', hint: '36 / 40人已提交' },
    ],
    treeTitle: null,
    focusTitle: '学情分层诊断',
    focus: [
      { label: '高潜冲刺组', value: '12人', tone: 'ok' },
      { label: '巩固提升组', value: '18人', tone: 'mid' },
      { label: '基础补救组', value: '6人', tone: 'risk' },
      { label: '待关注缺交', value: '4人', tone: 'risk' },
    ],
    progressTitle: '学习投入流向',
    progress: [
      ['已查看活动', '100%', '#22c55e'],
      ['已开始作答', '94%', '#3b82f6'],
      ['已按时提交', '90%', '#a855f7'],
    ],
    masteryTitle: '学习行为稳定度',
    mastery: [
      ['按时提交', '90%'],
      ['一次通过', '68%'],
      ['订正完成', '54%'],
      ['连续进步', '41%'],
    ],
  },
}

const rankingRows = [
  { name: '林子轩', score: 96, group: '高潜冲刺组' },
  { name: '苏语涵', score: 88, group: '高潜冲刺组' },
  { name: '张宇恒', score: 80, group: '巩固提升组' },
  { name: '陈若木', score: 78, group: '巩固提升组' },
  { name: '周启明', score: 71, group: '巩固提升组' },
  { name: '何安然', score: 66, group: '基础补救组' },
] as const

const accuracyRows = [
  { question: '相互作用力方向判断', accuracy: 92 },
  { question: '动量守恒条件识别', accuracy: 81 },
  { question: '作用力与反作用力大小', accuracy: 76 },
  { question: '系统动量方向', accuracy: 64 },
  { question: '碰撞后速度计算', accuracy: 58 },
] as const

function GeneratedBoard({ page }: { page: GeneratedPage }) {
  const [tabId, setTabId] = useState<BoardTabId>(page.tabs[0].id)
  const active = page.tabs.find((tab) => tab.id === tabId) ?? page.tabs[0]

  useEffect(() => {
    if (!page.tabs.some((tab) => tab.id === tabId)) setTabId(page.tabs[0].id)
  }, [page.tabs, tabId])

  return (
    <section className="generated-board" aria-label={page.title}>
      <div className="generated-tabs" role="tablist" aria-label="看板入口">
        {page.tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`board-tab-${tab.id}`}
            aria-selected={tab.id === active.id}
            aria-controls={`board-panel-${tab.id}`}
            onClick={() => setTabId(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`board-panel-${active.id}`} aria-labelledby={`board-tab-${active.id}`}>
        {active.id === 'ranking' ? <RankingBoard /> : <AccuracyBoard />}
      </div>
    </section>
  )
}

function RankingBoard() {
  return (
    <section className="generated-panel" aria-label="学生排名">
      <header>
        <h3>学生排名</h3>
        <p>按总分从高到低排列，条形长度表示得分。</p>
      </header>
      <ol className="rank-list">
        {rankingRows.map((row, index) => (
          <li key={row.name}>
            <b>{index + 1}</b>
            <div>
              <strong>{row.name}</strong>
              <span>{row.group}</span>
              <i><em style={{ width: `${row.score}%` }} /></i>
            </div>
            <em>{row.score}</em>
          </li>
        ))}
      </ol>
    </section>
  )
}

function AccuracyBoard() {
  return (
    <section className="generated-panel" aria-label="试题正确率可视化表">
      <header>
        <h3>试题正确率</h3>
        <p>每道题的班级正确率，低于 70% 标为需关注。</p>
      </header>
      <table aria-label="试题正确率">
        <thead>
          <tr><th>试题</th><th>正确率</th></tr>
        </thead>
        <tbody>
          {accuracyRows.map((row) => (
            <tr key={row.question}>
              <td>{row.question}</td>
              <td>
                <span className={`accuracy-meter${row.accuracy < 70 ? ' is-risk' : ''}`}>
                  <i><em style={{ width: `${row.accuracy}%` }} /></i>
                  <b>{row.accuracy}%</b>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function AnalysisDashboard({
  agentId,
  customPage,
  onViewReport,
}: {
  agentId: string
  customPage?: GeneratedPage
  onViewReport?: (studentId: string) => void
}) {
  if (customPage) return <GeneratedBoard page={customPage} />
  const view = agentDashboards[agentId as BuiltinAgentId] ?? agentDashboards.general
  return (
    <div className="dashboard analysis-dashboard">
      <div className="collapse-card"><strong>{view.contentTitle}</strong><span>展开 <ChevronDown size={14} /></span></div>
      <MetricGrid items={view.metrics} />
      {view.treeTitle && <KnowledgeTree title={view.treeTitle} />}
      {view.focus.length > 0 && <DiagnosisList title={view.focusTitle} items={view.focus} />}
      <div className="chart-grid">
        <ProgressCard title={view.progressTitle} rows={view.progress} />
        <KnowledgeCard title={view.masteryTitle} rows={view.mastery} />
      </div>
      {agentId === 'general' && <PracticePlan />}
      <StudentTable onViewReport={onViewReport} />
    </div>
  )
}

function DiagnosisList({ title, items }: { title: string; items: FocusItem[] }) {
  return (
    <section className="skill-card" aria-label={title}>
      <h3>{title}</h3>
      {items.map((item) => (
        <div className="skill-row" key={item.label}>
          <span>{item.label}</span>
          <em className={item.tone}>{item.value}</em>
        </div>
      ))}
    </section>
  )
}

type MasteryStatus = 'undiagnosed' | 'weak' | 'mastered'

const masteryLabel: Record<MasteryStatus, string> = {
  undiagnosed: '未诊断',
  weak: '薄弱',
  mastered: '已掌握',
}

const knowledgeNodes = [
  { id: 'arith-concept', label: '等差数列的概念', cx: 126, cy: 241, labelY: 217 },
  { id: 'arith-sum', label: '等差数列求和', cx: 202, cy: 168, labelY: 144 },
  { id: 'pair-sum', label: '首尾配对求和', cx: 282, cy: 102, labelY: 78 },
  { id: 'geo-adjacent', label: '等比数列的相邻项关系', cx: 352, cy: 67, labelY: 44 },
  { id: 'geo-sum', label: '有限等比数列的求和关系', cx: 443, cy: 45, labelY: 22 },
  { id: 'geo-integer', label: '整数等比数列', cx: 528, cy: 57, labelY: 34 },
  { id: 'term-index', label: '项、项号与对应规则', cx: 573, cy: 51, labelY: 28 },
  { id: 'fibonacci', label: '斐波那契数列(兔子数列)', cx: 664, cy: 73, labelY: 50 },
  { id: 'general-term', label: '通项归纳', cx: 754, cy: 117, labelY: 93 },
  { id: 'pascal-edge', label: '杨辉三角的边界与相邻和', cx: 825, cy: 172, labelY: 148 },
  { id: 'pascal-table', label: '杨辉三角型数表', cx: 895, cy: 246, labelY: 222 },
  { id: 'row-col', label: '按行列整理数表规律', cx: 843, cy: 345, labelY: 321 },
] as const

const FULL_SCORE = 20

const reportQuestions = [
  {
    id: 'q1',
    knowledgeId: 'arith-concept',
    title: '等差数列判断',
    prompt: '数列 3，7，11，15，… 是否为等差数列？若是，写出公差。',
    correct: '是等差数列，公差为 4',
  },
  {
    id: 'q2',
    knowledgeId: 'arith-sum',
    title: '等差数列前 n 项和',
    prompt: '等差数列首项为 2，公差为 3，求前 10 项和。',
    correct: '155',
  },
  {
    id: 'q3',
    knowledgeId: 'geo-adjacent',
    title: '等比数列公比',
    prompt: '数列 2，6，18，54，… 的公比是多少？',
    correct: '3',
  },
  {
    id: 'q4',
    knowledgeId: 'pascal-edge',
    title: '杨辉三角相邻和',
    prompt: '杨辉三角里，某一行相邻两项之和等于下一行的哪一项？用第 4 行说明。',
    correct: '等于下一行夹在这两项正下方的那一项。第 4 行 1、3、3、1，相邻和得到第 5 行的中间项。',
  },
  {
    id: 'q5',
    knowledgeId: 'general-term',
    title: '通项归纳',
    prompt: '数列 1，4，9，16，… 的通项公式是什么？',
    correct: 'aₙ = n²',
  },
] as const

interface ReportAttempt {
  answer: string
  score: number
  analysis: string
}

interface StudentReportModel {
  id: string
  name: string
  group: string
  score: number
  stage: string
  summary: string
  mastered: readonly string[]
  weak: readonly string[]
  attempts: Record<string, ReportAttempt>
}

const studentReports: readonly StudentReportModel[] = [
  {
    id: 'lin',
    name: '林子轩',
    group: '高潜冲刺组',
    score: 96,
    stage: '关卡3通关',
    summary: '林子轩已稳定掌握数列概念、求和与通项归纳，关卡 3 已通关。当前短板集中在杨辉三角的边界与相邻和，作答时把“下一行正下方”说成了“下一行末项”。建议补 1 道相邻和定位题后再做数表规律。',
    mastered: ['arith-concept', 'arith-sum', 'pair-sum', 'geo-adjacent', 'geo-sum', 'geo-integer', 'term-index', 'fibonacci', 'general-term'],
    weak: ['pascal-edge'],
    attempts: {
      q1: { answer: '是等差数列，公差为 4', score: 20, analysis: '概念判断准确，公差计算无误。' },
      q2: { answer: '155', score: 20, analysis: '使用 Sₙ = n(a₁+aₙ)/2，结果正确。' },
      q3: { answer: '3', score: 20, analysis: '能由相邻项之比直接得到公比。' },
      q4: { answer: '等于下一行的最后一项', score: 16, analysis: '知道相邻项要相加，但对应位置说成了行末。' },
      q5: { answer: 'aₙ = n²', score: 20, analysis: '能从平方数序列写出通项。' },
    },
  },
  {
    id: 'su',
    name: '苏语涵',
    group: '高潜冲刺组',
    score: 88,
    stage: '关卡3通关',
    summary: '苏语涵概念和相邻项关系掌握扎实。等差前 n 项和的末项少算了一项；有限等比数列求和只写出了公比，没有套求和公式；杨辉三角相邻和的位置关系仍不稳定。',
    mastered: ['arith-concept', 'pair-sum', 'geo-adjacent', 'geo-integer', 'term-index', 'general-term'],
    weak: ['arith-sum', 'geo-sum', 'pascal-edge'],
    attempts: {
      q1: { answer: '是等差数列，公差为 4', score: 20, analysis: '等差定义和公差都正确。' },
      q2: { answer: '145', score: 18, analysis: '末项算成 29，少加了一项公差。' },
      q3: { answer: '3', score: 20, analysis: '公比判断正确。' },
      q4: { answer: '两项相加放到下一行最右边', score: 10, analysis: '相加的方向对，落点位置不对。' },
      q5: { answer: 'aₙ = n²', score: 20, analysis: '通项归纳正确。' },
    },
  },
  {
    id: 'zhang',
    name: '张宇恒',
    group: '巩固提升组',
    score: 80,
    stage: '关卡3通关',
    summary: '张宇恒能判断数列类型并写出通项，但求和步骤容易漏项。等差前 n 项和与首尾配对都还不稳定，杨辉三角相邻和只记住了“相加”，没有对上位置。',
    mastered: ['arith-concept', 'term-index', 'general-term'],
    weak: ['arith-sum', 'pair-sum', 'geo-adjacent', 'geo-sum', 'pascal-edge'],
    attempts: {
      q1: { answer: '是等差数列，公差为 4', score: 20, analysis: '概念题完整正确。' },
      q2: { answer: '140', score: 18, analysis: '公式选择正确，末项少算了 3。' },
      q3: { answer: '6', score: 12, analysis: '用后项减前项求差，把等比当成了等差。' },
      q4: { answer: '相邻两项相加', score: 10, analysis: '只写出了相加，没有说明落在下一行的位置。' },
      q5: { answer: 'aₙ = n²', score: 20, analysis: '平方关系识别正确。' },
    },
  },
  {
    id: 'chen',
    name: '陈若木',
    group: '巩固提升组',
    score: 78,
    stage: '关卡2挑战中',
    summary: '陈若木停留在关卡 2。概念判断基本正确，求和与通项归纳还需要拆步骤。通项写成了 2n，没有识别出平方关系。',
    mastered: ['arith-concept'],
    weak: ['arith-sum', 'pair-sum', 'geo-adjacent', 'geo-sum', 'pascal-edge', 'general-term'],
    attempts: {
      q1: { answer: '是等差数列，公差为 4', score: 20, analysis: '概念判断和公差都正确。' },
      q2: { answer: '120', score: 14, analysis: '只把前几项相加，没有用求和公式。' },
      q3: { answer: '3', score: 16, analysis: '公比写对了，但没有说明是后项除以前项。' },
      q4: { answer: '等于下一行两项之间', score: 12, analysis: '位置描述含糊，没有用第 4 行的具体数字说明。' },
      q5: { answer: 'aₙ = 2n', score: 16, analysis: '写成了一次式，没有看出每一项都是序号的平方。' },
    },
  },
  {
    id: 'zhou',
    name: '周启明',
    group: '巩固提升组',
    score: 71,
    stage: '关卡2挑战中',
    summary: '周启明能认出等差数列并写对公差，但公比和求和经常混用。通项归纳停留在举例，还没有形成公式。建议先分清“差”和“比”，再回到求和。',
    mastered: ['arith-concept'],
    weak: ['arith-sum', 'pair-sum', 'geo-adjacent', 'geo-sum', 'pascal-edge', 'general-term'],
    attempts: {
      q1: { answer: '是等差数列，公差为 4', score: 20, analysis: '类型判断和公差都正确。' },
      q2: { answer: '100', score: 12, analysis: '没有先求末项，直接估了一个和。' },
      q3: { answer: '4', score: 14, analysis: '把 6 减 2 当成了公比。' },
      q4: { answer: '相邻两数相加得到下一行', score: 14, analysis: '关系方向正确，缺少具体行的对应项。' },
      q5: { answer: 'aₙ = n+n', score: 11, analysis: '还在用相邻项相加描述，没有归纳出 n²。' },
    },
  },
  {
    id: 'he',
    name: '何安然',
    group: '基础补救组',
    score: 66,
    stage: '关卡1补做中',
    summary: '何安然目前在基础补救组，概念、求和、公比和通项都还没有稳住。等差数列被误判成等比，通项写成了一次式。建议回看关卡 1，先重做概念判断和相邻项关系。',
    mastered: [],
    weak: ['arith-concept', 'arith-sum', 'geo-adjacent', 'pascal-edge', 'general-term'],
    attempts: {
      q1: { answer: '是等比数列，公比为 4', score: 12, analysis: '把等差误判成等比，公差和公比概念混在一起。' },
      q2: { answer: '30', score: 10, analysis: '只加了首项和公差，没有算前 10 项。' },
      q3: { answer: '9', score: 14, analysis: '用第三项减第一项，没有用相邻项之比。' },
      q4: { answer: '下一行中间那一项', score: 16, analysis: '位置接近正确，但没有用第 4 行数字验证。' },
      q5: { answer: 'aₙ = n+3', score: 14, analysis: '按首项和公差去套等差通项，没有识别平方数列。' },
    },
  },
]

function masteryMap(mastered: readonly string[], weak: readonly string[]) {
  const statuses: Record<string, MasteryStatus> = {}
  for (const node of knowledgeNodes) statuses[node.id] = 'undiagnosed'
  for (const id of mastered) statuses[id] = 'mastered'
  for (const id of weak) statuses[id] = 'weak'
  return statuses
}

const classTreeStatuses = masteryMap([], ['pascal-edge'])

function scoreVerdict(score: number): { label: string; tone: 'ok' | 'mid' | 'risk' } {
  if (score >= FULL_SCORE) return { label: '正确', tone: 'ok' }
  if (score >= 14) return { label: '部分正确', tone: 'mid' }
  return { label: '错误', tone: 'risk' }
}

function countMastery(student: StudentReportModel) {
  return {
    mastered: student.mastered.length,
    weak: student.weak.length,
    undiagnosed: knowledgeNodes.length - student.mastered.length - student.weak.length,
  }
}

function KnowledgeTree({ title, statuses = classTreeStatuses }: { title: string; statuses?: Record<string, MasteryStatus> }) {
  return (
    <section className="knowledge-section" aria-label="知识点状态">
      <div className="knowledge-section-head">
        <h2>{title}</h2>
        <div className="quiz-kp-legend" aria-label="掌握状态图例">
          <span className="quiz-kp-legend-item"><i className="quiz-kp-legend-dot is-undiagnosed" />未诊断</span>
          <span className="quiz-kp-legend-item"><i className="quiz-kp-legend-dot is-weak" />薄弱</span>
          <span className="quiz-kp-legend-item"><i className="quiz-kp-legend-dot is-mastered" />已掌握</span>
        </div>
      </div>
      <div className="knowledge-tree">
        <svg className="quiz-kp-svg" viewBox="0 0 1000 560" role="img" aria-label="知识点成长树，绿色节点为已掌握，红色节点为薄弱，灰色节点为未诊断">
          <defs>
            <linearGradient id="quizKpTrunk" x1="420" y1="535" x2="570" y2="310" gradientUnits="userSpaceOnUse">
              <stop stopColor="#9c6237" />
              <stop offset=".52" stopColor="#c58a4e" />
              <stop offset="1" stopColor="#7c4a2d" />
            </linearGradient>
            <filter id="quizKpGlow" x="-90%" y="-90%" width="280%" height="280%">
              <feDropShadow dx="0" dy="0" stdDeviation="7" floodColor="#22b95b" floodOpacity=".55" />
            </filter>
            <filter id="quizKpRootShadow" x="-30%" y="-30%" width="160%" height="170%">
              <feDropShadow dx="0" dy="5" stdDeviation="8" floodColor="#15966a" floodOpacity=".24" />
            </filter>
          </defs>
          <circle cx="442" cy="340" r="112" fill="#68ddaf" opacity=".48" />
          <circle cx="548" cy="340" r="122" fill="#35c890" opacity=".42" />
          <circle cx="500" cy="386" r="82" fill="#7be0ba" opacity=".42" />
          <path d="M426 542C452 485 454 438 465 391C474 354 483 326 500 292C518 328 528 358 535 394C545 441 560 487 588 542H426Z" fill="url(#quizKpTrunk)" />
          <path className="quiz-kp-branch-line" d="M 500 365 C 500 336.56, 306 320, 306 286" strokeWidth="11" />
          <path className="quiz-kp-branch-line" d="M 306 286 C 306 262, 126 275, 126 241" strokeWidth="4.5" />
          <path className="quiz-kp-branch-line" d="M 306 286 C 306 243.52, 202 202, 202 168" strokeWidth="4.5" />
          <path className="quiz-kp-branch-line" d="M 306 286 C 306 219.76, 282 136, 282 102" strokeWidth="4.5" />
          <path className="quiz-kp-branch-line" d="M 500 365 C 500 321.44, 426 278, 426 244" strokeWidth="11" />
          <path className="quiz-kp-branch-line" d="M 426 244 C 426 180.28, 352 101, 352 67" strokeWidth="4.5" />
          <path className="quiz-kp-branch-line" d="M 426 244 C 426 172.36, 443 79, 443 45" strokeWidth="4.5" />
          <path className="quiz-kp-branch-line" d="M 426 244 C 426 176.68, 528 91, 528 57" strokeWidth="4.5" />
          <path className="quiz-kp-branch-line" d="M 500 365 C 500 321.44, 584 278, 584 244" strokeWidth="11" />
          <path className="quiz-kp-branch-line" d="M 584 244 C 584 174.51999999999998, 573 85, 573 51" strokeWidth="4.5" />
          <path className="quiz-kp-branch-line" d="M 584 244 C 584 182.44, 664 107, 664 73" strokeWidth="4.5" />
          <path className="quiz-kp-branch-line" d="M 584 244 C 584 198.28, 754 151, 754 117" strokeWidth="4.5" />
          <path className="quiz-kp-branch-line" d="M 500 365 C 500 341, 713 333, 713 299" strokeWidth="11" />
          <path className="quiz-kp-branch-line" d="M 713 299 C 713 253.28, 825 206, 825 172" strokeWidth="4.5" />
          <path className="quiz-kp-branch-line" d="M 713 299 C 713 275, 895 280, 895 246" strokeWidth="4.5" />
          <path className="quiz-kp-branch-line" d="M 713 299 C 713 275, 843 379, 843 345" strokeWidth="4.5" />
          <g className="quiz-kp-topic-label" transform="translate(257 276)">
            <rect width="72" height="28" rx="14" />
            <text x="36" y="18" textAnchor="middle">等差数列</text>
          </g>
          <g className="quiz-kp-topic-label" transform="translate(382 230)">
            <rect width="72" height="28" rx="14" />
            <text x="36" y="18" textAnchor="middle">等比数列</text>
          </g>
          <g className="quiz-kp-topic-label" transform="translate(528 230)">
            <rect width="111" height="28" rx="14" />
            <text x="55.5" y="18" textAnchor="middle">数列规律与通项</text>
          </g>
          <g className="quiz-kp-topic-label" transform="translate(658 286)">
            <rect width="98" height="28" rx="14" />
            <text x="49" y="18" textAnchor="middle">图形数表规律</text>
          </g>
          {knowledgeNodes.map((node) => {
            const status = statuses[node.id] ?? 'undiagnosed'
            return (
              <g key={node.id} className={`quiz-kp-fruit is-${status}`}>
                <title>{`${node.label} · ${masteryLabel[status]}`}</title>
                <circle cx={node.cx} cy={node.cy} r="12" />
                <text x={node.cx} y={node.labelY} textAnchor="middle">{node.label}</text>
              </g>
            )
          })}
          <g className="quiz-kp-root-label" filter="url(#quizKpRootShadow)">
            <rect x="414" y="334" width="172" height="76" rx="38" fill="#2cbf86" stroke="#bdf3db" strokeWidth="2" />
            <text className="eyebrow" x="500" y="357" textAnchor="middle">主知识点</text>
            <text className="name" x="500" y="386" textAnchor="middle">数列与数表</text>
          </g>
        </svg>
      </div>
    </section>
  )
}

function MetricGrid({ items }: { items: MetricItem[] }) {
  return (
    <div className="metric-grid">
      {items.map((item) => (
        <article key={item.label}>
          <span>{item.label}</span>
          <strong className={item.tone}>{item.value}</strong>
          <small>{item.hint}</small>
        </article>
      ))}
    </div>
  )
}

function ProgressCard({ title, rows }: { title: string; rows: readonly BarRow[] }) {
  return (
    <article className="chart-card">
      <h3>{title}</h3>
      {rows.map(([label, value, color]) => (
        <div className="progress-line" key={label}>
          <span>{label}</span><b>{value}</b><i><em style={{ width: value, background: color }} /></i>
        </div>
      ))}
    </article>
  )
}

function KnowledgeCard({ title, rows }: { title: string; rows: readonly MasteryRow[] }) {
  return (
    <article className="chart-card">
      <h3>{title}</h3>
      {rows.map(([label, value]) => (
        <div className="progress-line" key={label}>
          <span>{label}</span><b>{value}</b><i><em style={{ width: value }} /></i>
        </div>
      ))}
    </article>
  )
}

const practicePlans = [
  {
    level: '关卡 3：思维拓展',
    detail: '（18人）：免除重复机械刷题，选做关卡3的拓展题2（数形结合与参数动点），挑战多解法探究。',
  },
  {
    level: '关卡 2：提高加强',
    detail: '（12人）：针对性推送2道“含参分类讨论”同类变式题，筑牢审题思维防线。',
  },
  {
    level: '关卡 1：基础巩固',
    detail: '（6人）：课后回看2分钟《判别式避坑锦囊》微课，重做关卡1错题并进行二次提交。',
  },
] as const

function PracticePlan() {
  return (
    <section className="practice-plan" aria-label="专项练习">
      <div className="practice-plan-copy">
        {practicePlans.map((plan) => (
          <p key={plan.level}>
            <strong>{plan.level}</strong>
            <span>{plan.detail}</span>
          </p>
        ))}
      </div>
      <button type="button" className="practice-plan-link">专项练习 ›</button>
    </section>
  )
}

const studentRows = [
  { id: 'lin', cells: ['林子轩', '高能冲刺组', '100', '95', '关卡3通关', '96'] },
  { id: 'su', cells: ['苏语涵', '高能冲刺组', '100', '90', '关卡3通关', '88'] },
  { id: 'zhang', cells: ['张宇恒', '巩固提升组', '90', '85', '关卡3通关', '80'] },
  { id: 'chen', cells: ['陈若木', '巩固提升组', '75', '80', '关卡2挑战中', '78'] },
] as const

function StudentTable({ onViewReport }: { onViewReport?: (studentId: string) => void }) {
  return (
    <section className="student-card">
      <div className="card-title">
        <div><h3>学生明细</h3><p>点击分组标签筛选不同能力组学生</p></div>
        <div className="student-tabs"><button className="active">全班 (36人)</button><button>高潜冲刺组</button><button>巩固提升组</button></div>
      </div>
      <table aria-label="学生明细">
        <thead>
          <tr>
            <th>学生姓名</th>
            <th>能力分组</th>
            <th>关卡1得分</th>
            <th>关卡2得分</th>
            <th>当前状态</th>
            <th>总分</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {studentRows.map((row) => (
            <tr key={row.id}>
              {row.cells.map((cell, index) => (
                <td key={index}>{index === 1 ? <span className="group-tag">{cell}</span> : cell}</td>
              ))}
              <td>
                <button
                  type="button"
                  className="view-report-button"
                  aria-label={`查看${row.cells[0]}的报告`}
                  onClick={() => onViewReport?.(row.id)}
                >
                  查看报告
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function StudentOpsList({
  students,
  activeId,
  onOpen,
}: {
  students: readonly StudentReportModel[]
  activeId: string | null
  onOpen: (studentId: string) => void
}) {
  return (
    <aside className="student-ops" aria-label="操作列表">
      <header>
        <h2>操作列表</h2>
        <p>每位学生右侧可查看个人报告</p>
      </header>
      <ol className="student-ops-list">
        {students.map((student) => (
          <li key={student.id} className={student.id === activeId ? 'student-ops-row is-active' : 'student-ops-row'} aria-current={student.id === activeId ? 'true' : undefined}>
            <i className="student-ops-avatar" aria-hidden="true">{student.name.slice(0, 1)}</i>
            <div>
              <strong>{student.name}</strong>
              <span>{student.group} · {student.score}分</span>
            </div>
            <button type="button" className="view-report-button" aria-label={`查看${student.name}的报告`} onClick={() => onOpen(student.id)}>
              查看报告
            </button>
          </li>
        ))}
      </ol>
    </aside>
  )
}

function StudentReport({ student, onBack }: { student: StudentReportModel; onBack: () => void }) {
  const counts = countMastery(student)
  const statuses = masteryMap(student.mastered, student.weak)
  return (
    <section className="student-report" aria-label={`${student.name}的学习报告`}>
      <header className="student-report-head">
        <button type="button" onClick={onBack}><ArrowLeft size={16} />返回活动分析</button>
        <div>
          <h2>{student.name}的学习报告</h2>
          <p>{student.group} · {student.stage} · 总分 {student.score}</p>
        </div>
      </header>
      <section className="report-summary">
        <h3>学习总结</h3>
        <p>{student.summary}</p>
        <div className="report-stat-row">
          <span className="is-mastered">已掌握 {counts.mastered}</span>
          <span className="is-weak">薄弱 {counts.weak}</span>
          <span className="is-undiagnosed">未诊断 {counts.undiagnosed}</span>
        </div>
      </section>
      <KnowledgeTree title="知识成长树" statuses={statuses} />
      <section className="report-questions">
        <h3>试题详情</h3>
        <ol className="question-list">
          {reportQuestions.map((question, index) => {
            const attempt = student.attempts[question.id]
            const knowledge = knowledgeNodes.find((node) => node.id === question.knowledgeId)
            const verdict = scoreVerdict(attempt.score)
            const mastery = statuses[question.knowledgeId] ?? 'undiagnosed'
            return (
              <li key={question.id} className={`question-card is-${verdict.tone}`}>
                <header>
                  <strong>第 {index + 1} 题 · {question.title}</strong>
                  <em className={verdict.tone}>{verdict.label} · {attempt.score}/{FULL_SCORE}</em>
                </header>
                <p>{question.prompt}</p>
                <dl>
                  <div><dt>关联知识点</dt><dd>{knowledge?.label} · {masteryLabel[mastery]}</dd></div>
                  <div><dt>学生作答</dt><dd>{attempt.answer}</dd></div>
                  <div><dt>参考答案</dt><dd>{question.correct}</dd></div>
                </dl>
                <p className="question-analysis">{attempt.analysis}</p>
              </li>
            )
          })}
        </ol>
      </section>
    </section>
  )
}

export default App
