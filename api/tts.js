const ALLOWED_LANGS = new Set(['vi', 'th', 'ja'])

export default async function handler(req, res) {
  const { searchParams } = new URL(req.url, 'http://localhost')
  const text = (searchParams.get('text') || '').trim()
  const rawLang = (searchParams.get('lang') || 'vi').trim().toLowerCase()
  const lang = ALLOWED_LANGS.has(rawLang) ? rawLang : 'vi'

  if (!text) {
    res.status(400).json({ error: 'Missing text' })
    return
  }

  const urls = [
    `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang}&q=${encodeURIComponent(text)}`,
    `https://translate.googleapis.com/translate_tts?client=gtx&ie=UTF-8&tl=${lang}&dt=t&q=${encodeURIComponent(text)}`,
  ]

  for (const url of urls) {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Referer: 'https://translate.google.com/',
        },
      })

      if (response.ok) {
        const buffer = Buffer.from(await response.arrayBuffer())
        res.setHeader('Content-Type', 'audio/mpeg')
        res.setHeader('Cache-Control', 'public, max-age=86400')
        res.status(200).send(buffer)
        return
      }
    } catch {
      // try next endpoint
    }
  }

  res.status(502).json({ error: 'TTS fetch failed' })
}
