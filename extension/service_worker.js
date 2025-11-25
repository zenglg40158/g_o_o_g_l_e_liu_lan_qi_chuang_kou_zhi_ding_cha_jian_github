chrome.action.onClicked.addListener(() => {
  chrome.runtime.sendNativeMessage(
    'com.topmost.chrome_window',
    { command: 'toggle' },
    (response) => {
      const err = chrome.runtime.lastError?.message
      const status = response?.status || (err ? 'ERROR' : 'UNKNOWN')
      let text = ''
      if (status === 'TOPMOST') text = 'TOP'
      else if (status === 'NOTOPMOST') text = 'OFF'
      else if (status === 'NOT_CHROME') text = 'NC'
      else if (status === 'NO_WINDOW') text = 'NW'
      else if (status === 'PROCESS_ERROR') text = 'PE'
      else if (err) text = 'ERR'
      else text = ''
      chrome.action.setBadgeText({ text })
      chrome.action.setBadgeBackgroundColor({ color: status === 'TOPMOST' ? '#28a745' : '#6c757d' })
      if (err) console.error(err)
    }
  )
})
