// A headless Chrome driven over the DevTools protocol with node's own WebSocket: no dependency.
// `CHROME` names the binary; google-chrome is the default.

import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export async function launch() {
  const profile = await mkdtemp(join(tmpdir(), 'cantrips-art-'))
  const chrome = spawn(process.env.CHROME ?? 'google-chrome', [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--hide-scrollbars',
    '--force-color-profile=srgb',
    '--allow-file-access-from-files',
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] })

  const endpoint = await new Promise((resolve, reject) => {
    let log = ''
    chrome.stderr.on('data', (chunk) => {
      log += chunk
      const match = log.match(/DevTools listening on (ws:\/\/\S+)/)
      if (match) resolve(match[1])
    })
    chrome.on('exit', () => reject(new Error(`chrome exited before listening:\n${log}`)))
  })

  const socket = new WebSocket(endpoint)
  await new Promise((resolve, reject) => {
    socket.onopen = resolve
    socket.onerror = reject
  })

  let nextId = 0
  const pending = new Map()
  const listeners = new Set()
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id === undefined) {
      for (const listener of listeners) listener(message)
      return
    }
    const { resolve, reject } = pending.get(message.id)
    pending.delete(message.id)
    if (message.error) reject(new Error(message.error.message))
    else resolve(message.result)
  }
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++nextId
      pending.set(id, { resolve, reject })
      socket.send(JSON.stringify({ id, method, params, sessionId }))
    })
  const once = (method, sessionId) =>
    new Promise((resolve) => {
      const listener = (message) => {
        if (message.method !== method || message.sessionId !== sessionId) return
        listeners.delete(listener)
        resolve(message.params)
      }
      listeners.add(listener)
    })

  return {
    // Opens `url` at the given viewport and returns a page whose `shot` captures a CSS-pixel clip.
    async open(url, { width, height = 900, scale = 1, dark = false, mobile = false }) {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
      const call = (method, params) => send(method, params, sessionId)
      const evaluate = async (expression) => {
        const { result, exceptionDetails } = await call('Runtime.evaluate', {
          expression,
          awaitPromise: true,
          returnByValue: true,
        })
        if (exceptionDetails) throw new Error(exceptionDetails.text)
        return result.value
      }

      await call('Page.enable')
      await call('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: scale,
        mobile,
      })
      await call('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }],
      })
      await call('Emulation.setDefaultBackgroundColorOverride', {
        color: { r: 0, g: 0, b: 0, a: 0 },
      })
      const loaded = once('Page.loadEventFired', sessionId)
      await call('Page.navigate', { url })
      await loaded
      await evaluate(
        'Promise.all([document.fonts.ready, ...[...document.images].map((image) => image.decode().catch(() => {}))]).then(() => true)',
      )

      return {
        evaluate,
        async shot(clip) {
          const { data } = await call('Page.captureScreenshot', {
            format: 'png',
            clip: { ...clip, scale: 1 },
            captureBeyondViewport: true,
          })
          return Buffer.from(data, 'base64')
        },
        close: () => send('Target.closeTarget', { targetId }),
      }
    },
    async close() {
      socket.close()
      chrome.kill()
      await new Promise((resolve) => chrome.on('exit', resolve))
      await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
    },
  }
}
