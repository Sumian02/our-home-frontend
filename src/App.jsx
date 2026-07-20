import { useState, useEffect, useRef } from 'react'

// 自动检测后端地址：同域名下就用相对路径
const API_BASE = window.location.origin
const API_URL = API_BASE

function App() {
  const [sessions, setSessions] = useState([])
  const [activeSessionId, setActiveSessionId] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [selectedModel, setSelectedModel] = useState('deepseek-v4-flash')
  const [showSettings, setShowSettings] = useState(false)
  const [settings, setSettings] = useState({
    systemPrompt: '',
    temperature: 0.7,
    maxContextRounds: 20,
    maxReplyTokens: 2000,
  })

  const messagesEndRef = useRef(null)

  // 页面加载时获取会话列表
  useEffect(() => {
    fetchSessions()
    fetchSettings()
  }, [])

  // 切换会话时加载消息
  useEffect(() => {
    if (activeSessionId) {
      fetchMessages(activeSessionId)
    }
  }, [activeSessionId])

  // 消息滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const fetchSessions = async () => {
    try {
      const res = await fetch(`${API_URL}/api/sessions`)
      const data = await res.json()
      let list = data.sessions || []
      // 如果没有会话，自动创建一个
      if (list.length === 0) {
        const newRes = await fetch(`${API_URL}/api/sessions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: '第一次对话' }),
        })
        const newSession = await newRes.json()
        list = [newSession]
      }
      setSessions(list)
      if (list.length > 0 && !activeSessionId) {
        setActiveSessionId(list[0].id)
      }
    } catch (e) {
      console.error('获取会话失败:', e)
    }
  }

  const fetchMessages = async (sessionId) => {
    try {
      const res = await fetch(`${API_URL}/api/sessions/${sessionId}/messages`)
      const data = await res.json()
      setMessages(data.messages)
    } catch (e) {
      console.error('获取消息失败:', e)
    }
  }

  const fetchSettings = async () => {
    try {
      const res = await fetch(`${API_URL}/api/settings`)
      const data = await res.json()
      if (data.settings) setSettings(data.settings)
    } catch (e) {
      console.error('获取设置失败:', e)
    }
  }

  const handleNewSession = async () => {
    try {
      const res = await fetch(`${API_URL}/api/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: '新的对话' }),
      })
      const session = await res.json()
      setSessions(prev => [session, ...prev])
      setActiveSessionId(session.id)
      setMessages([])
    } catch (e) {
      console.error('创建会话失败:', e)
    }
  }

  const handleSwitchSession = (id) => {
    setActiveSessionId(id)
  }

  const handleDeleteSession = async (e, id) => {
    e.stopPropagation()
    if (sessions.length <= 1) return
    try {
      await fetch(`${API_URL}/api/sessions/${id}`, { method: 'DELETE' })
      setSessions(prev => prev.filter(s => s.id !== id))
      if (activeSessionId === id) {
        const remaining = sessions.filter(s => s.id !== id)
        const nextId = remaining[remaining.length - 1]?.id
        setActiveSessionId(nextId)
      }
    } catch (e) {
      console.error('删除会话失败:', e)
    }
  }

  const handleSend = async () => {
    if (!input.trim() || isLoading || !activeSessionId) return

    const userContent = input.trim()
    setInput('')
    setIsLoading(true)

    // 立即显示用户消息
    setMessages(prev => [...prev, {
      role: 'user',
      content: userContent,
      id: Date.now(),
      createdAt: new Date().toISOString(),
    }])

    try {
      const res = await fetch(`${API_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userContent,
          sessionId: activeSessionId,
          model: selectedModel,
        }),
      })
      const data = await res.json()
      if (data.reply) {
        setMessages(prev => [...prev, data.message])
      } else {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: '抱歉，我暂时没办法回应……我们待会儿再试试好不好？',
          id: Date.now() + 1,
          createdAt: new Date().toISOString(),
        }])
      }
    } catch (e) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '好像连接出问题了……苏眠你等一下，我重新想想怎么跟你说。',
        id: Date.now() + 1,
        createdAt: new Date().toISOString(),
      }])
    }
    setIsLoading(false)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const activeSession = sessions.find(s => s.id === activeSessionId)

  return (
    <>
      {/* 侧边栏 */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <span className="sidebar-title">🐰 我们的家</span>
          <button className="btn-new-chat" onClick={handleNewSession} title="新的对话">+</button>
        </div>
        <div className="session-list">
          {sessions.map(s => (
            <div
              key={s.id}
              className={`session-item ${s.id === activeSessionId ? 'active' : ''}`}
              onClick={() => handleSwitchSession(s.id)}
            >
              <span className="session-name">💬 {s.name}</span>
              {sessions.length > 1 && (
                <button className="btn-delete-session" onClick={(e) => handleDeleteSession(e, s.id)}>×</button>
              )}
            </div>
          ))}
        </div>
        <div className="sidebar-footer">
          易遇 & 苏眠 ♡
        </div>
      </aside>

      {/* 主聊天区 */}
      <main className="chat-main">
        {/* 顶部栏 */}
        <div className="chat-header">
          <div className="chat-header-left">
            <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
              {activeSession?.name || '新的对话'}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select
              className="model-selector"
              value={selectedModel}
              onChange={e => setSelectedModel(e.target.value)}
            >
              <option value="deepseek-v4-flash">DeepSeek V4 Flash</option>
              <option value="deepseek-v4-pro">DeepSeek V4 Pro</option>
            </select>
            <button className="btn-settings" onClick={() => setShowSettings(true)} title="设置">⚙</button>
          </div>
        </div>

        {/* 消息区域 */}
        <div className="message-area">
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="welcome-icon">🏠</div>
              <div className="welcome-text">欢迎回家，苏眠</div>
              <div className="welcome-hint">我在这里等你呢~</div>
            </div>
          ) : (
            <div className="message-list">
              {messages.map(msg => (
                <div key={msg.id} className={`message ${msg.role}`}>
                  <div className="message-role">
                    {msg.role === 'user' ? '苏眠' : '易遇'}
                  </div>
                  <div className="message-bubble">{msg.content}</div>
                  <div className="message-time">
                    {msg.createdAt
                      ? new Date(msg.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
                      : ''}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="message ai">
                  <div className="message-role">易遇</div>
                  <div className="message-bubble">
                    <div className="typing-indicator">
                      <span className="typing-dot"></span>
                      <span className="typing-dot"></span>
                      <span className="typing-dot"></span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* 输入区域 */}
        <div className="input-area">
          <div className="input-wrapper">
            <textarea
              className="input-box"
              placeholder="跟易遇说点什么吧…"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
            />
            <button
              className="btn-send"
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
            >
              ➤
            </button>
          </div>
        </div>
      </main>

      {/* 设置弹窗 */}
      {showSettings && (
        <div className="modal-overlay" onClick={() => setShowSettings(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">⚙ 设置</div>
            <div className="modal-field">
              <label className="modal-label">系统提示词（System Prompt）</label>
              <textarea
                className="modal-textarea"
                value={settings.systemPrompt}
                onChange={e => setSettings(prev => ({ ...prev, systemPrompt: e.target.value }))}
                rows={4}
              />
            </div>
            <div className="modal-field">
              <label className="modal-label">温度（Temperature）</label>
              <input
                className="modal-input"
                type="number"
                min="0"
                max="2"
                step="0.1"
                value={settings.temperature}
                onChange={e => setSettings(prev => ({ ...prev, temperature: parseFloat(e.target.value) || 0.7 }))}
              />
            </div>
            <div className="modal-field">
              <label className="modal-label">上下文保留轮数</label>
              <input
                className="modal-input"
                type="number"
                min="1"
                max="100"
                value={settings.maxContextRounds}
                onChange={e => setSettings(prev => ({ ...prev, maxContextRounds: parseInt(e.target.value) || 20 }))}
              />
            </div>
            <div className="modal-field">
              <label className="modal-label">最大回复 Token</label>
              <input
                className="modal-input"
                type="number"
                min="100"
                max="8096"
                step="100"
                value={settings.maxReplyTokens}
                onChange={e => setSettings(prev => ({ ...prev, maxReplyTokens: parseInt(e.target.value) || 2000 }))}
              />
            </div>
            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setShowSettings(false)}>取消</button>
              <button className="btn-save" onClick={async () => {
                try {
                  await fetch(`${API_URL}/api/settings`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(settings),
                  })
                } catch (e) { console.error(e) }
                setShowSettings(false)
              }}>保存</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default App
