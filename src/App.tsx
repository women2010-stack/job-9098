import { useState, useEffect, useRef, FormEvent, MouseEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Building2, 
  Briefcase, 
  Sparkles, 
  Plus, 
  Trash2, 
  Edit3, 
  Download, 
  FileText, 
  RefreshCw, 
  PlusCircle, 
  Check, 
  Info, 
  User, 
  FileDown, 
  FolderLock, 
  ListRestart, 
  AlertCircle,
  HelpCircle,
  Clock,
  History,
  Copy,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  FileBadge,
  Save,
  RotateCcw
} from "lucide-react";
import { Experience, CoverLetterDraft } from "./types";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

// Default pre-populated high-quality experiences for first-time users
const DEFAULT_EXPERIENCES: Experience[] = [
  {
    id: "exp-1",
    title: "테크 스타트업 마케팅 및 그로스 인턴십 프로그램",
    period: "2024.03 - 2024.06",
    description: "구글 애널리틱스를 도입해 사용자 이탈이 높은 퍼널 단계를 탐색했습니다. 메인 랜딩 페이지 회원가입 버튼 유도 문안 및 배치 변경 방안을 담은 개선 기획을 전달, 신규 가입 전환율(CVR) 약 15.4% 향상을 견인했고 주간 광고비 집행 최적화로 획득 비용(CPA)을 12% 절감했습니다."
  },
  {
    id: "exp-2",
    title: "대학교 IT 융합 캡스톤 디자인 - 실시간 자원 대여 공유 앱 개발",
    period: "2024.09 - 2024.12",
    description: "팀장(Front-end 개발 겸직)으로 구성원 4명과 함께 리액트 네이티브 기반 모바일 시스템 개발 프로젝트를 진행했습니다. 대여 반납 지연 마찰을 해결하기 위해 원터치 푸시 리마인더 기능을 도입해 미반납율을 35%에서 5% 미만으로 혁신적으로 줄였고, 데일리 스크럼을 도입해 학과 학술제 최우수작에 당선되었습니다."
  }
];

const QUICK_TAGS = [
  { label: "⚡ 직무역량 강조", text: "지원 직무의 핵심 전공 지식과 연계하여 전문성이 돋보이도록 문장을 강화해 주세요. " },
  { label: "🤝 협업 해결능력", text: "동료와의 소통 방식, 프로젝트 수행 중 생긴 갈등을 지혜롭게 극복한 팀워크 역량을 적극 드러내 주세요. " },
  { label: "📈 수치기반 성과", text: "추상적인 서술보다는 구체적인 정량적 성과 수치와 달성한 핵심 지표 중심으로 결과를 설명해 주세요. " },
  { label: "💡 적극적 문제해결", text: "위기가 닥쳤을 때 도망치지 않고 리스크를 먼저 대응하며 분석적으로 개선을 시도한 적극적인 모습을 강조해 주세요. " },
  { label: "💼 직업윤리·끈기", text: "포기하지 않는 성실함, 올바른 직업 윤리, 약속한 데드라인을 완수해내는 진실함과 책임감을 녹여내 주십시오. " }
];

const LOADING_STEPS = [
  "자소서 마스터가 사용자의 성과를 정합적으로 분해하고 있습니다...",
  "지원 직무와 산업 시장에서 요구하는 프리미엄 핵심 역량을 타겟팅하고 있습니다...",
  "작성 조건 및 강조 키워드를 추출하여 논리적 인과관계를 매핑하는 중입니다...",
  "마치 명문 커리어 헤드헌터가 초안을 첨삭하듯 격조 높은 비즈니스 한국어 문체로 문장을 구성 중입니다...",
  "거의 다 되었습니다! 완성된 문장을 A4 고품질 인쇄 프레임에 최종 렌더링하고 있습니다..."
];

export default function App() {
  // Application form and core state
  const [companyName, setCompanyName] = useState<string>("구글 코리아");
  const [jobRole, setJobRole] = useState<string>("소프트웨어 엔지니어 (Front-end)");
  const [customInstructions, setCustomInstructions] = useState<string>("");
  const [experiences, setExperiences] = useState<Experience[]>([]);
  
  // Results and display state
  const [generatedContent, setGeneratedContent] = useState<string>("");
  const [usedModel, setUsedModel] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingStep, setLoadingStep] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  // Experience forms state
  const [newExpTitle, setNewExpTitle] = useState("");
  const [newExpPeriod, setNewExpPeriod] = useState("");
  const [newExpDesc, setNewExpDesc] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingExpId, setEditingExpId] = useState<string | null>(null);

  // Storage and history state
  const [draftsList, setDraftsList] = useState<CoverLetterDraft[]>([]);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [saveStatus, setSaveStatus] = useState<string>("");

  // Print node ref
  const paperRef = useRef<HTMLDivElement>(null);
  let intervalRef = useRef<any>(null);

  // Initialize data on load
  useEffect(() => {
    // 1. Try to load experiences and custom draft history
    try {
      const storedDrafts = localStorage.getItem("ai_cover_letter_drafts");
      if (storedDrafts) {
        const parsed = JSON.parse(storedDrafts);
        setDraftsList(parsed);
      }

      const storedExp = localStorage.getItem("ai_cover_letter_experiences");
      if (storedExp) {
        setExperiences(JSON.parse(storedExp));
      } else {
        // If first launch, load generous sample data for excellent start experience
        setExperiences(DEFAULT_EXPERIENCES);
        localStorage.setItem("ai_cover_letter_experiences", JSON.stringify(DEFAULT_EXPERIENCES));
      }

      const lastFormData = localStorage.getItem("ai_cover_letter_last_form");
      if (lastFormData) {
        const parsedForm = JSON.parse(lastFormData);
        if (parsedForm.companyName) setCompanyName(parsedForm.companyName);
        if (parsedForm.jobRole) setJobRole(parsedForm.jobRole);
        if (parsedForm.customInstructions) setCustomInstructions(parsedForm.customInstructions);
      }
    } catch (e) {
      console.error("Local storage initialization failed", e);
    }
  }, []);

  // Set up rotation for analytical loading messages
  useEffect(() => {
    if (loading) {
      setLoadingStep(0);
      intervalRef.current = setInterval(() => {
        setLoadingStep((prev) => (prev + 1) % LOADING_STEPS.length);
      }, 3200);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [loading]);

  // Autosave current form inputs
  useEffect(() => {
    const timer = setTimeout(() => {
      const formPayload = { companyName, jobRole, customInstructions };
      localStorage.setItem("ai_cover_letter_last_form", JSON.stringify(formPayload));
      localStorage.setItem("ai_cover_letter_experiences", JSON.stringify(experiences));
    }, 1000);
    return () => clearTimeout(timer);
  }, [companyName, jobRole, customInstructions, experiences]);

  // Handle Quick tag click
  const handleQuickTagClick = (text: string) => {
    setCustomInstructions((prev) => {
      // Avoid duplicate appending
      if (prev.includes(text.trim())) return prev;
      return prev + (prev ? " " : "") + text;
    });
  };

  // Create Experience CRUD operations
  const handleAddExperience = () => {
    if (!newExpTitle.trim()) {
      alert("경험/프로젝트 제목을 입력해 주세요.");
      return;
    }
    
    const newExp: Experience = {
      id: "exp-" + Date.now(),
      title: newExpTitle.trim(),
      period: newExpPeriod.trim(),
      description: newExpDesc.trim()
    };

    const updated = [newExp, ...experiences];
    setExperiences(updated);
    localStorage.setItem("ai_cover_letter_experiences", JSON.stringify(updated));

    // Reset fields
    setNewExpTitle("");
    setNewExpPeriod("");
    setNewExpDesc("");
    setShowAddForm(false);
  };

  const handleDeleteExperience = (id: string) => {
    const updated = experiences.filter((exp) => exp.id !== id);
    setExperiences(updated);
    localStorage.setItem("ai_cover_letter_experiences", JSON.stringify(updated));
    if (editingExpId === id) setEditingExpId(null);
  };

  const handleUpdateExperience = (id: string, updatedFields: Partial<Experience>) => {
    const updated = experiences.map((exp) => {
      if (exp.id === id) {
        return { ...exp, ...updatedFields };
      }
      return exp;
    });
    setExperiences(updated);
    localStorage.setItem("ai_cover_letter_experiences", JSON.stringify(updated));
  };

  // Load sample experiences again if they deleted all
  const handleResetToDefaultExperiences = () => {
    if (window.confirm("기본 제공되는 명품 샘플 경험 데이터 2개 항목으로 리셋하시겠습니까?")) {
      setExperiences(DEFAULT_EXPERIENCES);
      localStorage.setItem("ai_cover_letter_experiences", JSON.stringify(DEFAULT_EXPERIENCES));
    }
  };

  // Auto parsing Markdown lines to clean structured segments
  const parsedSections = () => {
    if (!generatedContent) return [];
    const lines = generatedContent.split("\n");
    const sections: { title: string; content: string[] }[] = [];
    let currentSection: { title: string; content: string[] } | null = null;

    for (let line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      // Detect header lines: ## 1. 혹은 # 1.
      if (trimmed.startsWith("##") || trimmed.startsWith("#")) {
        // Close previous section if any
        if (currentSection) {
          sections.push(currentSection);
        }
        const cleanTitle = trimmed
          .replace(/^#+\s*/, "") // Strip md header characters
          .trim();
        currentSection = { title: cleanTitle, content: [] };
      } else {
        if (!currentSection) {
          // If content occurs before any heading, instantiate a generic introduction segment
          currentSection = { title: "자기소개서 마스터", content: [] };
        }
        currentSection.content.push(line);
      }
    }
    
    if (currentSection) {
      sections.push(currentSection);
    }
    return sections;
  };

  // Primary Call to AI Generation API
  const handleGenerateCoverLetter = async () => {
    // 1. Validations 
    if (!companyName.trim()) {
      alert("회사명을 입력하세요!");
      return;
    }
    if (!jobRole.trim()) {
      alert("지원 직무를 입력하세요!");
      return;
    }
    if (experiences.length === 0) {
      alert("최소 하나 이상의 경험을 입력해야 자소서를 생성할 수 있습니다! 왼쪽 패널의 '경험 목록'을 기입해주세요.");
      return;
    }

    // Verify all active experiences have a valid title
    const emptyTitles = experiences.filter((exp) => !exp.title.trim());
    if (emptyTitles.length > 0) {
      alert("경험/프로젝트 제목이 빈칸인 항목이 있습니다. 올바른 입력을 확인해 주세요.");
      return;
    }

    setLoading(true);
    setError(null);
    setSaveStatus("");

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          companyName: companyName.trim(),
          jobRole: jobRole.trim(),
          experiences: experiences,
          customInstructions: customInstructions.trim()
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "자기소개서 작성 준비에 실패했습니다.");
      }

      if (data.result) {
        setGeneratedContent(data.result);
        setUsedModel(data.modelUsed || "");
        
        // Auto-save this successful generation in drafts history
        const newDraft: CoverLetterDraft = {
          id: "draft-" + Date.now(),
          companyName: companyName.trim(),
          jobRole: jobRole.trim(),
          customInstructions: customInstructions.trim(),
          experiences: [...experiences],
          generatedContent: data.result,
          updatedAt: new Date().toLocaleString("ko-KR")
        };

        const updatedHistory = [newDraft, ...draftsList.slice(0, 24)]; // Keep last 25 generations
        setDraftsList(updatedHistory);
        localStorage.setItem("ai_cover_letter_drafts", JSON.stringify(updatedHistory));
        setSaveStatus("자동 저장 완료");
      } else {
        throw new Error("결과 텍스트를 받지 못했습니다.");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "서버 통신 실패 또는 타임아웃이 발생했습니다. 다시 한번 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  };

  // Sync edits made directly in contentEditable container back to the state
  const handlePaperContentChange = (e: FormEvent<HTMLDivElement>) => {
    const rawHTML = e.currentTarget.innerHTML;
    
    // Simple HTML to markdown translation tool to preserve states
    // Convert headings and paragraphs back
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = rawHTML;
    
    let constructedMarkdown = "";
    const children = Array.from(tempDiv.children);

    if (children.length === 0) {
      // Fallback
      constructedMarkdown = tempDiv.innerText;
    } else {
      children.forEach((child) => {
        const tag = child.tagName.toLowerCase();
        const text = child.textContent?.trim() || "";
        
        if (!text) return;

        if (tag === "h2" || tag === "h3") {
          constructedMarkdown += `\n## ${text}\n`;
        } else if (tag === "p" || tag === "div") {
          constructedMarkdown += `${text}\n\n`;
        } else {
          constructedMarkdown += `${text}\n`;
        }
      });
    }

    setGeneratedContent(constructedMarkdown.trim());
  };

  // Save manual draft state
  const handleSaveDraftManually = () => {
    if (!generatedContent) {
      alert("아직 생성된 본문이 존재하지 않습니다.");
      return;
    }

    const manualId = "draft-" + Date.now();
    const newDraft: CoverLetterDraft = {
      id: manualId,
      companyName: companyName,
      jobRole: jobRole,
      customInstructions: customInstructions,
      experiences: [...experiences],
      generatedContent: generatedContent,
      updatedAt: new Date().toLocaleString("ko-KR") + " (사용자 백업)"
    };

    const updatedHistory = [newDraft, ...draftsList];
    setDraftsList(updatedHistory);
    localStorage.setItem("ai_cover_letter_drafts", JSON.stringify(updatedHistory));
    setSaveStatus("수동 백업이 저장소에 영구 보관되었습니다!");
    setTimeout(() => setSaveStatus(""), 4000);
  };

  // Load old historical drafts
  const handleLoadDraft = (draft: CoverLetterDraft) => {
    if (window.confirm(`'${draft.companyName} (${draft.jobRole})' 이력 수동 백업을 불러오시겠습니까? 현재 화면의 입력값이 덮어씌워집니다.`)) {
      setCompanyName(draft.companyName);
      setJobRole(draft.jobRole);
      setCustomInstructions(draft.customInstructions);
      setExperiences(draft.experiences);
      setGeneratedContent(draft.generatedContent);
      setShowHistory(false);
    }
  };

  // Clear single historical entry
  const handleDeleteDraftHistory = (id: string, e: MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("이 작성 이력을 내역 검색에서 삭제하시겠습니까?")) {
      const updated = draftsList.filter((d) => d.id !== id);
      setDraftsList(updated);
      localStorage.setItem("ai_cover_letter_drafts", JSON.stringify(updated));
    }
  };

  // Copy full content to system clipboard
  const handleCopyToClipboard = () => {
    if (!generatedContent) return;
    
    // Strip markdown formatting if any for clean text copy
    const cleanText = generatedContent
      .replace(/^#+\s+/gm, "")
      .trim();

    navigator.clipboard.writeText(cleanText)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch((err) => {
        alert("클립보드 접근이 거부되었습니다.");
      });
  };

  // Export as PDF via high quality canvas conversion
  const handleExportPDF = async () => {
    const element = paperRef.current;
    if (!element) {
      alert("출력할 에디터 요소가 포커스 해제 상태입니다.");
      return;
    }

    // Force scroll position to top or align temporarily to render clean
    const originalStyle = element.style.boxShadow;
    element.style.boxShadow = "none"; // strip box shadows for perfect look

    try {
      // Instructive popup for rendering safety
      setSaveStatus("최고 품질의 PDF 문서 생성 준비중...");

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      // Render page using html2canvas
      const canvas = await html2canvas(element, {
        scale: 2.2, // robust high resolution print scale
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false
      });

      const imgData = canvas.toDataURL("image/jpeg", 1.0);
      const pdfWidth = 210; // A4 standard width (mm)
      const pdfHeight = 297; // A4 standard height (mm)
      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;

      // Adjust ratio
      const imgHeight = (canvasHeight * pdfWidth) / canvasWidth;

      // Render image directly targeting single A4 grid
      pdf.addImage(imgData, "JPEG", 0, 0, pdfWidth, imgHeight);
      pdf.save(`자기소개서_${companyName || "지원"}_${jobRole || "자소서"}.pdf`);
      setSaveStatus("PDF 파일 다운로드 성공!");
      setTimeout(() => setSaveStatus(""), 3500);
    } catch (e: any) {
      console.error(e);
      alert("PDF 파일 생성 도중 브라우저 켄버스가 멈추었습니다: " + e.message);
    } finally {
      element.style.boxShadow = originalStyle;
    }
  };

  // Export as MS Word (DOCX) using native Office structures
  const handleExportDOCX = async () => {
    if (!generatedContent) {
      alert("본문이 성형 중이거나 부재상태입니다.");
      return;
    }

    try {
      setSaveStatus("MS Word(.docx) 명품 서장 빌드 중...");
      
      // Import needed dependencies dynamically from window or modules
      // Standard structural creation from docx package
      const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } = await import("docx");

      const docChildren: any[] = [];

      // 1. Large Traditional Polish Header
      docChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 180, after: 360 },
          children: [
            new TextRun({
              text: "자 기 소 개 서",
              bold: true,
              size: 32, // 16pt
              font: "맑은 고딕",
              characterSpacing: 240, // Elegant korean word spacing
            }),
          ],
        })
      );

      // 2. High-contrast Header metadata block
      docChildren.push(
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          spacing: { after: 720 },
          children: [
            new TextRun({
              text: `지원 회사: ${companyName || "미정"}   |   지원 직무: ${jobRole || "미정"}`,
              bold: true,
              size: 20, // 10pt
              color: "555555",
              font: "맑은 고딕",
            }),
          ],
        })
      );

      // Line separating metadata
      docChildren.push(
        new Paragraph({
          spacing: { after: 400 },
          children: [
            new TextRun({
              text: "_________________________________________________________________________________ ",
              color: "dddddd",
              size: 16
            })
          ]
        })
      );

      // 3. Document Sections parsing loop
      const sections = parsedSections();

      sections.forEach((sec, idx) => {
        // Appends Elegant Bold heading
        docChildren.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 360, after: 180 },
            keepNext: true,
            children: [
              new TextRun({
                text: sec.title,
                bold: true,
                size: 24, // 12pt
                font: "맑은 고딕",
                color: "1e3a8a", // Clean navy primary color accent
              }),
            ],
          })
        );

        // Appends raw paragraphs neatly wrapped with correct line spacing
        sec.content.forEach((pText) => {
          if (!pText.trim()) return;
          docChildren.push(
            new Paragraph({
              spacing: { line: 360, after: 200 }, // Generous line spacing (approx 1.5 line heights)
              children: [
                new TextRun({
                  text: pText,
                  size: 22, // 11pt standard
                  font: "맑은 고딕",
                  color: "333333", // Natural soft charcoal body color
                }),
              ],
            })
          );
        });

        // Add small paragraph spacer
        docChildren.push(new Paragraph({ spacing: { after: 200 } }));
      });

      // Construct native docx setup
      const doc = new Document({
        sections: [
          {
            properties: {},
            children: docChildren,
          },
        ],
      });

      // Package to blob and export on background
      const blob = await Packer.toBlob(doc);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `자기소개서_${companyName.replace(/\s+/g, "_")}_${jobRole.replace(/\s+/g, "_")}.docx`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      setSaveStatus("DOCX 파일 다운로드 완료!");
      setTimeout(() => setSaveStatus(""), 3500);

    } catch (e: any) {
      console.error(e);
      alert("Word 파일 구축 중 실패했습니다: " + e.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans flex flex-col justify-start">
      {/* 1. Header Navigation Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 px-6 py-4 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Logo Brand Title */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 rounded-xl text-white shadow-md shadow-blue-100">
              <FileBadge className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                AI 자소서 마스터
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100 font-sans">
                  Gemini-Engine
                </span>
              </h1>
              <p className="text-xs text-slate-500">지능형 경험 결합식 프리미엄 자기소개서 메이커</p>
            </div>
          </div>

          {/* Quick Stats / History Toggle Controls */}
          <div className="flex items-center gap-2">
            {saveStatus && (
              <span className="text-xs bg-emerald-50 border border-emerald-100 text-emerald-700 px-3 py-1.5 rounded-lg animate-pulse flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                {saveStatus}
              </span>
            )}
            
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="text-sm px-4 py-2 text-slate-600 hover:text-slate-900 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg flex items-center gap-2 transition"
              id="btn-toggle-drafts"
            >
              <History className="w-4 h-4 text-slate-500" />
              자소서 백업 보관함 ({draftsList.length})
            </button>
          </div>
        </div>
      </header>

      {/* Drafts History Search Sliding drawer */}
      <AnimatePresence>
        {showHistory && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-slate-900 text-slate-200 border-b border-slate-800"
          >
            <div className="max-w-7xl mx-auto px-6 py-5">
              <div className="flex justify-between items-center mb-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-400" />
                  <h3 className="font-bold text-sm text-slate-100">브라우저 로컬 백업 내역 (최대 25개 보관)</h3>
                </div>
                <p className="text-xs text-slate-400">※ 인터넷 브라우저 캐시를 청소하기 전까지 작성 데이터가 안전히 세션 연동됩니다.</p>
              </div>
              
              {draftsList.length === 0 ? (
                <div className="py-8 text-center text-slate-500 text-xs">
                  작성 및 생성된 자기소개서 내용이 없습니다. 새로운 문장을 먼저 생성해 보세요!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-60 overflow-y-auto custom-scrollbar pr-2 py-1">
                  {draftsList.map((draft) => (
                    <div 
                      key={draft.id}
                      onClick={() => handleLoadDraft(draft)}
                      className="bg-slate-800 border border-slate-700 hover:border-blue-500 p-3 rounded-lg cursor-pointer transition flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex justify-between items-start">
                          <h4 className="font-bold text-sm text-white truncate max-w-[80%]">
                            {draft.companyName}
                          </h4>
                          <button
                            onClick={(e) => handleDeleteDraftHistory(draft.id, e)}
                            className="p-1 hover:bg-red-950 hover:text-red-400 text-slate-400 rounded-xs transition"
                            title="백업 삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-slate-300 mt-1 truncate">
                          {draft.jobRole}
                        </p>
                      </div>
                      <div className="flex justify-between items-center mt-3 border-t border-slate-700/50 pt-2 text-[10px] text-slate-400">
                        <span className="bg-slate-700 px-1.5 py-0.5 rounded-sm">
                          경험치 {draft.experiences.length}건
                        </span>
                        <span>{draft.updatedAt}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Main Workspace layout */}
      <main className="max-w-7xl mx-auto px-6 py-8 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 w-full">
        
        {/* Left Control Column (Grid Columns 12에서 5칸 차지) */}
        <section className="lg:col-span-5 flex flex-col gap-6">

          {/* BASIC INFO MODULE */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <h2 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
              <span className="w-1.5 h-5 bg-blue-600 rounded-full inline-block"></span>
              인사 매칭 기본정보
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  지원 대상 기업명 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="예: 구글 코리아"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full text-sm px-3 py-2.5 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-lg outline-none transition"
                  id="input-company-name"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                  디테일 지원 직무 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="예: 클라우드 컨설턴트 및 플랫폼 개발"
                  value={jobRole}
                  onChange={(e) => setJobRole(e.target.value)}
                  className="w-full text-sm px-3 py-2.5 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-lg outline-none transition"
                  id="input-job-role"
                />
              </div>

              {/* CUSTOM INSTRUCTIONS EXTRA */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 flex items-center gap-1">
                     <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                     추가 강조 지시사항 (선택)
                  </label>
                  <span className="text-[10px] text-slate-400">특정 장단점이나 키워드 주입</span>
                </div>
                
                <textarea
                  placeholder="예: 낙천적이고 사교적인 장점 어필, 실패 극복기를 도전 지표 중심으로 녹이기..."
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  rows={3}
                  className="w-full text-sm px-3 py-2 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-lg outline-none transition resize-none custom-scrollbar"
                  id="textarea-custom-instructions"
                />

                {/* Quick Addition Chips */}
                <div className="mt-2.5">
                  <span className="text-[10px] font-bold text-slate-400 block mb-1.5">⚡ 원클릭 퀵 지스 주입 칩스</span>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_TAGS.map((tag, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleQuickTagClick(tag.text)}
                        className="text-[10px] font-medium bg-slate-100 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 border border-slate-200 px-2 py-1 rounded-md transition"
                      >
                        {tag.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* EXPERIENCE LISTING MODULE */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex-1 flex flex-col justify-start">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <span className="w-1.5 h-5 bg-blue-600 rounded-full inline-block"></span>
                경험 스토리 데이터베이스 ({experiences.length})
              </h2>
              
              <div className="flex gap-1">
                {experiences.length > 0 && (
                  <button
                    onClick={handleResetToDefaultExperiences}
                    className="text-[10px] px-2 py-1 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-sm flex items-center gap-1 transition"
                    title="샘플 데이터로 모의 리셋하기"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    샘플로 복원
                  </button>
                )}
                
                <button
                  onClick={() => setShowAddForm(!showAddForm)}
                  className="text-xs bg-slate-900 hover:bg-slate-800 text-white px-2.5 py-1 rounded-md flex items-center gap-1 transition"
                  id="btn-add-experience-view"
                >
                  <Plus className="w-3.5 h-3.5" />
                  경험 추가
                </button>
              </div>
            </div>

            {/* EXP ADD FORM INLINE */}
            {showAddForm && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-blue-50/50 border border-blue-100 p-4 rounded-xl mb-4 space-y-3"
              >
                <h3 className="text-xs font-bold text-blue-900">새로운 활동 마일스톤 등록</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-slate-500 block mb-0.5 font-bold">경험/프로젝트 제목</span>
                    <input
                      type="text"
                      placeholder="예: 공공데이터 해커톤 본선"
                      value={newExpTitle}
                      onChange={(e) => setNewExpTitle(e.target.value)}
                      className="w-full text-xs px-2.5 py-1.5 border border-slate-200 bg-white rounded-md outline-none focus:border-blue-400"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block mb-0.5 font-bold">참여 기간</span>
                    <input
                      type="text"
                      placeholder="예: 2024.11 - 12"
                      value={newExpPeriod}
                      onChange={(e) => setNewExpPeriod(e.target.value)}
                      className="w-full text-xs px-2.5 py-1.5 border border-slate-200 bg-white rounded-md outline-none focus:border-blue-400"
                    />
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block mb-0.5 font-bold">구체적인 경험 설명 및 성과 (숫자/해결 위주 권장)</span>
                  <textarea
                    placeholder="예: 백엔드 서버 성능 병목 해결을 위해 로깅 후 인덱스를 추가하여 쿼리 소요 속도를 200ms에서 10ms로 단축했습니다."
                    value={newExpDesc}
                    onChange={(e) => setNewExpDesc(e.target.value)}
                    rows={3}
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-200 bg-white rounded-md outline-none focus:border-blue-400 resize-none custom-scrollbar"
                  />
                </div>
                <div className="flex justify-end gap-1.5 pt-1">
                  <button
                    onClick={() => setShowAddForm(false)}
                    className="text-xs px-3 py-1.5 rounded-md text-slate-500 hover:bg-slate-100 transition"
                  >
                    취소
                  </button>
                  <button
                    onClick={handleAddExperience}
                    className="text-xs px-3.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-bold transition"
                  >
                    등록 완료
                  </button>
                </div>
              </motion.div>
            )}

            {/* EXP LIST CONTAINER */}
            <div className="space-y-3 overflow-y-auto max-h-[460px] custom-scrollbar pr-1 flex-1">
              {experiences.length === 0 ? (
                <div className="h-40 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center p-4 text-center">
                  <AlertCircle className="w-8 h-8 text-slate-300 mb-2" />
                  <p className="text-xs font-bold text-slate-400">데이터베이스가 비어있습니다</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">우측 상단의 '+ 경험 추가'를 눌러 스토리를 채워주세요.</p>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {experiences.map((exp) => (
                    <motion.div
                      key={exp.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="border border-slate-200 bg-slate-50 hover:bg-slate-100/50 p-3.5 rounded-xl transition"
                    >
                      {editingExpId === exp.id ? (
                        // EDIT INLINE MODE
                        <div className="space-y-2.5">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-extrabold text-blue-600">실시간 정보 수정 중</span>
                            <button
                              onClick={() => setEditingExpId(null)}
                              className="text-[10px] text-slate-500 hover:text-slate-800 font-bold bg-white px-2 py-0.5 rounded-sm border"
                            >
                              닫기
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="text-[9px] text-slate-500 font-bold">프로젝트명</label>
                              <input
                                type="text"
                                value={exp.title}
                                onChange={(e) => handleUpdateExperience(exp.id, { title: e.target.value })}
                                className="w-full text-xs px-2 py-1 bg-white border rounded-sm outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] text-slate-500 font-bold">수행 기간</label>
                              <input
                                type="text"
                                value={exp.period}
                                onChange={(e) => handleUpdateExperience(exp.id, { period: e.target.value })}
                                className="w-full text-xs px-2 py-1 bg-white border rounded-sm outline-none"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="text-[9px] text-slate-500 font-bold">수행 성과 및 업무 묘사</label>
                            <textarea
                              value={exp.description}
                              onChange={(e) => handleUpdateExperience(exp.id, { description: e.target.value })}
                              rows={3}
                              className="w-full text-xs px-2 py-1 bg-white border rounded-sm outline-none resize-none custom-scrollbar"
                            />
                          </div>
                        </div>
                      ) : (
                        // VIEWER MODE
                        <div>
                          <div className="flex justify-between items-start gap-2 mb-1.5">
                            <h4 className="text-xs font-extrabold text-slate-900 leading-tight">
                              {exp.title || "활동명 미입력"}
                            </h4>
                            <div className="flex gap-1 shrink-0">
                              <button
                                onClick={() => setEditingExpId(exp.id)}
                                className="p-1 hover:bg-slate-200 text-slate-500 rounded-sm transition"
                                title="상세 정보 바로 수정"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => handleDeleteExperience(exp.id)}
                                className="p-1 hover:bg-red-50 hover:text-red-500 text-slate-400 rounded-sm transition"
                                title="경험 항목 삭제"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-1 text-[10px] text-slate-400 mb-2">
                            <Clock className="w-3 h-3" />
                            <span>{exp.period || "기간 미정"}</span>
                          </div>

                          <p className="text-[11px] text-slate-600 line-clamp-3 leading-relaxed whitespace-pre-wrap break-all bg-white/70 px-2.5 py-2 border border-slate-100 rounded-md">
                            {exp.description || "상세 성과 스토리가 입력되지 않았습니다. 인턴십이나 캡스톤 프로젝트 활동 시 본인이 담당한 핵심 액션과 정량 수치를 기입해두면 AI 기술 반영률이 비약적으로 증가합니다."}
                          </p>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>
          </div>
        </section>

        {/* Right Preview Card Area (Grid Columns 12에서 7칸 차지) */}
        <section className="lg:col-span-7 flex flex-col gap-6">
          
          {/* Action Toolbar Header */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row gap-3 justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 relative">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${generatedContent ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
                <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${generatedContent ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
              </span>
              <p className="text-xs text-slate-500 font-bold">
                {generatedContent ? "자기소개서 작성본 활성화됨 (에디터 터치 수정가능)" : "인사담당자가 선택할 명품 자소서 초안 대기 중"}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {generatedContent && (
                <>
                  <button
                    onClick={handleCopyToClipboard}
                    className="text-xs px-2.5 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg flex items-center gap-1.5 transition text-slate-600"
                    title="클립보드로 텍스트만 복사"
                  >
                    {copied ? <CheckCheck className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? "복사 성공!" : "텍스트 복사"}
                  </button>

                  <button
                    onClick={handleSaveDraftManually}
                    className="text-xs px-2.5 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg flex items-center gap-1.5 transition text-slate-600"
                    title="로컬 저장소에 수동 영구 백업 보관"
                  >
                    <Save className="w-3.5 h-3.5" />
                    수동 백업
                  </button>

                  <button
                    onClick={handleExportDOCX}
                    className="text-xs text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition"
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    Word (DOCX) 다운로드
                  </button>

                  <button
                    onClick={handleExportPDF}
                    className="text-xs text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition"
                  >
                    <FileDown className="w-3.5 h-3.5 text-rose-600" />
                    PDF 다운로드
                  </button>
                </>
              )}

              {/* GENERATE RUN BUTTON */}
              <button
                onClick={handleGenerateCoverLetter}
                disabled={loading}
                className={`text-xs px-4 py-1.5 rounded-lg font-extrabold shadow-sm flex items-center gap-1.5 transition ${
                  loading 
                    ? "bg-slate-100 text-slate-400 cursor-not-allowed border" 
                    : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-blue-100"
                }`}
                id="btn-generate-cover-letter"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-400" />
                    자소서 연성 중...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 animate-bounce text-yellow-300" />
                    AI 자기소개서 생성
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Dynamic AI Generation Alert/Error block */}
          {error && (
            <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-rose-900 leading-tight">자소서 작성 중 네트워크 대기 오류발생</h4>
                <p className="text-xs text-rose-600 mt-1">{error}</p>
                <div className="mt-2.5">
                  <button
                    onClick={handleGenerateCoverLetter}
                    className="text-[10px] bg-rose-900 text-white font-bold px-3 py-1 rounded-md hover:bg-rose-950 transition"
                  >
                    재시도하기
                  </button>
                </div>
              </div>
            </div>
          )}

          {usedModel === "LOCAL_EXPERT_FALLBACK_ENGINE" && (
            <div className="bg-amber-50 border border-amber-200/80 p-4 rounded-2xl flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5 animate-pulse" />
              <div>
                <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1.5 leading-tight">
                  <span className="bg-amber-100 px-2 py-0.5 rounded-sm text-[10px] text-amber-800 font-extrabold uppercase">Notice</span>
                  할당량 보존을 위한 스마트 로컬 엔진 가동 완료!
                </h4>
                <p className="text-[11px] text-amber-700 mt-1 leading-relaxed">
                  현재 Google AI API Key의 할당량(Quota) 초과 상태가 감지되어, 구직자의 실제 <b>프로젝트 경험 및 강조 사항</b>을 기밀 조립하여 4대 표준 문항으로 재구성하는 <b>스마트 로컬 정합 엔진</b>이 즉시 발검을 마쳤습니다. 편집지를 탭하여 자유롭게 가필한 뒤 메인 PDF / DOCX 형식으로 안심하고 인쇄 출하하세요!
                </p>
              </div>
            </div>
          )}

          {/* THE REALISTIC A4 PAPER CANVAS PREVIEW FOR USERS */}
          <div className="w-full flex-1 overflow-x-auto min-h-[700px] flex justify-center items-start bg-slate-200/50 rounded-3xl p-6 border border-slate-300/40 custom-scrollbar relative">
            
            <AnimatePresence mode="wait">
              {loading ? (
                // LOADING SCREEN
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-slate-900/95 z-30 rounded-3xl flex flex-col items-center justify-center p-8 text-center text-white"
                >
                  <div className="relative mb-6">
                    <div className="w-16 h-16 rounded-full border-4 border-blue-500 border-t-transparent animate-spin"></div>
                    <Sparkles className="w-6 h-6 text-yellow-300 absolute inset-0 m-auto animate-pulse" />
                  </div>
                  
                  <h3 className="text-lg font-bold tracking-tight mb-2">프리미엄 AI 자소서 기획 중</h3>
                  <div className="max-w-md">
                    {/* Rotational loading messages */}
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={loadingStep}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.3 }}
                        className="text-xs text-blue-300/90 leading-relaxed font-sans min-h-[3rem] px-4"
                      >
                        {LOADING_STEPS[loadingStep]}
                      </motion.p>
                    </AnimatePresence>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-6 max-w-xs">자소서 데이터 해석은 약 10초 ~ 20초 정도 소요될 수 있습니다. 창을 닫지 말고 잠시만 대기해 주세요.</p>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {/* A4 PAPER BOX GRID - EXACT PREVIEW TO INCH */}
            <div 
              ref={paperRef}
              id="a4-paper-preview"
              className="w-full max-w-[210mm] min-h-[297mm] bg-white text-slate-900 p-12 sm:p-16 border border-slate-200 paper-container relative flex flex-col font-serif select-text rounded-md shadow-lg"
              style={{ minHeight: "842px" }}
            >
              
              {/* Paper Watermark / Header Template context */}
              <div className="w-full text-center mb-8 border-b-2 border-slate-900/10 pb-6 shrink-0 relative">
                {/* Visual A4 Print Guideline Ribbon - visible on hover, never in print */}
                <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-blue-500 text-[10px] text-white px-2 py-0.5 rounded-full font-sans select-none tracking-wider pointer-events-none opacity-0 group-hover:opacity-100 transition">
                  A4 PRINT GRID ZONE (210mm x 297mm)
                </div>

                <h1 className="text-2xl font-extrabold tracking-[0.3em] text-slate-900 font-sans mb-3 text-center">
                  자 기 소 개 서
                </h1>
                
                <div className="flex flex-col sm:flex-row justify-between items-center mt-4 text-[11px] text-slate-500 font-sans font-medium w-full px-2 gap-1.5">
                  <div className="flex items-center gap-1">
                    <span className="font-bold text-slate-800">지원 기업:</span>
                    <span>{companyName || "_________________ "}</span>
                  </div>
                  
                  <div className="h-3 w-px bg-slate-300 hidden sm:block"></div>
                  
                  <div className="flex items-center gap-1">
                    <span className="font-bold text-slate-800">지원 직무:</span>
                    <span>{jobRole || "_________________ "}</span>
                  </div>
                </div>
              </div>

              {/* Dynamic ContentEditable Resume Body text */}
              <div 
                className="flex-1 font-serif text-sm leading-relaxed text-slate-800 outline-none text-justify whitespace-pre-wrap select-text pr-1"
                contentEditable={generatedContent ? true : "false"}
                onBlur={handlePaperContentChange}
                suppressContentEditableWarning={true}
                placeholder="자기소개서 작성 대기"
              >
                {generatedContent ? (
                  // Map parsed headings and render them beautifully inside paper frames
                  parsedSections().map((sec, sIdx) => (
                    <div key={sIdx} className="mb-6 font-sans">
                      {/* Section Heading with nice bottom-accent line */}
                      <h2 className="text-sm sm:text-base font-extrabold text-slate-950 border-b border-slate-300 pb-1 mt-6 mb-3 flex items-center justify-between font-sans leading-snug">
                        <span>{sec.title}</span>
                      </h2>
                      
                      {/* Paragraph text blocks */}
                      {sec.content.map((pText, pIdx) => (
                        <p key={pIdx} className="font-serif text-[12px] sm:text-[13px] text-slate-800 leading-relaxed indent-0 mb-3 whitespace-pre-wrap break-all text-justify">
                          {pText}
                        </p>
                      ))}
                    </div>
                  ))
                ) : (
                  // INITIAL EMPTY STATE INSTRUCTIONS PREVIEW CARD
                  <div className="h-full flex flex-col justify-center items-center py-20 text-center font-sans space-y-4">
                    <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center text-blue-600 mb-2 border border-blue-100">
                      <Sparkles className="w-8 h-8" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">당신의 맞춤형 자기소개서 제자리</h3>
                      <p className="text-xs text-slate-500 mt-2 max-w-sm mx-auto leading-relaxed">
                        왼쪽 <b>기본 정보</b>와 <b>활동 경험 목록</b>을 작성한 뒤 상단의 <span className="text-blue-600 font-bold">'AI 자기소개서 생성'</span> 버튼을 누르면 구글 Gemini 최첨단 AI 모델이 맞춤 초안을 이 종이에 정밀 렌더링합니다.
                      </p>
                    </div>

                    <div className="pt-6 w-full max-w-xs text-left bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-500 space-y-1.5">
                      <div className="font-bold text-slate-700 flex items-center gap-1">
                        <Info className="w-3.5 h-3.5 text-blue-500" />
                        기본 세팅된 샘플로 빠르게 시작하기:
                      </div>
                      <ol className="list-decimal list-inside space-y-1 pl-1 text-[10px]">
                        <li>기본 등록되어 있는 경험 카드 2개를 확인합니다.</li>
                        <li>생성 버튼을 누르면 인공지능이 서두부터 구성합니다.</li>
                        <li>가장 완벽한 PDF 혹은 Word 문장 출력이 생성됩니다.</li>
                      </ol>
                    </div>
                  </div>
                )}
              </div>

              {/* Paper Footer with classy visual page elements */}
              <div className="mt-12 pt-6 border-t border-slate-100 text-center text-[10px] text-slate-400 font-sans select-none shrink-0 flex justify-between items-center">
                <span>AI 자소서 마스터 인증 인쇄본</span>
                <span>Page 1 of 1</span>
              </div>

            </div>
          </div>
        </section>

      </main>

      {/* Classy and subtle floating instruction guide for users */}
      <footer className="bg-white border-t border-slate-200 mt-12 py-5 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center text-xs text-slate-400 font-sans gap-3">
          <p>© 2026 AI 자소서 마스터. Powered by Google Gemini-3.5-Engine.</p>
          <div className="flex gap-4">
            <span className="flex items-center gap-1">🛡️ 안심 로컬 스토리지 상시 보관 작동 중</span>
            <span>|</span>
            <span className="flex items-center gap-1">📄 A4 정비율 표준 포맷 규격화 지원</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
