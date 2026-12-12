import type { AiRunRequest, AiRunResponse, WorkbenchConfig } from '../../shared/resumeTypes'

export function parseStructuredJsonFromAi(rawText: string): any | null {
  const text = String(rawText || '').trim()
  if (!text) return null

  // 1. Direct JSON parse
  try {
    return JSON.parse(text)
  } catch (_) {}

  // 2. Markdown fenced JSON block (```json ... ``` or ``` ... ```)
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fenceMatch && fenceMatch[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim())
    } catch (_) {}
  }

  // 3. First outermost { ... } or [ ... ] substring
  const firstBrace = text.indexOf('{')
  const lastBrace = text.lastIndexOf('}')
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    try {
      return JSON.parse(text.slice(firstBrace, lastBrace + 1))
    } catch (_) {}
  }

  return null
}

export async function runDirectLlmApi(
  config: WorkbenchConfig,
  req: AiRunRequest,
  fetchImpl: typeof fetch = fetch
): Promise<AiRunResponse> {
  const apiKey = (config.aiApiKey || '').trim()
  if (!apiKey) {
    return {
      success: false,
      mode: 'api',
      error: 'No API key is configured in Administration → Configuration.',
    }
  }

  const provider = config.aiProvider || 'openai'
  const model = (config.aiModel || '').trim() ||
    (provider === 'anthropic' ? 'claude-3-5-sonnet-latest' : provider === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o-mini')

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 60000)

  try {
    let rawText = ''

    if (provider === 'openai') {
      const baseUrl = (config.aiBaseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '')
      const res = await fetchImpl(`${baseUrl}/chat/completions`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          messages: [
            { role: 'system', content: req.systemPrompt },
            { role: 'user', content: req.userPrompt },
          ],
        }),
      })

      if (!res.ok) {
        const errBody = await res.text().catch(() => '')
        return {
          success: false,
          mode: 'api',
          error: `OpenAI API error (${res.status}): ${errBody.slice(0, 260) || res.statusText}`,
        }
      }

      const json: any = await res.json()
      rawText = String(json?.choices?.[0]?.message?.content || '').trim()
    } else if (provider === 'anthropic') {
      const baseUrl = (config.aiBaseUrl || 'https://api.anthropic.com/v1').replace(/\/+$/, '')
      const res = await fetchImpl(`${baseUrl}/messages`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          max_tokens: 4096,
          temperature: 0.2,
          system: req.systemPrompt,
          messages: [{ role: 'user', content: req.userPrompt }],
        }),
      })

      if (!res.ok) {
        const errBody = await res.text().catch(() => '')
        return {
          success: false,
          mode: 'api',
          error: `Anthropic API error (${res.status}): ${errBody.slice(0, 260) || res.statusText}`,
        }
      }

      const json: any = await res.json()
      rawText = Array.isArray(json?.content)
        ? json.content.map((c: any) => c?.text || '').join('\n').trim()
        : ''
    } else if (provider === 'gemini') {
      const baseUrl = (config.aiBaseUrl || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, '')
      const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`
      const res = await fetchImpl(url, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: req.systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: req.userPrompt }] }],
          generationConfig: { temperature: 0.2 },
        }),
      })

      if (!res.ok) {
        const errBody = await res.text().catch(() => '')
        return {
          success: false,
          mode: 'api',
          error: `Gemini API error (${res.status}): ${errBody.slice(0, 260) || res.statusText}`,
        }
      }

      const json: any = await res.json()
      rawText = String(
        json?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text || '').join('\n') || ''
      ).trim()
    }

    const parsedJson = parseStructuredJsonFromAi(rawText)
    return {
      success: true,
      mode: 'api',
      rawText,
      parsedJson,
    }
  } catch (err: any) {
    return {
      success: false,
      mode: 'api',
      error: err?.name === 'AbortError' ? 'LLM API request timed out (60s).' : err?.message || 'LLM API request failed.',
    }
  } finally {
    clearTimeout(timeout)
  }
}

export async function runHybridAi(
  config: WorkbenchConfig,
  req: AiRunRequest,
  sendToChatView: (fullPrompt: string) => Promise<{ success: boolean; error?: string }>,
  fetchImpl: typeof fetch = fetch
): Promise<AiRunResponse> {
  const hasApiKey = Boolean((config.aiApiKey || '').trim())
  const useApi =
    req.modeOverride === 'api' ||
    (req.modeOverride !== 'chatview' && config.aiMode !== 'chatview' && hasApiKey)

  if (useApi) {
    return runDirectLlmApi(config, req, fetchImpl)
  }

  const combinedPrompt = [
    '### SYSTEM INSTRUCTIONS',
    req.systemPrompt.trim(),
    '',
    '### TASK & CONTEXT',
    req.userPrompt.trim(),
    '',
    'Return valid JSON wrapped in a ```json code block so Resume Workbench can import it automatically.',
  ].join('\n')

  const sendResult = await sendToChatView(combinedPrompt)
  if (!sendResult.success) {
    return {
      success: false,
      mode: 'chatview',
      promptSent: false,
      error: sendResult.error || 'ChatView is not ready. Open an AI chat source on the right pane first.',
    }
  }

  return {
    success: true,
    mode: 'chatview',
    promptSent: true,
  }
}
