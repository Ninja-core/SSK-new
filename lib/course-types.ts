export interface CourseChapter {
  id: string
  title: string
  description?: string
  order: number
}

export type CourseContentType = 'video' | 'pdf'
export type CourseContentCategory = 'Video' | 'PDF' | 'Notes' | 'DPP' | 'PYQ'

export interface CourseContentItem {
  id: string
  courseId: string
  chapterId: string
  chapterTitle: string
  type: CourseContentType
  contentCategory: CourseContentCategory
  title: string
  description: string
  fileName: string
  originalFileName: string
  storagePath: string
  storageBucket: string
  mimeType: string
  fileSize: number
  fileSizeFormatted: string
  duration?: string
  pages?: number
  order: number
  isFreePreview: boolean
  price: number
  originalPrice: number
  paymentUrl: string
  allowDownload: boolean
  published: boolean
  uploadedBy: string
  createdAt: string
  updatedAt: string
}

export interface CourseRecord {
  id: string
  number: string
  name: string
  eyebrow: string
  tag: string
  image: string
  imageStoragePath?: string
  price: number
  formattedPrice: string
  originalPriceAmount: number
  originalPrice: string
  discount: string
  paymentUrl: string
  cardBg: string
  accentColor: string
  borderColor: string
  pillBg: string
  pillText: string
  buttonBg: string
  buttonHoverBg: string
  schedulePill: string
  doubtPill: string
  description: string
  highlights: string[]
  topics: string[]
  youtubePlaylistUrl: string
  chapters: CourseChapter[]
  order: number
  status: 'live' | 'draft'
  published: boolean
  totalStudents: number
  totalVideos: number
  totalPdfs: number
  createdAt: string
  updatedAt: string
  publishedAt?: string | null
  contents?: CourseContentItem[]
}

export interface TestRecord {
  id: string
  title: string
  courseId: string
  courseName: string
  chapter: string
  totalQuestions: number
  totalMarks: number
  durationMinutes: number
  status: 'active' | 'draft' | 'archived'
  scheduledDate: string
  attemptsCount: number
  averageScore: number
  createdAt?: string
  updatedAt?: string
}
