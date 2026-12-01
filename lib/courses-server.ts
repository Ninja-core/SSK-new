import { Readable } from 'stream'
import { pipeline } from 'stream/promises'
import { getServerFirestore, getServerStorage, FieldValue, STORAGE_BUCKET } from '@/lib/firebase-server'
import type {
  CourseChapter,
  CourseContentCategory,
  CourseContentItem,
  CourseContentType,
  CourseRecord,
  TestRecord,
} from '@/lib/course-types'

const COURSES_COLLECTION = 'courses'
const TESTS_COLLECTION = 'tests'
const SEED_STATUS_DOC = 'settings/seedStatus'
const DEFAULT_SEED_COURSE_IDS = ['physical', 'organic', 'inorganic', 'complete']
const DEFAULT_SEED_TEST_IDS = ['test_01', 'test_02', 'test_03', 'test_04']

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

export function sanitizeSegment(str: string): string {
  return (
    str
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 48)
      .replace(/^-|-$/g, '') || 'general'
  )
}

export function parseNumericPrice(input: string | number | undefined, fallback = 0): number {
  if (typeof input === 'number' && Number.isFinite(input)) return Math.max(0, Math.round(input))
  if (typeof input === 'string') {
    const digits = input.replace(/[^0-9]/g, '')
    if (digits) return Math.max(0, parseInt(digits, 10))
  }
  return fallback
}

export function formatRupees(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0
  return `₹${safe.toLocaleString('en-IN')}`
}

export function computeDiscountLabel(originalAmount: number, discountedAmount: number, customLabel?: string): string {
  if (customLabel && customLabel.trim()) return customLabel.trim()
  if (originalAmount > 0 && discountedAmount >= 0 && originalAmount > discountedAmount) {
    const pct = Math.round(((originalAmount - discountedAmount) / originalAmount) * 100)
    return `${pct}% OFF`
  }
  return ''
}

function serializeTimestamp(val: any): string {
  if (!val) return new Date().toISOString()
  if (typeof val === 'string') return val
  if (typeof val?.toDate === 'function') return val.toDate().toISOString()
  return new Date().toISOString()
}

function normalizeCourseDoc(docId: string, data: Record<string, any>, contents?: CourseContentItem[]): CourseRecord {
  const price = parseNumericPrice(data.price, 4999)
  const originalPriceAmount = parseNumericPrice(data.originalPriceAmount ?? data.originalPrice, price)
  const published = typeof data.published === 'boolean' ? data.published : data.status === 'live'
  const status: 'live' | 'draft' = published ? 'live' : 'draft'
  const chapters: CourseChapter[] = Array.isArray(data.chapters)
    ? data.chapters
        .map((ch: any, idx: number) => ({
          id: String(ch.id || `chap_${idx + 1}`),
          title: String(ch.title || `Chapter ${idx + 1}`),
          description: ch.description ? String(ch.description) : '',
          order: typeof ch.order === 'number' ? ch.order : idx + 1,
        }))
        .sort((a, b) => a.order - b.order)
    : []

  const videoCount = contents
    ? contents.filter((c) => c.type === 'video').length
    : Number(data.totalVideos || 0)
  const pdfCount = contents
    ? contents.filter((c) => c.type === 'pdf').length
    : Number(data.totalPdfs || 0)

  return {
    id: docId,
    number: String(data.number || '01'),
    name: String(data.name || 'Untitled Course'),
    eyebrow: String(data.eyebrow || 'CLASS 11th & 12th'),
    tag: String(data.tag || 'Structured Curriculum'),
    image: String(data.image || '/image4.jpg'),
    imageStoragePath: data.imageStoragePath ? String(data.imageStoragePath) : undefined,
    price,
    formattedPrice: String(data.formattedPrice || formatRupees(price)),
    originalPriceAmount,
    originalPrice: String(data.originalPrice || formatRupees(originalPriceAmount)),
    discount: String(data.discount ?? computeDiscountLabel(originalPriceAmount, price)),
    paymentUrl: typeof data.paymentUrl === 'string' ? data.paymentUrl.trim() : '',
    cardBg: String(data.cardBg || '#E8F0FE'),
    accentColor: String(data.accentColor || '#5277C3'),
    borderColor: String(data.borderColor || '#C7D9FA'),
    pillBg: String(data.pillBg || '#D6E4FC'),
    pillText: String(data.pillText || '#2C4F9E'),
    buttonBg: String(data.buttonBg || '#12372A'),
    buttonHoverBg: String(data.buttonHoverBg || '#1C4B3A'),
    schedulePill: String(data.schedulePill || 'Target Boards & Entrances'),
    doubtPill: String(data.doubtPill || '1:1 Doubt Solving'),
    description: String(data.description || ''),
    highlights: Array.isArray(data.highlights) ? data.highlights.map(String) : [],
    topics: Array.isArray(data.topics) ? data.topics.map(String) : [],
    youtubePlaylistUrl: String(data.youtubePlaylistUrl || ''),
    chapters,
    order: typeof data.order === 'number' ? data.order : parseInt(String(data.number || '1'), 10) || 1,
    status,
    published,
    totalStudents: Number(data.totalStudents || 0),
    totalVideos: videoCount,
    totalPdfs: pdfCount,
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
    publishedAt: data.publishedAt ? serializeTimestamp(data.publishedAt) : null,
    ...(contents ? { contents } : {}),
  }
}

function normalizeContentDoc(docId: string, courseId: string, data: Record<string, any>): CourseContentItem {
  const type: CourseContentType = data.type === 'video' ? 'video' : 'pdf'
  const category: CourseContentCategory =
    data.contentCategory || (type === 'video' ? 'Video' : 'PDF')
  const isFreePreview = typeof data.isFreePreview === 'boolean' ? data.isFreePreview : false
  const price = parseNumericPrice(data.price, 0)
  const originalPrice = parseNumericPrice(data.originalPrice, price)
  return {
    id: docId,
    courseId,
    chapterId: String(data.chapterId || 'chap_1'),
    chapterTitle: String(data.chapterTitle || 'Module 1'),
    type,
    contentCategory: category,
    title: String(data.title || data.originalFileName || 'Untitled Material'),
    description: String(data.description || ''),
    fileName: String(data.fileName || data.originalFileName || 'file'),
    originalFileName: String(data.originalFileName || data.fileName || 'file'),
    storagePath: String(data.storagePath || ''),
    storageBucket: String(data.storageBucket || STORAGE_BUCKET),
    mimeType: String(data.mimeType || (type === 'video' ? 'video/mp4' : 'application/pdf')),
    fileSize: Number(data.fileSize || 0),
    fileSizeFormatted: String(data.fileSizeFormatted || formatBytes(Number(data.fileSize || 0))),
    duration: data.duration ? String(data.duration) : undefined,
    pages: typeof data.pages === 'number' ? data.pages : undefined,
    order: typeof data.order === 'number' ? data.order : 1,
    isFreePreview,
    price,
    originalPrice,
    paymentUrl: typeof data.paymentUrl === 'string' ? data.paymentUrl.trim() : '',
    allowDownload: typeof data.allowDownload === 'boolean' ? data.allowDownload : type === 'pdf',
    published: typeof data.published === 'boolean' ? data.published : true,
    uploadedBy: String(data.uploadedBy || 'sskadmin'),
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  }
}

export async function ensureCoursesSeeded(): Promise<void> {
  const db = await getServerFirestore()
  const seedRef = db.doc(SEED_STATUS_DOC)
  const seedSnap = await seedRef.get()
  if (seedSnap.exists && seedSnap.data()?.defaultsClearedV1) {
    return
  }

  // One-time cleanup of untouched auto-seeded sample courses so the admin panel starts fresh
  for (const id of DEFAULT_SEED_COURSE_IDS) {
    const courseRef = db.collection(COURSES_COLLECTION).doc(id)
    const snap = await courseRef.get()
    if (!snap.exists) continue
    const data = snap.data() || {}
    const contentsSnap = await courseRef.collection('contents').limit(1).get()
    const hasUploadedContent = !contentsSnap.empty
    const hasCustomPayment = Boolean(data.paymentUrl && String(data.paymentUrl).trim())
    if (!hasUploadedContent && !hasCustomPayment) {
      await courseRef.delete()
    }
  }

  await seedRef.set({ coursesSeeded: true, defaultsClearedV1: true }, { merge: true })
}

export async function listCourseContents(
  courseId: string,
  options: { includeDrafts?: boolean } = {}
): Promise<CourseContentItem[]> {
  const db = await getServerFirestore()
  const snap = await db
    .collection(COURSES_COLLECTION)
    .doc(courseId)
    .collection('contents')
    .orderBy('order', 'asc')
    .get()

  let items = snap.docs.map((doc) => normalizeContentDoc(doc.id, courseId, doc.data()))
  if (!options.includeDrafts) {
    items = items.filter((item) => item.published)
  }
  return items
}

export async function listCourses(
  options: { includeDrafts?: boolean; includeContents?: boolean } = {}
): Promise<CourseRecord[]> {
  await ensureCoursesSeeded()
  const db = await getServerFirestore()
  const snap = await db.collection(COURSES_COLLECTION).orderBy('order', 'asc').get()

  const courses: CourseRecord[] = []
  for (const doc of snap.docs) {
    const data = doc.data()
    const isPublished = typeof data.published === 'boolean' ? data.published : data.status === 'live'
    if (!options.includeDrafts && !isPublished) {
      continue
    }

    let contents: CourseContentItem[] | undefined
    if (options.includeContents) {
      contents = await listCourseContents(doc.id, { includeDrafts: options.includeDrafts })
    }
    courses.push(normalizeCourseDoc(doc.id, data, contents))
  }

  return courses
}

export async function getCourseById(
  courseId: string,
  options: { includeDrafts?: boolean; includeContents?: boolean } = {}
): Promise<CourseRecord | null> {
  await ensureCoursesSeeded()
  const db = await getServerFirestore()
  const snap = await db.collection(COURSES_COLLECTION).doc(courseId).get()
  if (!snap.exists) return null

  const data = snap.data()!
  const isPublished = typeof data.published === 'boolean' ? data.published : data.status === 'live'
  if (!options.includeDrafts && !isPublished) {
    return null
  }

  let contents: CourseContentItem[] | undefined
  if (options.includeContents !== false) {
    contents = await listCourseContents(courseId, { includeDrafts: options.includeDrafts })
  }

  return normalizeCourseDoc(snap.id, data, contents)
}

export async function createCourse(input: Partial<CourseRecord>): Promise<CourseRecord> {
  await ensureCoursesSeeded()
  const db = await getServerFirestore()

  const existing = await db.collection(COURSES_COLLECTION).get()
  const nextOrder = existing.size + 1

  const name = String(input.name || '').trim()
  if (!name) {
    throw new Error('Course title is required.')
  }

  const baseSlug = sanitizeSegment(name)
  let candidateId = input.id ? sanitizeSegment(input.id) : baseSlug
  const existingDoc = await db.collection(COURSES_COLLECTION).doc(candidateId).get()
  if (existingDoc.exists) {
    candidateId = `${baseSlug}-${Date.now().toString(36).slice(-4)}`
  }

  const price = parseNumericPrice(input.price, 0)
  const originalPriceAmount = parseNumericPrice(input.originalPriceAmount ?? input.originalPrice, price)
  const formattedPrice = price > 0 ? formatRupees(price) : 'Free / Per Lesson'
  const originalPrice = originalPriceAmount > 0 ? formatRupees(originalPriceAmount) : ''
  const discount = computeDiscountLabel(originalPriceAmount, price, input.discount)

  const topics = Array.isArray(input.topics)
    ? input.topics.map((t) => String(t).trim()).filter(Boolean)
    : []

  const chapters: CourseChapter[] =
    Array.isArray(input.chapters) && input.chapters.length > 0
      ? input.chapters.map((ch, idx) => ({
          id: ch.id || `chap_${Date.now()}_${idx + 1}`,
          title: String(ch.title || `Module ${idx + 1}`).trim(),
          description: ch.description ? String(ch.description).trim() : '',
          order: idx + 1,
        }))
      : [{ id: 'chap_1', title: 'Chapter 1: Core Concepts', description: '', order: 1 }]

  const published = input.published ?? input.status === 'live'
  const status: 'live' | 'draft' = published ? 'live' : 'draft'

  const payload = {
    id: candidateId,
    number: input.number || String(nextOrder).padStart(2, '0'),
    name,
    eyebrow: String(input.eyebrow || 'CLASS 11th & 12th').trim(),
    tag: String(input.tag || 'Structured Concept Mastery').trim(),
    image: String(input.image || '/image4.jpg').trim(),
    price,
    formattedPrice,
    originalPriceAmount,
    originalPrice,
    discount,
    paymentUrl: String(input.paymentUrl || '').trim(),
    cardBg: String(input.cardBg || '#FFFDF8'),
    accentColor: String(input.accentColor || '#12372A'),
    borderColor: String(input.borderColor || '#DED5C5'),
    pillBg: String(input.pillBg || '#EBE3D5'),
    pillText: String(input.pillText || '#12372A'),
    buttonBg: String(input.buttonBg || '#12372A'),
    buttonHoverBg: String(input.buttonHoverBg || '#1C4B3A'),
    schedulePill: String(input.schedulePill || 'Recorded & Notes'),
    doubtPill: String(input.doubtPill || '1:1 Doubt Solving'),
    description: String(input.description || '').trim(),
    highlights: Array.isArray(input.highlights)
      ? input.highlights.map((h) => String(h).trim()).filter(Boolean)
      : [],
    topics,
    youtubePlaylistUrl: String(input.youtubePlaylistUrl || '').trim(),
    chapters,
    order: nextOrder,
    status,
    published,
    totalStudents: Number(input.totalStudents || 0),
    totalVideos: 0,
    totalPdfs: 0,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
    publishedAt: published ? FieldValue.serverTimestamp() : null,
  }

  await db.collection(COURSES_COLLECTION).doc(candidateId).set(payload)
  const saved = await getCourseById(candidateId, { includeDrafts: true, includeContents: true })
  if (!saved) {
    throw new Error('Course was saved but could not be reloaded.')
  }
  return saved
}

export async function updateCourse(
  courseId: string,
  updates: Partial<CourseRecord>
): Promise<CourseRecord> {
  await ensureCoursesSeeded()
  const db = await getServerFirestore()
  const ref = db.collection(COURSES_COLLECTION).doc(courseId)
  const snap = await ref.get()
  if (!snap.exists) {
    throw new Error('Course not found.')
  }

  const current = normalizeCourseDoc(snap.id, snap.data()!)
  const price = updates.price !== undefined ? parseNumericPrice(updates.price, current.price) : current.price
  const originalPriceAmount =
    updates.originalPriceAmount !== undefined || updates.originalPrice !== undefined
      ? parseNumericPrice(updates.originalPriceAmount ?? updates.originalPrice, current.originalPriceAmount)
      : current.originalPriceAmount

  const nextPublished =
    typeof updates.published === 'boolean'
      ? updates.published
      : updates.status !== undefined
        ? updates.status === 'live'
        : current.published

  const payload: Record<string, any> = {
    updatedAt: FieldValue.serverTimestamp(),
  }

  if (updates.name !== undefined) {
    const trimmed = String(updates.name).trim()
    if (!trimmed) throw new Error('Course title cannot be empty.')
    payload.name = trimmed
  }
  if (updates.eyebrow !== undefined) payload.eyebrow = String(updates.eyebrow).trim()
  if (updates.tag !== undefined) payload.tag = String(updates.tag).trim()
  if (updates.number !== undefined) payload.number = String(updates.number).trim()
  if (updates.description !== undefined) payload.description = String(updates.description).trim()
  if (updates.youtubePlaylistUrl !== undefined) payload.youtubePlaylistUrl = String(updates.youtubePlaylistUrl).trim()
  if (updates.paymentUrl !== undefined) payload.paymentUrl = String(updates.paymentUrl).trim()
  if (updates.schedulePill !== undefined) payload.schedulePill = String(updates.schedulePill).trim()
  if (updates.doubtPill !== undefined) payload.doubtPill = String(updates.doubtPill).trim()
  if (updates.image !== undefined) payload.image = String(updates.image).trim()
  if (updates.cardBg !== undefined) payload.cardBg = String(updates.cardBg)
  if (updates.accentColor !== undefined) payload.accentColor = String(updates.accentColor)
  if (updates.borderColor !== undefined) payload.borderColor = String(updates.borderColor)
  if (updates.pillBg !== undefined) payload.pillBg = String(updates.pillBg)
  if (updates.pillText !== undefined) payload.pillText = String(updates.pillText)
  if (updates.buttonBg !== undefined) payload.buttonBg = String(updates.buttonBg)
  if (updates.buttonHoverBg !== undefined) payload.buttonHoverBg = String(updates.buttonHoverBg)
  if (Array.isArray(updates.highlights)) {
    payload.highlights = updates.highlights.map((h) => String(h).trim()).filter(Boolean)
  }
  if (Array.isArray(updates.topics)) {
    payload.topics = updates.topics.map((t) => String(t).trim()).filter(Boolean)
  }
  if (Array.isArray(updates.chapters)) {
    payload.chapters = updates.chapters.map((ch, idx) => ({
      id: String(ch.id || `chap_${idx + 1}`),
      title: String(ch.title || `Module ${idx + 1}`).trim(),
      description: ch.description ? String(ch.description).trim() : '',
      order: idx + 1,
    }))
  }

  payload.price = price
  payload.formattedPrice = formatRupees(price)
  payload.originalPriceAmount = originalPriceAmount
  payload.originalPrice = formatRupees(originalPriceAmount)
  payload.discount = computeDiscountLabel(
    originalPriceAmount,
    price,
    updates.discount !== undefined ? updates.discount : current.discount
  )

  payload.published = nextPublished
  payload.status = nextPublished ? 'live' : 'draft'
  if (nextPublished && !current.published) {
    payload.publishedAt = FieldValue.serverTimestamp()
  }

  await ref.update(payload)

  // If chapters were renamed, sync chapterTitle on content items cleanly
  if (Array.isArray(updates.chapters)) {
    const chapterMap = new Map(payload.chapters.map((c: CourseChapter) => [c.id, c.title]))
    const contentsSnap = await ref.collection('contents').get()
    if (!contentsSnap.empty) {
      const batch = db.batch()
      let touched = false
      contentsSnap.docs.forEach((doc) => {
        const data = doc.data()
        const newTitle = chapterMap.get(data.chapterId)
        if (newTitle && newTitle !== data.chapterTitle) {
          batch.update(doc.ref, { chapterTitle: newTitle })
          touched = true
        }
      })
      if (touched) await batch.commit()
    }
  }

  const updated = await getCourseById(courseId, { includeDrafts: true, includeContents: true })
  if (!updated) throw new Error('Failed to reload updated course.')
  return updated
}

export async function deleteCourse(courseId: string): Promise<void> {
  const db = await getServerFirestore()
  const { bucket } = await getServerStorage()
  const courseRef = db.collection(COURSES_COLLECTION).doc(courseId)
  const courseSnap = await courseRef.get()

  if (!courseSnap.exists) {
    throw new Error('Course not found.')
  }

  const courseData = courseSnap.data()!

  // 1. Delete all content files in Storage & subcollection docs in Firestore
  const contentsSnap = await courseRef.collection('contents').get()
  const batch = db.batch()
  for (const doc of contentsSnap.docs) {
    const data = doc.data()
    if (data.storagePath) {
      await bucket.file(data.storagePath).delete({ ignoreNotFound: true }).catch(() => {})
    }
    batch.delete(doc.ref)
  }

  // 2. Delete uploaded course thumbnail if stored in Firebase Storage
  if (courseData.imageStoragePath) {
    await bucket.file(courseData.imageStoragePath).delete({ ignoreNotFound: true }).catch(() => {})
  }

  batch.delete(courseRef)
  await batch.commit()
}

export async function uploadCourseThumbnail(
  courseId: string,
  file: File
): Promise<CourseRecord> {
  const ext = (file.name.split('.').pop() || '').toLowerCase()
  if (!['png', 'jpg', 'jpeg', 'webp'].includes(ext) && !file.type.startsWith('image/')) {
    throw new Error('Invalid image format. Supported: PNG, JPG, JPEG, WebP.')
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Thumbnail image exceeds the 10 MB size limit.')
  }

  const db = await getServerFirestore()
  const { bucket } = await getServerStorage()
  const courseRef = db.collection(COURSES_COLLECTION).doc(courseId)
  const courseSnap = await courseRef.get()
  if (!courseSnap.exists) {
    throw new Error('Course not found.')
  }

  const oldPath = courseSnap.data()?.imageStoragePath
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const storagePath = `courses/${sanitizeSegment(courseId)}/thumbnail/${Date.now()}_${safeName}`
  const buffer = Buffer.from(await file.arrayBuffer())

  const storageFile = bucket.file(storagePath)
  await storageFile.save(buffer, {
    contentType: file.type || 'image/jpeg',
    resumable: false,
  })

  try {
    const publicThumbnailUrl = `/api/courses/${encodeURIComponent(courseId)}/thumbnail?v=${Date.now()}`
    await courseRef.update({
      image: publicThumbnailUrl,
      imageStoragePath: storagePath,
      updatedAt: FieldValue.serverTimestamp(),
    })
  } catch (err) {
    await storageFile.delete({ ignoreNotFound: true }).catch(() => {})
    throw err
  }

  if (oldPath && oldPath !== storagePath) {
    await bucket.file(oldPath).delete({ ignoreNotFound: true }).catch(() => {})
  }

  const updated = await getCourseById(courseId, { includeDrafts: true, includeContents: true })
  if (!updated) throw new Error('Failed to reload course after thumbnail upload.')
  return updated
}

async function recalculateCourseCounts(courseId: string): Promise<void> {
  const db = await getServerFirestore()
  const courseRef = db.collection(COURSES_COLLECTION).doc(courseId)
  const snap = await courseRef.collection('contents').get()
  let totalVideos = 0
  let totalPdfs = 0
  snap.docs.forEach((d) => {
    if (d.data().type === 'video') totalVideos += 1
    else totalPdfs += 1
  })
  await courseRef.update({
    totalVideos,
    totalPdfs,
    updatedAt: FieldValue.serverTimestamp(),
  })
}

export function validateCourseUploadMeta(params: {
  fileName: string
  mimeType: string
  fileSize: number
  type: CourseContentType
}): void {
  const ext = (params.fileName.split('.').pop() || '').toLowerCase()
  if (params.type === 'video') {
    const validVideoExts = ['mp4', 'mov', 'webm', 'mkv', 'm4v']
    if (!validVideoExts.includes(ext) && !params.mimeType.startsWith('video/')) {
      throw new Error('Invalid video format. Supported formats: MP4, MOV, WebM, MKV.')
    }
    if (params.fileSize > 500 * 1024 * 1024) {
      throw new Error('Video file size exceeds the 500 MB limit.')
    }
  } else {
    const validDocExts = ['pdf', 'doc', 'docx', 'ppt', 'pptx']
    if (!validDocExts.includes(ext) && params.mimeType !== 'application/pdf') {
      throw new Error('Invalid document format. Supported formats: PDF, DOC, DOCX, PPT, PPTX.')
    }
    if (params.fileSize > 50 * 1024 * 1024) {
      throw new Error('Document file size exceeds the 50 MB limit.')
    }
  }
}

export function validateCourseUploadFile(file: File, type: CourseContentType): void {
  validateCourseUploadMeta({
    fileName: file.name,
    mimeType: file.type,
    fileSize: file.size,
    type,
  })
}

export async function createContentUploadSession(params: {
  courseId: string
  chapterId: string
  type: CourseContentType
  fileName: string
  mimeType: string
  fileSize: number
  origin?: string
}): Promise<{ sessionUri: string; storagePath: string }> {
  validateCourseUploadMeta({
    fileName: params.fileName,
    mimeType: params.mimeType,
    fileSize: params.fileSize,
    type: params.type,
  })

  const db = await getServerFirestore()
  const courseSnap = await db.collection(COURSES_COLLECTION).doc(params.courseId).get()
  if (!courseSnap.exists) {
    throw new Error('Target course not found.')
  }

  const safeFileName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')
  const storagePath = `courses/${sanitizeSegment(params.courseId)}/${sanitizeSegment(params.chapterId)}/${params.type}/${Date.now()}_${safeFileName}`

  const { bucket } = await getServerStorage()
  const storageFile = bucket.file(storagePath)
  const [sessionUri] = await storageFile.createResumableUpload({
    ...(params.origin ? { origin: params.origin } : {}),
    metadata: {
      contentType: params.mimeType || (params.type === 'video' ? 'video/mp4' : 'application/pdf'),
    },
  })

  return { sessionUri, storagePath }
}

export async function registerUploadedCourseContent(params: {
  courseId: string
  chapterId: string
  chapterTitle?: string
  type: CourseContentType
  contentCategory?: CourseContentCategory
  title: string
  description?: string
  duration?: string
  pages?: number
  isFreePreview?: boolean
  price?: number
  originalPrice?: number
  paymentUrl?: string
  allowDownload?: boolean
  published?: boolean
  uploadedBy: string
  storagePath: string
  fileName: string
  mimeType: string
  fileSize: number
  replaceContentId?: string
}): Promise<CourseContentItem> {
  const { courseId, type, storagePath } = params
  const title = params.title.trim()
  if (!title) {
    throw new Error('Title is required.')
  }

  const db = await getServerFirestore()
  const { bucket } = await getServerStorage()
  const courseRef = db.collection(COURSES_COLLECTION).doc(courseId)
  const courseSnap = await courseRef.get()
  if (!courseSnap.exists) {
    throw new Error('Target course not found.')
  }

  const storageFile = bucket.file(storagePath)
  const [exists] = await storageFile.exists()
  if (!exists) {
    throw new Error('Uploaded file was not found in Firebase Storage. Please retry upload.')
  }

  if (params.replaceContentId) {
    const contentRef = courseRef.collection('contents').doc(params.replaceContentId)
    const snap = await contentRef.get()
    if (!snap.exists) {
      throw new Error('Target material to replace was not found.')
    }
    const oldPath = snap.data()?.storagePath
    await contentRef.update({
      fileName: params.fileName,
      originalFileName: params.fileName,
      storagePath,
      storageBucket: STORAGE_BUCKET,
      mimeType: params.mimeType || (type === 'video' ? 'video/mp4' : 'application/pdf'),
      fileSize: params.fileSize,
      fileSizeFormatted: formatBytes(params.fileSize),
      uploadedBy: params.uploadedBy || 'sskadmin',
      updatedAt: FieldValue.serverTimestamp(),
    })

    if (oldPath && oldPath !== storagePath) {
      await bucket.file(oldPath).delete({ ignoreNotFound: true }).catch(() => {})
    }

    const updatedSnap = await contentRef.get()
    return normalizeContentDoc(updatedSnap.id, courseId, updatedSnap.data()!)
  }

  const courseData = courseSnap.data()!
  const chapters: CourseChapter[] = Array.isArray(courseData.chapters) ? [...courseData.chapters] : []
  const existingContentsSnap = await courseRef.collection('contents').get()

  const desiredTitle = (params.chapterTitle || '').trim()
  let matchedChapter = desiredTitle
    ? chapters.find((c) => c.title.trim().toLowerCase() === desiredTitle.toLowerCase())
    : chapters.find((c) => c.id === params.chapterId)

  let chapterId = matchedChapter?.id || ''
  let chapterTitle = matchedChapter?.title || desiredTitle || 'Chapter 1'

  if (!matchedChapter) {
    if (
      desiredTitle &&
      chapters.length === 1 &&
      chapters[0].id === 'chap_1' &&
      chapters[0].title === 'Chapter 1: Core Concepts' &&
      existingContentsSnap.empty
    ) {
      chapters[0] = { ...chapters[0], title: desiredTitle }
      chapterId = chapters[0].id
      chapterTitle = desiredTitle
    } else {
      chapterId = `chap_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`
      chapters.push({
        id: chapterId,
        title: chapterTitle,
        description: '',
        order: chapters.length + 1,
      })
    }
    await courseRef.update({ chapters, updatedAt: FieldValue.serverTimestamp() })
  }

  const maxOrder = existingContentsSnap.docs.reduce(
    (max, doc) => Math.max(max, Number(doc.data().order || 0)),
    0
  )

  const contentId = `cnt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  const contentRef = courseRef.collection('contents').doc(contentId)
  const isFreePreview = Boolean(params.isFreePreview)
  const price = isFreePreview ? 0 : parseNumericPrice(params.price, 0)
  const originalPrice = isFreePreview ? 0 : parseNumericPrice(params.originalPrice, price)

  const docPayload = {
    id: contentId,
    courseId,
    chapterId,
    chapterTitle,
    type,
    contentCategory: params.contentCategory || (type === 'video' ? 'Video' : 'PDF'),
    title,
    description: String(params.description || '').trim(),
    fileName: params.fileName,
    originalFileName: params.fileName,
    storagePath,
    storageBucket: STORAGE_BUCKET,
    mimeType: params.mimeType || (type === 'video' ? 'video/mp4' : 'application/pdf'),
    fileSize: params.fileSize,
    fileSizeFormatted: formatBytes(params.fileSize),
    duration: params.duration?.trim() || '',
    pages: typeof params.pages === 'number' ? params.pages : null,
    order: maxOrder + 1,
    isFreePreview,
    price,
    originalPrice,
    paymentUrl: isFreePreview ? '' : String(params.paymentUrl || '').trim(),
    allowDownload: params.allowDownload ?? type === 'pdf',
    published: params.published ?? true,
    uploadedBy: params.uploadedBy || 'sskadmin',
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  }

  try {
    await contentRef.set(docPayload)
    await recalculateCourseCounts(courseId)
  } catch (err) {
    await storageFile.delete({ ignoreNotFound: true }).catch(() => {})
    throw err
  }

  const savedSnap = await contentRef.get()
  return normalizeContentDoc(savedSnap.id, courseId, savedSnap.data()!)
}

export async function uploadCourseContent(params: {
  courseId: string
  chapterId: string
  chapterTitle?: string
  type: CourseContentType
  contentCategory?: CourseContentCategory
  title: string
  description?: string
  duration?: string
  pages?: number
  isFreePreview?: boolean
  price?: number
  originalPrice?: number
  paymentUrl?: string
  allowDownload?: boolean
  published?: boolean
  uploadedBy: string
  file: File
}): Promise<CourseContentItem> {
  const { courseId, file, type } = params
  validateCourseUploadFile(file, type)

  const title = params.title.trim()
  if (!title) {
    throw new Error('Content title is required.')
  }

  const db = await getServerFirestore()
  const { bucket } = await getServerStorage()
  const courseRef = db.collection(COURSES_COLLECTION).doc(courseId)
  const courseSnap = await courseRef.get()
  if (!courseSnap.exists) {
    throw new Error('Target course not found.')
  }

  const courseData = courseSnap.data()!
  const chapters: CourseChapter[] = Array.isArray(courseData.chapters) ? courseData.chapters : []
  const matchedChapter = chapters.find((c) => c.id === params.chapterId)
  const chapterId = matchedChapter?.id || params.chapterId || 'chap_1'

  const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const uniqueName = `${Date.now()}_${safeFileName}`
  const storagePath = `courses/${sanitizeSegment(courseId)}/${sanitizeSegment(chapterId)}/${type}/${uniqueName}`
  const storageFile = bucket.file(storagePath)

  // Stream file directly into Firebase Storage without buffering entire video in RAM
  const webStream = file.stream()
  const nodeReadable = Readable.fromWeb(webStream as any)
  const writeStream = storageFile.createWriteStream({
    resumable: file.size > 4 * 1024 * 1024,
    contentType: file.type || (type === 'video' ? 'video/mp4' : 'application/pdf'),
    metadata: {
      metadata: {
        courseId,
        chapterId,
        type,
        title,
        originalFileName: file.name,
        uploadedBy: params.uploadedBy,
      },
    },
  })

  await pipeline(nodeReadable, writeStream)

  return await registerUploadedCourseContent({
    courseId,
    chapterId,
    chapterTitle: params.chapterTitle,
    type,
    contentCategory: params.contentCategory,
    title,
    description: params.description,
    duration: params.duration,
    pages: params.pages,
    isFreePreview: params.isFreePreview,
    price: params.price,
    originalPrice: params.originalPrice,
    paymentUrl: params.paymentUrl,
    allowDownload: params.allowDownload,
    published: params.published,
    uploadedBy: params.uploadedBy,
    storagePath,
    fileName: file.name,
    mimeType: file.type || (type === 'video' ? 'video/mp4' : 'application/pdf'),
    fileSize: file.size,
  })
}

export async function replaceCourseContentFile(params: {
  courseId: string
  contentId: string
  file: File
  uploadedBy: string
}): Promise<CourseContentItem> {
  const { courseId, contentId, file } = params
  const db = await getServerFirestore()
  const { bucket } = await getServerStorage()

  const contentRef = db.collection(COURSES_COLLECTION).doc(courseId).collection('contents').doc(contentId)
  const snap = await contentRef.get()
  if (!snap.exists) {
    throw new Error('Course content item not found.')
  }

  const existing = normalizeContentDoc(snap.id, courseId, snap.data()!)
  validateCourseUploadFile(file, existing.type)

  const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const newStoragePath = `courses/${sanitizeSegment(courseId)}/${sanitizeSegment(existing.chapterId)}/${existing.type}/${Date.now()}_${safeFileName}`
  const newStorageFile = bucket.file(newStoragePath)
  const webStream = file.stream()
  const nodeReadable = Readable.fromWeb(webStream as any)
  const writeStream = newStorageFile.createWriteStream({
    resumable: file.size > 4 * 1024 * 1024,
    contentType: file.type || existing.mimeType,
    metadata: {
      metadata: {
        courseId,
        chapterId: existing.chapterId,
        type: existing.type,
        title: existing.title,
        originalFileName: file.name,
        uploadedBy: params.uploadedBy,
      },
    },
  })
  await pipeline(nodeReadable, writeStream)

  try {
    await contentRef.update({
      fileName: file.name,
      originalFileName: file.name,
      storagePath: newStoragePath,
      storageBucket: STORAGE_BUCKET,
      mimeType: file.type || existing.mimeType,
      fileSize: file.size,
      fileSizeFormatted: formatBytes(file.size),
      uploadedBy: params.uploadedBy,
      updatedAt: FieldValue.serverTimestamp(),
    })
  } catch (err) {
    await newStorageFile.delete({ ignoreNotFound: true }).catch(() => {})
    throw err
  }

  // Remove replaced file from Storage
  if (existing.storagePath && existing.storagePath !== newStoragePath) {
    await bucket.file(existing.storagePath).delete({ ignoreNotFound: true }).catch(() => {})
  }

  const updatedSnap = await contentRef.get()
  return normalizeContentDoc(updatedSnap.id, courseId, updatedSnap.data()!)
}

export async function updateCourseContentMeta(
  courseId: string,
  contentId: string,
  updates: Partial<CourseContentItem>
): Promise<CourseContentItem> {
  const db = await getServerFirestore()
  const courseRef = db.collection(COURSES_COLLECTION).doc(courseId)
  const contentRef = courseRef.collection('contents').doc(contentId)
  const snap = await contentRef.get()
  if (!snap.exists) {
    throw new Error('Course content item not found.')
  }

  const payload: Record<string, any> = {
    updatedAt: FieldValue.serverTimestamp(),
  }

  if (updates.title !== undefined) {
    const trimmed = String(updates.title).trim()
    if (!trimmed) throw new Error('Title cannot be empty.')
    payload.title = trimmed
  }
  if (updates.description !== undefined) payload.description = String(updates.description).trim()
  if (updates.contentCategory !== undefined) payload.contentCategory = updates.contentCategory
  if (updates.duration !== undefined) payload.duration = String(updates.duration).trim()
  if (updates.pages !== undefined) payload.pages = updates.pages
  if (typeof updates.isFreePreview === 'boolean') payload.isFreePreview = updates.isFreePreview
  if (updates.price !== undefined) payload.price = parseNumericPrice(updates.price, 0)
  if (updates.originalPrice !== undefined) payload.originalPrice = parseNumericPrice(updates.originalPrice, 0)
  if (updates.paymentUrl !== undefined) payload.paymentUrl = String(updates.paymentUrl).trim()
  if (typeof updates.allowDownload === 'boolean') payload.allowDownload = updates.allowDownload
  if (typeof updates.published === 'boolean') payload.published = updates.published
  if (typeof updates.order === 'number') payload.order = updates.order
  if (updates.chapterTitle !== undefined) {
    const desiredTitle = String(updates.chapterTitle).trim()
    if (desiredTitle) {
      const courseSnap = await courseRef.get()
      const chapters: CourseChapter[] = Array.isArray(courseSnap.data()?.chapters)
        ? [...courseSnap.data()!.chapters]
        : []
      let matched = chapters.find((c) => c.title.trim().toLowerCase() === desiredTitle.toLowerCase())
      if (!matched) {
        matched = {
          id: `chap_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          title: desiredTitle,
          description: '',
          order: chapters.length + 1,
        }
        chapters.push(matched)
        await courseRef.update({ chapters, updatedAt: FieldValue.serverTimestamp() })
      }
      payload.chapterId = matched.id
      payload.chapterTitle = matched.title
    }
  } else if (updates.chapterId !== undefined) {
    payload.chapterId = updates.chapterId
    const courseSnap = await courseRef.get()
    const chapters: CourseChapter[] = courseSnap.data()?.chapters || []
    const match = chapters.find((c) => c.id === updates.chapterId)
    if (match) payload.chapterTitle = match.title
  }

  await contentRef.update(payload)
  const updatedSnap = await contentRef.get()
  return normalizeContentDoc(updatedSnap.id, courseId, updatedSnap.data()!)
}

export async function reorderCourseContents(
  courseId: string,
  orderedItems: Array<{ id: string; chapterId?: string; chapterTitle?: string; order: number }>
): Promise<void> {
  const db = await getServerFirestore()
  const contentsCol = db.collection(COURSES_COLLECTION).doc(courseId).collection('contents')
  const batch = db.batch()
  for (const item of orderedItems) {
    const ref = contentsCol.doc(item.id)
    const update: Record<string, any> = {
      order: item.order,
      updatedAt: FieldValue.serverTimestamp(),
    }
    if (item.chapterId !== undefined) update.chapterId = item.chapterId
    if (item.chapterTitle !== undefined) update.chapterTitle = item.chapterTitle
    batch.update(ref, update)
  }
  await batch.commit()
}

export async function deleteCourseContent(courseId: string, contentId: string): Promise<void> {
  const db = await getServerFirestore()
  const { bucket } = await getServerStorage()
  const contentRef = db.collection(COURSES_COLLECTION).doc(courseId).collection('contents').doc(contentId)
  const snap = await contentRef.get()
  if (!snap.exists) {
    throw new Error('Content item not found.')
  }

  const data = snap.data()!
  if (data.storagePath) {
    await bucket.file(data.storagePath).delete({ ignoreNotFound: true }).catch(() => {})
  }

  await contentRef.delete()
  await recalculateCourseCounts(courseId)
}

export async function getCourseContentDoc(
  courseId: string,
  contentId: string
): Promise<CourseContentItem | null> {
  const db = await getServerFirestore()
  const snap = await db
    .collection(COURSES_COLLECTION)
    .doc(courseId)
    .collection('contents')
    .doc(contentId)
    .get()
  if (!snap.exists) return null
  return normalizeContentDoc(snap.id, courseId, snap.data()!)
}

export async function getStorageUsageSummary(): Promise<{
  totalBytes: number
  totalFormatted: string
  fileCount: number
  videoCount: number
  pdfCount: number
}> {
  const courses = await listCourses({ includeDrafts: true, includeContents: true })
  let totalBytes = 0
  let fileCount = 0
  let videoCount = 0
  let pdfCount = 0
  for (const course of courses) {
    for (const item of course.contents || []) {
      totalBytes += item.fileSize || 0
      fileCount += 1
      if (item.type === 'video') videoCount += 1
      else pdfCount += 1
    }
  }
  return {
    totalBytes,
    totalFormatted: formatBytes(totalBytes),
    fileCount,
    videoCount,
    pdfCount,
  }
}

// =======================================================================
// TEST SERIES FIRESTORE CRUD
// =======================================================================
export async function ensureTestsSeeded(): Promise<void> {
  const db = await getServerFirestore()
  const seedRef = db.doc(SEED_STATUS_DOC)
  const seedSnap = await seedRef.get()
  if (seedSnap.exists && seedSnap.data()?.testsClearedV1) {
    return
  }

  // One-time cleanup of auto-seeded sample tests so Test Series starts fresh
  for (const id of DEFAULT_SEED_TEST_IDS) {
    const testRef = db.collection(TESTS_COLLECTION).doc(id)
    const snap = await testRef.get()
    if (snap.exists) {
      await testRef.delete()
    }
  }

  await seedRef.set({ testsSeeded: true, testsClearedV1: true }, { merge: true })
}

export async function listTests(): Promise<TestRecord[]> {
  await ensureTestsSeeded()
  const db = await getServerFirestore()
  const snap = await db.collection(TESTS_COLLECTION).orderBy('scheduledDate', 'desc').get()
  return snap.docs.map((doc) => {
    const d = doc.data()
    return {
      id: doc.id,
      title: String(d.title || 'Untitled Test'),
      courseId: String(d.courseId || 'physical'),
      courseName: String(d.courseName || 'Course'),
      chapter: String(d.chapter || 'All Syllabus'),
      totalQuestions: Number(d.totalQuestions || 30),
      totalMarks: Number(d.totalMarks || 70),
      durationMinutes: Number(d.durationMinutes || 60),
      status: d.status === 'draft' || d.status === 'archived' ? d.status : 'active',
      scheduledDate: String(d.scheduledDate || new Date().toISOString().split('T')[0]),
      attemptsCount: Number(d.attemptsCount || 0),
      averageScore: Number(d.averageScore || 0),
      createdAt: serializeTimestamp(d.createdAt),
      updatedAt: serializeTimestamp(d.updatedAt),
    }
  })
}

export async function saveTestRecord(input: Partial<TestRecord>): Promise<TestRecord> {
  await ensureTestsSeeded()
  const db = await getServerFirestore()
  const id = input.id && input.id.trim() ? input.id.trim() : `test_${Date.now()}`
  const ref = db.collection(TESTS_COLLECTION).doc(id)
  const existing = await ref.get()

  const payload = {
    id,
    title: String(input.title || 'Untitled Test').trim(),
    courseId: String(input.courseId || 'physical'),
    courseName: String(input.courseName || 'Physical Chemistry'),
    chapter: String(input.chapter || 'All Syllabus').trim(),
    totalQuestions: Number(input.totalQuestions || 30),
    totalMarks: Number(input.totalMarks || 70),
    durationMinutes: Number(input.durationMinutes || 60),
    status: input.status === 'draft' || input.status === 'archived' ? input.status : 'active',
    scheduledDate: String(input.scheduledDate || new Date().toISOString().split('T')[0]),
    attemptsCount: Number(input.attemptsCount ?? (existing.exists ? existing.data()?.attemptsCount || 0 : 0)),
    averageScore: Number(input.averageScore ?? (existing.exists ? existing.data()?.averageScore || 0 : 0)),
    updatedAt: FieldValue.serverTimestamp(),
    ...(existing.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
  }

  await ref.set(payload, { merge: true })
  const saved = await ref.get()
  const d = saved.data()!
  return {
    id: saved.id,
    title: d.title,
    courseId: d.courseId,
    courseName: d.courseName,
    chapter: d.chapter,
    totalQuestions: d.totalQuestions,
    totalMarks: d.totalMarks,
    durationMinutes: d.durationMinutes,
    status: d.status,
    scheduledDate: d.scheduledDate,
    attemptsCount: d.attemptsCount,
    averageScore: d.averageScore,
    createdAt: serializeTimestamp(d.createdAt),
    updatedAt: serializeTimestamp(d.updatedAt),
  }
}

export async function deleteTestRecord(id: string): Promise<void> {
  const db = await getServerFirestore()
  await db.collection(TESTS_COLLECTION).doc(id).delete()
}
