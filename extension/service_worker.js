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
  setIconTheme(s === 'TOPMOST')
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
  chrome.storage.local.get(['pluginStatus']).then(s=>{
    setIconTheme(s.pluginStatus==='TOPMOST')
  })
})
chrome.runtime.onStartup.addListener(()=>{
  chrome.storage.local.get(['pluginStatus']).then(s=>{
    setIconTheme(s.pluginStatus==='TOPMOST')
  })
})

function setIconTheme(isTop){
  function draw(size){
    const c=new OffscreenCanvas(size,size)
    const ctx=c.getContext('2d')
    const r=size/8
    ctx.fillStyle='#0e1420'
    ctx.fillRect(0,0,size,size)
    ctx.fillStyle='#121826'
    ctx.strokeStyle='#1f2a3a'
    ctx.lineWidth=Math.max(1,size/64*3)
    ctx.beginPath()
    const x= size*0.156, y=size*0.234, w=size*0.688, h=size*0.531
    const rr=size*0.094
    ctx.moveTo(x+rr,y)
    ctx.arcTo(x+w,y,x+w,y+h,rr)
    ctx.arcTo(x+w,y+h,x,y+h,rr)
    ctx.arcTo(x,y+h,x,y,rr)
    ctx.arcTo(x,y,x+w,y,rr)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle=isTop?'#28a745':'#6c757d'
    ctx.beginPath()
    const tbH=size*0.125
    ctx.moveTo(x+rr,y)
    ctx.arcTo(x+w,y,x+w,y+tbH,rr)
    ctx.arcTo(x+w,y+tbH,x,y+tbH,rr)
    ctx.arcTo(x,y+tbH,x,y,rr)
    ctx.arcTo(x,y,x+w,y,rr)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle='#cde2ff'
    ctx.lineWidth=Math.max(1,size/64*6)
    ctx.beginPath()
    ctx.moveTo(size*0.5,size*0.265)
    ctx.lineTo(size*0.61,size*0.156)
    ctx.lineTo(size*0.72,size*0.265)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(size*0.61,size*0.172)
    ctx.lineTo(size*0.61,size*0.422)
    ctx.stroke()
    return ctx.getImageData(0,0,size,size)
  }
  chrome.action.setIcon({imageData:{16:draw(16),32:draw(32)}})
}
