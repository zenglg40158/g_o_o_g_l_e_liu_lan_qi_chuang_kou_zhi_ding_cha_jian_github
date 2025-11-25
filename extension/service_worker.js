function applyStatus(status, err){
  const s = status || (err ? 'ERROR' : 'UNKNOWN')
  let text = ''
  if (s === 'TOPMOST') text = 'TOP'
  else if (s === 'NOTOPMOST') text = 'OFF'
  else if (s === 'NOT_CHROME') text = 'NC'
  else if (s === 'NO_WINDOW') text = 'NW'
  else if (s === 'PROCESS_ERROR') text = 'PE'
  else if (err) text = 'ERR'
  else text = ''
  chrome.action.setBadgeText({ text })
  chrome.action.setBadgeBackgroundColor({ color: s === 'TOPMOST' ? '#28a745' : '#6c757d' })
  chrome.storage.local.set({lastStatus:s})
}

function setPluginStatus(status){
  if (status === 'TOPMOST' || status === 'NOTOPMOST') {
    chrome.storage.local.set({ pluginStatus: status })
  }
}

function toggle(){
  chrome.runtime.sendNativeMessage('com.topmost.chrome_window',{ command: 'toggle' },(response)=>{
    const err = chrome.runtime.lastError?.message
    const s = response?.status
    applyStatus(s, err)
    setPluginStatus(s)
    if (err) console.error(err)
  })
}

chrome.action.onClicked.addListener(()=>{toggle()})

  chrome.runtime.onInstalled.addListener(()=>{
  chrome.storage.local.get(['autoTopEnabled','whitelist','pluginStatus']).then(s=>{
    if(s.autoTopEnabled===undefined) chrome.storage.local.set({autoTopEnabled:true})
    if(!Array.isArray(s.whitelist)) chrome.storage.local.set({whitelist:[]})
    if(!s.pluginStatus) chrome.storage.local.set({pluginStatus:'NOTOPMOST'})
  })
})

chrome.runtime.onMessage.addListener((msg,sender,sendResponse)=>{
  if(msg&&msg.type==='video-state'){
    chrome.storage.local.get(['autoTopEnabled','whitelist']).then(s=>{
      if(!s.autoTopEnabled) return
      const host = msg.host || ''
      const wl = Array.isArray(s.whitelist)?s.whitelist:[]
      const allowed = wl.length===0 || wl.includes(host)
      if(!allowed) return
      const command = msg.state==='play' ? 'set' : 'unset'
      chrome.runtime.sendNativeMessage('com.topmost.chrome_window',{command},(response)=>{
        const err = chrome.runtime.lastError?.message
        applyStatus(response?.status, err)
        if (err) console.error(err)
      })
    })
  }
})

chrome.commands.onCommand.addListener((cmd)=>{ if(cmd==='toggle-topmost') toggle() })

chrome.runtime.onMessage.addListener((msg)=>{
  if(msg&&msg.type==='manual-toggle') toggle()
  if(msg&&msg.type==='manual-set'){
    chrome.runtime.sendNativeMessage('com.topmost.chrome_window',{command:'set'},(response)=>{
      const err = chrome.runtime.lastError?.message
      const s = response?.status
      applyStatus(s, err)
      setPluginStatus(s)
      if (s === 'TOPMOST') {
        chrome.storage.local.set({autoTopEnabled:true})
      }
      if (err) console.error(err)
    })
  }
  if(msg&&msg.type==='manual-unset'){
    chrome.runtime.sendNativeMessage('com.topmost.chrome_window',{command:'unset'},(response)=>{
      const err = chrome.runtime.lastError?.message
      const s = response?.status
      applyStatus(s, err)
      setPluginStatus(s)
      if (s === 'NOTOPMOST') {
        chrome.storage.local.set({autoTopEnabled:false})
      }
      if (err) console.error(err)
    })
  }
  if(msg&&msg.type==='apply-auto-switch'){
    const command = msg.on ? 'set' : 'unset'
    chrome.runtime.sendNativeMessage('com.topmost.chrome_window',{command},(response)=>{
      const err = chrome.runtime.lastError?.message
      applyStatus(response?.status, err)
      if (err) console.error(err)
    })
  }
  if(msg&&msg.type==='pin-toggle'){
    chrome.windows.getCurrent({},(win)=>{
      chrome.storage.local.get(['pinned']).then(s=>{
        const enable = !s.pinned
        chrome.sidePanel.setOptions({ windowId: win.id, path: 'panel.html', enabled: enable }, ()=>{
          if(enable) chrome.sidePanel.open({ windowId: win.id })
          chrome.storage.local.set({ pinned: enable })
        })
      })
    })
  }
})
chrome.runtime.onInstalled.addListener(()=>{
  chrome.sidePanel.setOptions({ path: 'panel.html', enabled: false })
})
