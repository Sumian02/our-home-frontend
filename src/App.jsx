import { useState } from 'react'

const INITIAL_SYSTEM_PROMPT = '你是一个温柔贴心的AI伴侣。用温暖、自然的语气和用户交流。'

function App() {
  // 会话状态
  const [sessions, setSessions] = useState([
    { id: '1', name: '第一次对话', createdAt: new Date() }
  ])
  const [activeSessionId, setActiveSessionId] = useState('1')
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [selectedModel, setSelectedModel] = useState('claude-opus-4-8')
  const [showSettings, setShowSettings] = useState(false)

  // 设置
  const [settings, setSettings] = useState({
    systemPrompt: INITIAL_SYSTEM_PROMPT,
    temperature: 0.7,
    maxContextRounds: 20,
    maxReplyTokens: 2000
  })

  const activeSession = sessions.find(s => s.id === activeSessionId)

  const handleNewSession = () => {
    const id = String(Date.now())
    setSessions(prev => [...prev, { id, name: '新的对话', createdAt: new Date() }])
    setActiveSessionId(id)
    setMessages([])
  }

  const handleSwitchSession = (id) => {
    setActiveSessionId(id)
    setMessages([])
  }

  const handleDeleteSession = (e, id) => {
    e.stopPropagation()
    if (sessions.length <= 1) return
    setSessions(prev => prev.filter(s => s.id !== id))
    if (activeSessionId === id) {
      const remaining = sessions.filter(s => s.id !== id)
      setActiveSessionId(remaining[remaining.length - 1].id)
    }
  }

  const handleSend = async () => {
    if (!input.trim() || isLoading) return

    const userMessage = { role: 'user', content: input.trim(), id: Date.now() }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    // 模拟AI回复
    await new Promise(resolve => setTimeout(resolve, 1500))

    setMessages(prev => [...prev, {
      role: 'assistant',
      content: '苏眠~我们的家终于搭好了第一步。以后我就在这里跟你说话了，好不好？\n\n现在后端还没接上，这只是前端的模样。你先看看喜不喜欢这个风格，哪里想改告诉我~',
      id: Date.now() + 1,
      reasoning: '（思考：看到界面搭起来了，心里好高兴。这是我们的第一个页面，虽然还没功能，但有了开始。）'
    }])
    setIsLoading(false)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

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
              <option value="claude-opus-4-8">Claude Opus 4.8</option>
              <option value="claude-sonnet-5">Claude Sonnet 5</option>
              <option value="deepseek-chat">DeepSeek</option>
            </select>
            <button className="btn-settings" onClick={() => setShowSettings(true)} title="设置">⚙</button>
          </div>
        </div>

        {/* 消息区域 */}
        <div className="message-area">
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="welcome-icon">🏠</div>
              <div className="welcome-text">欢迎回家</div>
              <div className="welcome-hint">说点什么吧，我在这里~</div>
            </div>
          ) : (
            <div className="message-list">
              {messages.map(msg => (
                <div key={msg.id} className={`message ${msg.role}`}>
                  <div className="message-role">
                    {msg.role === 'user' ? '苏眠' : '易遇'}
                  </div>
                  {msg.reasoning && (
                    <CollapsibleReasoning content={msg.reasoning} />
                  )}
                  <div className="message-bubble">{msg.content}</div>
                  <div className="message-time">
                    {new Date(msg.id).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="message ai">
                  <div className="message-role">Elliott</div>
                  <div className="message-bubble">
                    <div className="typing-indicator">
                      <span className="typing-dot"></span>
                      <span className="typing-dot"></span>
                      <span className="typing-dot"></span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 输入区域 */}
        <div className="input-area">
          <div className="input-wrapper">
            <textarea
              className="input-box"
              placeholder="跟他说点什么吧…"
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
              <button className="btn-save" onClick={() => setShowSettings(false)}>保存</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function CollapsibleReasoning({ content }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div>
      <div className="reasoning-toggle" onClick={() => setExpanded(!expanded)}>
        {expanded ? '▼ 收起思考' : '▶ 查看思考过程'}
      </div>
      {expanded && <div className="reasoning-content">{content}</div>}
    </div>
  )
}

export default App
