import {
  BookOpen,
  Calendar,
  Check,
  Compass,
  Crown,
  ExternalLink,
  KeyRound,
  Lock,
  Luggage,
  Maximize2,
  Plane,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Star,
  Trash2,
  Unlock,
  Volume2,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { COUNTRIES, COUNTRY_LIST } from './data/countries.js'
import {
  initPurchases,
  isProUnlocked,
  purchaseLifetimePro,
  restoreProPurchases,
} from './services/purchaseService.js'

const VALID_PROMO_CODES = ['ASIAGO888', 'ASIAGO2027', 'VIP888']

const STORAGE_COUNTRY = 'asiago_active_country_v1'
const STORAGE_PRO = 'asiago_is_pro_v1'
const STORAGE_CUSTOM = 'asiago_custom_words_v1'
const STORAGE_STARS = 'asiago_stars_v1'
const STORAGE_PACKING = 'asiago_packing_v1'
const STORAGE_DATES = 'asiago_trip_dates_v1'

export default function App() {
  const [countryId, setCountryId] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_COUNTRY)
      return saved && COUNTRIES[saved] ? saved : 'vn'
    } catch {
      return 'vn'
    }
  })

  const [isPro, setIsPro] = useState(() => {
    try {
      return window.localStorage.getItem(STORAGE_PRO) === 'true' || isProUnlocked()
    } catch {
      return false
    }
  })

  const [customWords, setCustomWords] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_CUSTOM)
      const parsed = saved ? JSON.parse(saved) : null
      return parsed && typeof parsed === 'object' ? parsed : { vn: [], th: [], jp: [] }
    } catch {
      return { vn: [], th: [], jp: [] }
    }
  })

  const [starredIds, setStarredIds] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_STARS)
      const parsed = saved ? JSON.parse(saved) : null
      return Array.isArray(parsed) ? parsed : ['vn-1', 'vn-2', 'vn-5', 'th-1', 'th-5', 'jp-1', 'jp-4', 'jp-5']
    } catch {
      return ['vn-1', 'vn-2', 'vn-5', 'th-1', 'th-5', 'jp-1', 'jp-4', 'jp-5']
    }
  })

  const [checkedPacking, setCheckedPacking] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_PACKING)
      const parsed = saved ? JSON.parse(saved) : null
      return Array.isArray(parsed) ? parsed : ['vnp1', 'vnp3', 'thp1', 'jpp1', 'jpp3']
    } catch {
      return ['vnp1', 'vnp3', 'thp1', 'jpp1', 'jpp3']
    }
  })

  const [tripDates, setTripDates] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_DATES)
      const parsed = saved ? JSON.parse(saved) : null
      return parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
      return {}
    }
  })

  const [activeTab, setActiveTab] = useState('words')
  const [category, setCategory] = useState('all')
  const [onlyStarred, setOnlyStarred] = useState(false)
  const [query, setQuery] = useState('')
  const [speakingId, setSpeakingId] = useState(null)
  const [showAdd, setShowAdd] = useState(false)
  const [showPaywall, setShowPaywall] = useState(false)
  const [isPurchasing, setIsPurchasing] = useState(false)
  const [promoInput, setPromoInput] = useState('')
  const [bigCardItem, setBigCardItem] = useState(null)
  const [failedImages, setFailedImages] = useState({})
  const [toast, setToast] = useState('')
  const audioRef = useRef(null)

  const country = COUNTRIES[countryId] || COUNTRIES.vn
  const theme = country.theme

  const [draft, setDraft] = useState({
    category: 'dishes',
    zh: '',
    native: '',
    sub: '',
    homophone: '',
    toneTip: '',
    image: '',
  })

  useEffect(() => {
    initPurchases().then(() => {
      if (isProUnlocked()) {
        setIsPro(true)
      }
    })
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_COUNTRY, countryId)
    } catch {
      // ignore
    }
  }, [countryId])

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PRO, String(isPro))
    } catch {
      // ignore
    }
  }, [isPro])

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CUSTOM, JSON.stringify(customWords))
    } catch {
      // ignore
    }
  }, [customWords])

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_STARS, JSON.stringify(starredIds))
    } catch {
      // ignore
    }
  }, [starredIds])

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PACKING, JSON.stringify(checkedPacking))
    } catch {
      // ignore
    }
  }, [checkedPacking])

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_DATES, JSON.stringify(tripDates))
    } catch {
      // ignore
    }
  }, [tripDates])

  const activeTripDate = tripDates[country.id] || country.defaultTripDate

  const daysUntilTrip = useMemo(() => {
    const target = new Date(`${activeTripDate}T00:00:00`)
    const now = new Date()
    const diff = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    return diff > 0 ? diff : 0
  }, [activeTripDate])

  const allCountryWords = useMemo(() => {
    const userAdded = Array.isArray(customWords[country.id]) ? customWords[country.id] : []
    return [...userAdded, ...country.words]
  }, [customWords, country])

  function switchCountry(nextId) {
    setCountryId(nextId)
    setCategory('all')
    setQuery('')
    setShowAdd(false)
  }

  function notify(msg) {
    setToast(msg)
    window.setTimeout(() => setToast(''), 2500)
  }

  function fallbackDeviceSpeech(cleanText, itemId) {
    if (!('speechSynthesis' in window)) {
      setSpeakingId(null)
      notify('連線忙碌，請點卡片右下「Google 翻譯」聽發音')
      return
    }
    const voices = window.speechSynthesis.getVoices()
    const langPrefix = country.ttsLang.toLowerCase()
    const matchedVoice = voices.find((v) => v.lang.toLowerCase().includes(langPrefix))
    if (!matchedVoice) {
      setSpeakingId(null)
      notify('網路語音暫時忙碌，請點「Google 翻譯」聽發音')
      return
    }
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(cleanText)
    utterance.voice = matchedVoice
    utterance.lang = country.speechLang
    utterance.rate = 0.86
    utterance.onend = () => setSpeakingId(null)
    utterance.onerror = () => setSpeakingId(null)
    setSpeakingId(itemId)
    window.speechSynthesis.speak(utterance)
  }

  function speakWord(item) {
    if (!item.free && !isPro) {
      setShowPaywall(true)
      return
    }
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    const cleanText = item.native.replace(/\.\.\./g, '').replace(/\//g, '、')
    const audio = new Audio(`/api/tts?lang=${country.ttsLang}&text=${encodeURIComponent(cleanText)}`)
    audioRef.current = audio
    setSpeakingId(item.id)

    audio.onended = () => setSpeakingId(null)
    audio.onerror = () => fallbackDeviceSpeech(cleanText, item.id)

    audio.play().catch(() => {
      fallbackDeviceSpeech(cleanText, item.id)
    })
  }

  function googleTranslateUrl(nativeText) {
    const cleanText = nativeText.replace(/\.\.\./g, '').replace(/\//g, ' ')
    return `https://translate.google.com/?sl=${country.ttsLang}&tl=zh-TW&text=${encodeURIComponent(cleanText)}&op=translate`
  }

  function toggleStar(id) {
    setStarredIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  function togglePacking(id) {
    setCheckedPacking((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  function openAddForm() {
    const currentCustomCount = (customWords[country.id] || []).length
    if (!isPro && currentCustomCount >= 2) {
      setShowPaywall(true)
      notify('免費版每國可新增 2 張自訂單字，升級 Pro 可無限新增')
      return
    }
    setShowAdd((prev) => !prev)
  }

  function handleAddWord(e) {
    e.preventDefault()
    if (!draft.zh.trim() || !draft.native.trim()) return
    const newItem = {
      id: `custom-${crypto.randomUUID().slice(0, 8)}`,
      free: true,
      category: draft.category,
      zh: draft.zh.trim(),
      native: draft.native.trim(),
      sub: draft.sub.trim() || '自訂發音筆記',
      homophone: draft.homophone.trim() || '點擊右側聽發音',
      toneTip: draft.toneTip.trim() || '個人旅遊隨身筆記',
      image: draft.image.trim() || undefined,
      isCustom: true,
    }
    setCustomWords((prev) => ({
      ...prev,
      [country.id]: [newItem, ...(prev[country.id] || [])],
    }))
    setStarredIds((prev) => [newItem.id, ...prev])
    setDraft({ category: 'dishes', zh: '', native: '', sub: '', homophone: '', toneTip: '', image: '' })
    setShowAdd(false)
    notify(`已新增並加入必背：${newItem.zh}`)
  }

  function deleteCustomWord(id) {
    setCustomWords((prev) => ({
      ...prev,
      [country.id]: (prev[country.id] || []).filter((w) => w.id !== id),
    }))
    setStarredIds((prev) => prev.filter((s) => s !== id))
    notify('已刪除該筆自訂單字')
  }

  async function handleBuyPro() {
    if (isPurchasing) return
    setIsPurchasing(true)
    try {
      const result = await purchaseLifetimePro()
      if (result.success) {
        setIsPro(true)
        setShowPaywall(false)
        notify('🎉 購買成功！已永久解鎖三國全部詞庫與大圖點餐')
      } else if (!result.cancelled && result.message) {
        notify(result.message)
      }
    } finally {
      setIsPurchasing(false)
    }
  }

  async function handleRestorePurchases() {
    if (isPurchasing) return
    setIsPurchasing(true)
    try {
      const result = await restoreProPurchases()
      if (result.success) {
        setIsPro(true)
        setShowPaywall(false)
      }
      notify(result.message)
    } finally {
      setIsPurchasing(false)
    }
  }

  function handleUnlockPromo(e) {
    e.preventDefault()
    const code = promoInput.trim().toUpperCase()
    if (VALID_PROMO_CODES.includes(code)) {
      setIsPro(true)
      setShowPaywall(false)
      setPromoInput('')
      notify('🎉 開通成功！已解鎖三國全部詞庫與大圖點餐')
    } else {
      notify('開通碼不正確，請重新確認')
    }
  }

  const filteredWords = useMemo(() => {
    const q = query.trim().toLowerCase()
    return allCountryWords.filter((item) => {
      if (onlyStarred && !starredIds.includes(item.id)) return false
      if (category !== 'all' && item.category !== category) return false
      if (!q) return true
      return (
        item.zh.toLowerCase().includes(q) ||
        item.native.toLowerCase().includes(q) ||
        item.sub.toLowerCase().includes(q) ||
        item.homophone.toLowerCase().includes(q)
      )
    })
  }, [allCountryWords, category, onlyStarred, starredIds, query])

  const checkedCountInCountry = country.packing.filter((p) => checkedPacking.includes(p.id)).length

  return (
    <div className={`relative mx-auto min-h-screen max-w-md pb-24 text-[#1E2933] shadow-2xl transition-colors ${theme.pageBg}`}>
      {/* 頂部動態國家畫報看板 */}
      <header className="sticky top-0 z-30 shadow-md">
        <div className={`bg-gradient-to-r px-4 pt-3.5 pb-3.5 text-white transition-all ${theme.headerGradient}`}>
          {/* 三國切換膠囊列 */}
          <div className="mb-3 flex items-center justify-between gap-1.5 rounded-2xl bg-black/25 p-1 backdrop-blur-sm">
            {COUNTRY_LIST.map((c) => {
              const selected = c.id === country.id
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => switchCountry(c.id)}
                  className={`flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-bold transition ${
                    selected ? 'bg-white text-[#1E2933] shadow-sm' : 'text-white/80 hover:bg-white/10'
                  }`}
                >
                  <span>{c.flag}</span>
                  <span>{c.name}</span>
                </button>
              )
            })}
          </div>

          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className={`font-serif text-xl font-bold tracking-wide ${theme.brandText}`}>AsiaGo</span>
                {isPro ? (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-300/20 px-2 py-0.5 text-[10px] font-bold text-amber-200 ring-1 ring-amber-300/40">
                    <Crown size={10} />
                    PRO 已解鎖
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowPaywall(true)}
                    className="inline-flex items-center gap-0.5 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-[#1E2933] shadow-sm active:scale-95"
                  >
                    <Crown size={10} />
                    升級 Pro
                  </button>
                )}
              </div>
              <h1 className="mt-0.5 text-lg font-bold tracking-tight text-white">
                {country.flag} {country.name}旅遊隨身卡
              </h1>
            </div>

            <div className="flex flex-col items-end gap-1.5">
              <div className="flex items-center gap-1.5">
                {activeTab === 'words' ? (
                  <button
                    type="button"
                    onClick={openAddForm}
                    className="inline-flex items-center gap-1 rounded-full border border-white/35 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white transition active:scale-95"
                  >
                    <Plus size={12} />
                    新增單字
                  </button>
                ) : null}
                <Plane size={18} className={theme.brandText} />
              </div>
              <span className={`rounded-full bg-gradient-to-r px-2.5 py-0.5 text-[11px] font-bold shadow-sm ${theme.badgeGradient}`}>
                {country.subtitle}
              </span>
            </div>
          </div>
        </div>

        {/* 可自訂出發日倒數與詞庫狀態列 */}
        <div className={`flex items-center justify-between border-b px-4 py-2 text-xs font-semibold ${theme.subBarBg}`}>
          <span>
            🎯 共 {allCountryWords.length} 詞｜已背 {starredIds.length} 詞
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-[#1E2933] ring-1 ring-black/10">
            <Calendar size={11} />
            <span>出發倒數 {daysUntilTrip} 天</span>
            <input
              type="date"
              value={activeTripDate}
              onChange={(e) => setTripDates((prev) => ({ ...prev, [country.id]: e.target.value }))}
              className="sr-only"
              aria-label="設定出發日期"
            />
          </label>
        </div>

        {/* 單字分頁專用搜尋與分類條 */}
        {activeTab === 'words' ? (
          <div className={`border-b border-black/10 px-4 pt-2.5 pb-2.5 backdrop-blur-md ${theme.pageBg}`}>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8C8173]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`搜尋${country.name}美食、點餐、避雷句...`}
                  className="w-full rounded-xl border border-black/15 bg-white/90 py-2 pr-3 pl-8 text-xs text-[#1E2933] placeholder-[#8C8173] shadow-sm outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setOnlyStarred((prev) => !prev)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold shadow-sm transition ${
                  onlyStarred
                    ? 'border-amber-500 bg-amber-400 text-[#1E2933]'
                    : 'border-black/15 bg-white/90 text-[#5C5349]'
                }`}
              >
                <Star size={13} className={onlyStarred ? 'fill-[#1E2933] text-[#1E2933]' : 'text-amber-500'} />
                必背
              </button>
            </div>

            <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
              {country.categories.map((cat) => {
                const active = category === cat.id
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? `bg-gradient-to-r shadow-sm ${theme.pillActive}`
                        : 'border border-black/10 bg-white/90 text-[#4F473E]'
                    }`}
                  >
                    {cat.emoji} {cat.label}
                  </button>
                )
              })}
            </div>
          </div>
        ) : null}
      </header>

      {/* 分頁一：單字卡片列表 */}
      {activeTab === 'words' ? (
        <>
          {showAdd ? (
            <form
              onSubmit={handleAddWord}
              className={`m-4 space-y-2.5 rounded-2xl border p-4 shadow-lg ${theme.cardBorder}`}
            >
              <div className="flex items-center justify-between">
                <p className={`text-sm font-bold ${theme.primaryText}`}>新增{country.name}單字卡</p>
                <button type="button" onClick={() => setShowAdd(false)} className="text-[#8A8178]">
                  <X size={16} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                  className="rounded-xl border border-black/15 bg-white px-2.5 py-2 text-xs outline-none"
                >
                  {country.categories
                    .filter((c) => c.id !== 'all')
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.emoji} {c.label}
                      </option>
                    ))}
                </select>
                <input
                  required
                  value={draft.zh}
                  onChange={(e) => setDraft({ ...draft, zh: e.target.value })}
                  placeholder="中文意思（必填）"
                  className="rounded-xl border border-black/15 bg-white px-2.5 py-2 text-xs outline-none"
                />
              </div>
              <input
                required
                value={draft.native}
                onChange={(e) => setDraft({ ...draft, native: e.target.value })}
                placeholder={`${country.name}原文（必填）`}
                className="w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-sm outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={draft.sub}
                  onChange={(e) => setDraft({ ...draft, sub: e.target.value })}
                  placeholder="拼音 / 假名（選填）"
                  className="rounded-xl border border-black/15 bg-white px-2.5 py-2 text-xs outline-none"
                />
                <input
                  value={draft.homophone}
                  onChange={(e) => setDraft({ ...draft, homophone: e.target.value })}
                  placeholder="中文諧音（選填）"
                  className="rounded-xl border border-black/15 bg-white px-2.5 py-2 text-xs outline-none"
                />
              </div>
              <input
                value={draft.toneTip}
                onChange={(e) => setDraft({ ...draft, toneTip: e.target.value })}
                placeholder="使用場景提醒（選填）"
                className="w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs outline-none"
              />
              <button type="submit" className={`w-full rounded-xl py-2.5 text-xs font-bold ${theme.primaryBtn}`}>
                儲存並加入必背
              </button>
            </form>
          ) : null}

          <main className="space-y-3.5 px-4 pt-3.5">
            <div className="flex items-center justify-between text-[11px] text-[#756B5E]">
              <span>點卡片可放大給老闆看・{isPro ? '已解鎖全部詞彙' : '前 6 詞免費體驗'}</span>
              {!isPro ? (
                <button
                  type="button"
                  onClick={() => setShowPaywall(true)}
                  className="font-bold text-amber-700 underline"
                >
                  解鎖全亞洲詞庫
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIsPro(false)
                    notify('已切換回免費體驗視角（測試用）')
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[10px] text-[#6B6256] ring-1 ring-black/10"
                >
                  <RotateCcw size={9} />
                  切換免費視角
                </button>
              )}
            </div>

            {filteredWords.length === 0 ? (
              <div className={`rounded-2xl border px-5 py-12 text-center shadow-sm ${theme.cardBorder}`}>
                <BookOpen size={24} className="mx-auto text-[#8C8173]" />
                <p className="mt-2 text-sm text-[#5C5349]">沒有符合條件的單字卡</p>
              </div>
            ) : (
              filteredWords.map((item) => {
                const locked = !item.free && !isPro
                const isStarred = starredIds.includes(item.id)
                const isSpeaking = speakingId === item.id
                const catMeta = country.categories.find((c) => c.id === item.category)
                const hasImage = Boolean(item.image) && !failedImages[item.id]

                return (
                  <article
                    key={item.id}
                    className={`relative overflow-hidden rounded-2xl border p-4 shadow-sm transition ${theme.cardBorder}`}
                  >
                    <div className="relative flex items-center justify-between gap-3">
                      {/* 美食實拍縮圖 */}
                      {hasImage ? (
                        <button
                          type="button"
                          onClick={() => (locked ? setShowPaywall(true) : setBigCardItem(item))}
                          aria-label={`放大查看 ${item.zh}`}
                          className="group relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-black/10 bg-black/5 shadow-sm transition active:scale-95"
                        >
                          <img
                            src={item.image}
                            alt={item.zh}
                            loading="lazy"
                            onError={() => setFailedImages((prev) => ({ ...prev, [item.id]: true }))}
                            className={`h-full w-full object-cover transition duration-300 ${
                              locked ? 'blur-[2px] brightness-75' : 'group-hover:scale-105'
                            }`}
                          />
                          <span className="absolute right-1 bottom-1 grid h-5 w-5 place-items-center rounded-full bg-black/70 text-white">
                            {locked ? <Lock size={10} /> : <Maximize2 size={10} />}
                          </span>
                        </button>
                      ) : null}

                      {/* 中間文字資訊區 */}
                      <div
                        onClick={() => (locked ? setShowPaywall(true) : setBigCardItem(item))}
                        className="min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-md bg-black/5 px-2 py-0.5 text-[10px] font-bold text-[#5C5349]">
                            {catMeta?.emoji} {catMeta?.label}
                          </span>
                          {locked ? (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                              <Lock size={9} />
                              PRO
                            </span>
                          ) : null}
                          {item.isCustom ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                deleteCustomWord(item.id)
                              }}
                              className="rounded p-0.5 text-[#A63A3A] hover:bg-[#FDECEC]"
                              aria-label="刪除自訂單字"
                            >
                              <Trash2 size={12} />
                            </button>
                          ) : null}
                        </div>

                        <h2 className={`mt-1 text-xl font-extrabold tracking-tight ${theme.primaryText}`}>
                          {item.native}
                        </h2>

                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="font-mono text-[11px] text-[#73685B]">{item.sub}</span>
                          <span className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${theme.phoneticBadge}`}>
                            {locked ? '解鎖查看諧音' : item.homophone}
                          </span>
                        </div>

                        <p className="mt-1 text-sm font-bold text-[#1E2933]">{item.zh}</p>
                      </div>

                      {/* 右側發音圓鈕 ＋ 必背標籤 */}
                      <div className="flex shrink-0 flex-col items-center gap-2">
                        <button
                          type="button"
                          onClick={() => speakWord(item)}
                          aria-label={`播放 ${item.zh} 發音`}
                          className={`grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br text-white shadow-md ring-4 transition active:scale-90 ${
                            locked
                              ? 'from-stone-400 to-stone-500 ring-stone-200'
                              : `${theme.speakBtn} ${isSpeaking ? 'scale-105' : ''}`
                          }`}
                        >
                          {locked ? <Lock size={18} /> : <Volume2 size={20} strokeWidth={2.3} />}
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleStar(item.id)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                            isStarred
                              ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-300'
                              : 'bg-black/5 text-[#8C8173]'
                          }`}
                        >
                          <Star
                            size={11}
                            className={isStarred ? 'fill-amber-500 text-amber-500' : 'text-[#B3A899]'}
                          />
                          必背
                        </button>
                      </div>
                    </div>

                    {/* 底部小撇步與大字卡 / Google 翻譯 */}
                    <div className="relative mt-3 flex items-center justify-between gap-2 border-t border-black/10 pt-2.5 text-[11px]">
                      <span className="line-clamp-1 rounded-full bg-black/5 px-2.5 py-0.5 text-[#5E5448]">
                        💡 {item.toneTip}
                      </span>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => (locked ? setShowPaywall(true) : setBigCardItem(item))}
                          className={`font-bold hover:underline ${theme.primaryText}`}
                        >
                          秀大字卡
                        </button>
                        <a
                          href={googleTranslateUrl(item.native)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 font-semibold text-[#6B6256] hover:underline"
                        >
                          翻譯
                          <ExternalLink size={10} />
                        </a>
                      </div>
                    </div>
                  </article>
                )
              })
            )}
          </main>
        </>
      ) : (
        /* 分頁二：文化禁忌與打包清單 */
        <main className="space-y-5 px-4 pt-4">
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <ShieldAlert size={18} className="text-amber-700" />
              <h2 className={`text-base font-bold ${theme.primaryText}`}>{country.name}文化與旅遊避雷須知</h2>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {country.cultureHighlights.map((item) => (
                <div
                  key={item.badge}
                  className={`rounded-2xl border p-2.5 text-center shadow-sm ${theme.cardBorder}`}
                >
                  <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    {item.badge}
                  </span>
                  <p className="mt-1.5 text-[11px] leading-4 font-bold text-[#1E2933]">{item.title}</p>
                </div>
              ))}
            </div>

            <div className={`space-y-2 rounded-2xl border p-4 text-xs leading-6 text-[#4F473E] shadow-sm ${theme.cardBorder}`}>
              {country.cultureNotes.map((note) => (
                <p key={note}>• {note}</p>
              ))}
            </div>
          </section>

          <section className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Luggage size={18} className="text-amber-700" />
              <h2 className={`text-base font-bold ${theme.primaryText}`}>
                {country.name}行前打包清單（已完成 {checkedCountInCountry}/{country.packing.length}）
              </h2>
            </div>

            <div className="space-y-2">
              {country.packing.map((item) => {
                const checked = checkedPacking.includes(item.id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => togglePacking(item.id)}
                    className={`flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left shadow-sm transition active:scale-[0.99] ${theme.cardBorder}`}
                  >
                    <span
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border transition ${
                        checked
                          ? 'border-[#1E2933] bg-[#1E2933] text-white'
                          : 'border-[#C7B9A5] bg-white text-transparent'
                      }`}
                    >
                      <Check size={13} strokeWidth={3} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-bold ${
                          checked ? 'text-[#8C8173] line-through' : 'text-[#1E2933]'
                        }`}
                      >
                        {item.icon} {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#756B5E]">{item.note}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>
        </main>
      )}

      {/* 全螢幕「給老闆看」大字卡＋美食大圖彈窗 */}
      {bigCardItem ? (
        <div
          onClick={() => setBigCardItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm overflow-hidden rounded-3xl border shadow-2xl ${theme.cardBorder}`}
          >
            {bigCardItem.image && !failedImages[bigCardItem.id] ? (
              <div className="relative h-56 w-full bg-black/10">
                <img src={bigCardItem.image} alt={bigCardItem.zh} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setBigCardItem(null)}
                  aria-label="關閉大字卡"
                  className="absolute top-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-black/60 text-white"
                >
                  <X size={18} />
                </button>
              </div>
            ) : (
              <div className="flex justify-end px-4 pt-4">
                <button
                  type="button"
                  onClick={() => setBigCardItem(null)}
                  aria-label="關閉大字卡"
                  className="grid h-8 w-8 place-items-center rounded-full bg-black/10 text-[#1E2933]"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            <div className="p-6 text-center">
              <span className="rounded-full bg-black/5 px-3 py-1 text-xs font-bold text-[#6B6256]">
                請直接將此畫面出示給當地店員或司機
              </span>
              <h3 className={`mt-4 text-4xl leading-snug font-extrabold ${theme.primaryText}`}>
                {bigCardItem.native}
              </h3>
              <p className="mt-2 text-base font-bold text-[#1E2933]">{bigCardItem.zh}</p>
              <p className="mt-1 text-xs font-semibold text-[#756B5E]">
                {bigCardItem.sub} · 諧音：{bigCardItem.homophone}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => speakWord(bigCardItem)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-bold active:scale-95 ${theme.primaryBtn}`}
                >
                  <Volume2 size={16} />
                  播放語音
                </button>
                <button
                  type="button"
                  onClick={() => setBigCardItem(null)}
                  className="rounded-xl border border-black/15 bg-white py-3 text-xs font-bold text-[#1E2933]"
                >
                  返回列表
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* AsiaGo Pro 付費解鎖視窗（已串接 Apple / Google 內購與恢復購買） */}
      {showPaywall ? (
        <div
          onClick={() => setShowPaywall(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm overflow-hidden rounded-3xl border border-amber-200 bg-[#FCF9F3] shadow-2xl"
          >
            <div className="bg-gradient-to-r from-[#183D2D] via-[#1B364A] to-[#691E26] p-5 text-white">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-300/20 px-2.5 py-0.5 text-xs font-bold text-amber-200">
                  <Sparkles size={12} />
                  AsiaGo 亞洲全境通關包
                </span>
                <button type="button" onClick={() => setShowPaywall(false)} className="text-white/80">
                  <X size={18} />
                </button>
              </div>
              <h3 className="mt-2 text-xl font-extrabold">一次買斷解鎖 🇻🇳 🇹🇭 🇯🇵 三國</h3>
              <p className="mt-1 text-xs text-white/80">終身使用・無月費訂閱・未來新增韓國免費升級</p>
            </div>

            <div className="space-y-3.5 p-5">
              <ul className="space-y-2 text-xs text-[#2C353D]">
                <li className="flex items-center gap-2">
                  <Check size={15} className="shrink-0 text-emerald-700" />
                  <span>解鎖越南、泰國、日本全情境道地口語與避雷句</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={15} className="shrink-0 text-emerald-700" />
                  <span>開放所有必吃美食實拍大圖與「給老闆看大字卡」</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={15} className="shrink-0 text-emerald-700" />
                  <span>無限量新增個人旅遊筆記單字與發音</span>
                </li>
              </ul>

              <button
                type="button"
                disabled={isPurchasing}
                onClick={handleBuyPro}
                className="w-full rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 py-3 text-sm font-extrabold text-[#1E2933] shadow-md transition active:scale-95 disabled:opacity-60"
              >
                {isPurchasing ? '連線商店中...' : 'NT$ 390 終身買斷解鎖'}
              </button>

              <button
                type="button"
                disabled={isPurchasing}
                onClick={handleRestorePurchases}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-black/15 bg-white py-2.5 text-xs font-bold text-[#5C5349] transition active:scale-95 disabled:opacity-60"
              >
                <RotateCcw size={13} />
                恢復購買（已購用戶點此還原）
              </button>

              <form onSubmit={handleUnlockPromo} className="border-t border-black/10 pt-3">
                <label className="flex items-center gap-1 text-[11px] font-bold text-[#6B6256]">
                  <KeyRound size={12} />
                  輸入VIP兌換開通碼
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="輸入開通密碼"
                    className="flex-1 rounded-xl border border-black/15 bg-white px-3 py-2 text-xs uppercase outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-xl bg-[#1E2933] px-3.5 py-2 text-xs font-bold text-white"
                  >
                    <Unlock size={12} />
                    開通
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      ) : null}

      {/* 底部原生 App 感導覽列 */}
      <nav className="fixed right-0 bottom-0 left-0 z-30 mx-auto max-w-md border-t border-black/10 bg-white/95 px-6 py-2.5 backdrop-blur-md">
        <div className="grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('words')}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1 text-[11px] font-bold transition ${
              activeTab === 'words' ? theme.navActive : 'text-[#8C8173]'
            }`}
          >
            <BookOpen size={18} className={activeTab === 'words' ? theme.navIcon : 'text-[#A69B8D]'} />
            <span>{country.name}單字卡</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1 text-[11px] font-bold transition ${
              activeTab === 'guide' ? theme.navActive : 'text-[#8C8173]'
            }`}
          >
            <Compass size={18} className={activeTab === 'guide' ? theme.navIcon : 'text-[#A69B8D]'} />
            <span>禁忌與行前</span>
          </button>
        </div>
      </nav>

      {toast ? (
        <div className={`fixed bottom-18 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2 text-xs font-medium shadow-lg ${theme.toastBg}`}>
          {toast}
        </div>
      ) : null}
    </div>
  )
}
