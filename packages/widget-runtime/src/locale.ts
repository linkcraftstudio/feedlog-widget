export type WidgetLanguage =
  | 'en'
  | 'zh'
  | 'zh-TW'
  | 'ja'
  | 'ko'
  | 'es'
  | 'fr'
  | 'de'
  | 'pt'
  | 'ru'
  | 'it'
  | 'vi'

const BASE_LANGUAGE_MAP: Record<string, WidgetLanguage> = {
  en: 'en',
  ja: 'ja',
  ko: 'ko',
  es: 'es',
  fr: 'fr',
  de: 'de',
  pt: 'pt',
  ru: 'ru',
  it: 'it',
  vi: 'vi',
}

function normalizeShellCandidate(candidate: string): WidgetLanguage | null {
  const lower = candidate.trim().toLowerCase().replace(/_/g, '-')
  if (!lower) return null
  if (lower === 'zh-tw' || lower === 'zh-hk' || lower === 'zh-mo' || lower.startsWith('zh-hant')) return 'zh-TW'
  if (lower === 'zh' || lower === 'zh-cn' || lower === 'zh-sg' || lower.startsWith('zh-hans')) return 'zh'
  const base = lower.split('-')[0] ?? ''
  return BASE_LANGUAGE_MAP[base] ?? null
}

/**
 * Extracts a leading locale segment before `/widget` from a custom embed path
 * (for example `/zh/widget/embed` -> `'zh'`, `/zh-TW/widget/embed` -> `'zh-TW'`).
 */
export function extractEmbedPathLocale(embedPath: string): string | undefined {
  const match = /^\/([a-z]{2,3}(?:-[a-z0-9]{2,8})?)(?=\/widget(?:\/|$))/i.exec(embedPath.trim())
  return match?.[1]
}

export function resolveLocale(input: string | undefined, languages: readonly string[]): WidgetLanguage {
  const candidates = input === undefined || input === 'auto' ? languages : [input]
  for (const candidate of candidates) {
    const resolved = normalizeShellCandidate(candidate)
    if (resolved) return resolved
  }
  return 'en'
}

export const messages: Record<WidgetLanguage, {
  feedback: string
  help: string
  close: string
  retry: string
  loadError: string
  hide: string
  minimize: string
  dragTitle: string
  dragDescription: string
}> = {
  en: {
    feedback: 'Feedback', help: 'Help', close: 'Close feedback', retry: 'Try again',
    loadError: 'Feedback could not be loaded.', hide: 'Hide for now', minimize: 'Minimize button',
    dragTitle: 'Drag to move. Use arrow keys when focused.',
    dragDescription: 'Drag to move, or use arrow keys. Enter opens feedback.',
  },
  zh: {
    feedback: '反馈', help: '帮助', close: '关闭反馈', retry: '重试',
    loadError: '暂时无法加载反馈，请重试。', hide: '暂时隐藏', minimize: '收起按钮',
    dragTitle: '拖动以移动，聚焦后可使用方向键。',
    dragDescription: '拖动或使用方向键移动，按回车键打开反馈。',
  },
  'zh-TW': {
    feedback: '回饋', help: '幫助', close: '關閉回饋', retry: '重試',
    loadError: '暫時無法載入回饋，請重試。', hide: '暫時隱藏', minimize: '收合按鈕',
    dragTitle: '拖動以移動，聚焦後可使用方向鍵。',
    dragDescription: '拖動或使用方向鍵移動，按 Enter 鍵開啟回饋。',
  },
  ja: {
    feedback: 'フィードバック', help: 'ヘルプ', close: '閉じる', retry: '再試行',
    loadError: '読み込めませんでした。', hide: '一時的に隠す', minimize: '最小化',
    dragTitle: 'ドラッグまたは矢印キーで移動。',
    dragDescription: 'ドラッグまたは矢印キーで移動し、Enterで開きます。',
  },
  ko: {
    feedback: '피드백', help: '도움말', close: '닫기', retry: '다시 시도',
    loadError: '불러오지 못했습니다.', hide: '잠시 숨기기', minimize: '버튼 최소화',
    dragTitle: '드래그하거나 방향키로 이동하세요.',
    dragDescription: '드래그하거나 방향키로 이동하고 Enter로 엽니다.',
  },
  es: {
    feedback: 'Comentarios', help: 'Ayuda', close: 'Cerrar', retry: 'Reintentar',
    loadError: 'No se pudo cargar.', hide: 'Ocultar', minimize: 'Minimizar botón',
    dragTitle: 'Arrastra o usa las flechas al enfocar.',
    dragDescription: 'Arrastra o usa las flechas; Enter para abrir.',
  },
  fr: {
    feedback: 'Avis', help: 'Aide', close: 'Fermer', retry: 'Réessayer',
    loadError: 'Chargement impossible.', hide: 'Masquer', minimize: 'Réduire le bouton',
    dragTitle: 'Glisser ou utiliser les flèches.',
    dragDescription: 'Glisser ou flèches pour déplacer ; Entrée pour ouvrir.',
  },
  de: {
    feedback: 'Feedback', help: 'Hilfe', close: 'Schließen', retry: 'Erneut versuchen',
    loadError: 'Konnte nicht geladen werden.', hide: 'Ausblenden', minimize: 'Minimieren',
    dragTitle: 'Ziehen oder Pfeiltasten nutzen.',
    dragDescription: 'Ziehen oder Pfeiltasten; Eingabetaste zum Öffnen.',
  },
  pt: {
    feedback: 'Feedback', help: 'Ajuda', close: 'Fechar', retry: 'Tentar de novo',
    loadError: 'Não foi possível carregar.', hide: 'Ocultar', minimize: 'Minimizar botão',
    dragTitle: 'Arraste ou use as setas.',
    dragDescription: 'Arraste ou use as setas; Enter para abrir.',
  },
  ru: {
    feedback: 'Отзыв', help: 'Помощь', close: 'Закрыть', retry: 'Повторить',
    loadError: 'Не удалось загрузить.', hide: 'Скрыть', minimize: 'Свернуть кнопку',
    dragTitle: 'Перетащите или используйте стрелки.',
    dragDescription: 'Перетащите или стрелки; Enter — открыть.',
  },
  it: {
    feedback: 'Feedback', help: 'Aiuto', close: 'Chiudi', retry: 'Riprova',
    loadError: 'Impossibile caricare.', hide: 'Nascondi', minimize: 'Riduci pulsante',
    dragTitle: 'Trascina o usa le frecce.',
    dragDescription: 'Trascina o usa le frecce; Invio per aprire.',
  },
  vi: {
    feedback: 'Phản hồi', help: 'Trợ giúp', close: 'Đóng', retry: 'Thử lại',
    loadError: 'Không thể tải.', hide: 'Tạm ẩn', minimize: 'Thu gọn nút',
    dragTitle: 'Kéo hoặc dùng phím mũi tên.',
    dragDescription: 'Kéo hoặc dùng phím mũi tên; nhấn Enter để mở.',
  },
}
