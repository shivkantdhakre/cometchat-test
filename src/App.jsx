import { useState, useEffect } from 'react';
import { CometChatUIKit, UIKitSettingsBuilder, CometChatConversations, CometChatMessageHeader, CometChatMessageList, CometChatMessageComposer } from "@cometchat/chat-uikit-react";
import "@cometchat/chat-uikit-react/css-variables.css";
import './App.css';

const testUsers = [
  { uid: 'cometchat-uid-1', name: 'CometChat User 1' },
  { uid: 'cometchat-uid-2', name: 'CometChat User 2' },
  { uid: 'user1', name: 'user1' },
  { uid: 'user2', name: 'user2' },
];

let isInitStarted = false;

function App() {
  const [appId, setAppId] = useState(localStorage.getItem('cc_appId') || '');
  const [region, setRegion] = useState(localStorage.getItem('cc_region') || '');
  const [authKey, setAuthKey] = useState(localStorage.getItem('cc_authKey') || '');
  
  const [isInitialized, setIsInitialized] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [uid, setUid] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [accordionOpen, setAccordionOpen] = useState(false);

  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);

  const handleConversationClick = (conversation) => {
    if (!conversation) return;
    const type = conversation.getConversationType();
    const entity = conversation.getConversationWith();
    if (type === 'user') {
      setSelectedUser(entity);
      setSelectedGroup(null);
    } else if (type === 'group') {
      setSelectedGroup(entity);
      setSelectedUser(null);
    }
  };

  // Auto-initialize CometChat if credentials exist in localStorage
  useEffect(() => {
    if (appId && region && authKey) {
      autoInitialize();
    }
  }, []);

  const autoInitialize = async () => {
    if (isInitStarted) return;
    isInitStarted = true;
    setInitializing(true);
    setError('');
    try {
      const uikitSettings = new UIKitSettingsBuilder()
        .setAppId(appId.trim())
        .setRegion(region.trim())
        .setAuthKey(authKey.trim())
        .subscribePresenceForAllUsers()
        .build();

      await CometChatUIKit.init(uikitSettings);
      setIsInitialized(true);
      
      const loggedInUser = await CometChatUIKit.getLoggedinUser();
      if (loggedInUser) {
        setCurrentUser(loggedInUser);
      }
    } catch (err) {
      console.error('Auto-initialization error:', err);
      setError(`Auto-initialization failed. Verify your credentials: ${err.message || JSON.stringify(err)}`);
      isInitStarted = false;
    } finally {
      setInitializing(false);
    }
  };

  const handleConnect = async (e) => {
    if (e) e.preventDefault();
    if (!appId || !region || !authKey) {
      setError('Please fill in all fields (App ID, Region, and Auth Key).');
      return;
    }
    setInitializing(true);
    setError('');
    setInfo('');
    isInitStarted = true;
    try {
      const uikitSettings = new UIKitSettingsBuilder()
        .setAppId(appId.trim())
        .setRegion(region.trim())
        .setAuthKey(authKey.trim())
        .subscribePresenceForAllUsers()
        .build();

      await CometChatUIKit.init(uikitSettings);
      
      // Save credentials to localStorage for convenience
      localStorage.setItem('cc_appId', appId.trim());
      localStorage.setItem('cc_region', region.trim());
      localStorage.setItem('cc_authKey', authKey.trim());
      
      setIsInitialized(true);
      setInfo('CometChat SDK initialized successfully!');
      
      const loggedInUser = await CometChatUIKit.getLoggedinUser();
      if (loggedInUser) {
        setCurrentUser(loggedInUser);
      }
    } catch (err) {
      console.error('Initialization error:', err);
      setError(`Initialization failed: ${err.message || JSON.stringify(err)}`);
      isInitStarted = false;
      localStorage.removeItem('cc_appId');
      localStorage.removeItem('cc_region');
      localStorage.removeItem('cc_authKey');
    } finally {
      setInitializing(false);
    }
  };

  const handleLogin = async (e) => {
    if (e) e.preventDefault();
    if (!uid) {
      setError('Please enter a User ID (UID).');
      return;
    }
    setLoggingIn(true);
    setError('');
    setInfo('');
    try {
      const user = await CometChatUIKit.login(uid.trim());
      setCurrentUser(user);
      setInfo(`Successfully logged in as ${user.getName()}`);
    } catch (err) {
      console.error('Login error:', err);
      setError(`Login failed: ${err.message || JSON.stringify(err)}. Ensure this UID exists in your CometChat dashboard.`);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleQuickLogin = async (selectedUid) => {
    setUid(selectedUid);
    setLoggingIn(true);
    setError('');
    setInfo('');
    try {
      const user = await CometChatUIKit.login(selectedUid);
      setCurrentUser(user);
      setInfo(`Successfully logged in as ${user.getName()}`);
    } catch (err) {
      console.error('Login error:', err);
      setError(`Login failed for "${selectedUid}": ${err.message || JSON.stringify(err)}. Please make sure this UID is created in your CometChat App Dashboard.`);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    setError('');
    setInfo('');
    try {
      await CometChatUIKit.logout();
      setCurrentUser(null);
      setUid('');
      setSelectedUser(null);
      setSelectedGroup(null);
    } catch (err) {
      console.error('Logout error:', err);
      setError(`Logout failed: ${err.message || JSON.stringify(err)}`);
    }
  };

  const handleDisconnect = async () => {
    setError('');
    setInfo('');
    try {
      await CometChatUIKit.logout();
    } catch (err) {
      console.error('Logout during disconnect error:', err);
    }
    isInitStarted = false;
    setCurrentUser(null);
    setIsInitialized(false);
    setSelectedUser(null);
    setSelectedGroup(null);
    localStorage.removeItem('cc_appId');
    localStorage.removeItem('cc_region');
    localStorage.removeItem('cc_authKey');
  };

  // 1. Loading/Initializing Splash Screen
  if (initializing) {
    return (
      <div className="portal-container" style={{ textAlign: 'center' }}>
        <h1 className="portal-logo">CometChat</h1>
        <div className="portal-subtitle">Initializing SDK, please wait...</div>
        <div style={{ marginTop: '24px', fontSize: '14px', color: 'var(--text-secondary)' }}>
          Connecting to CometChat servers...
        </div>
      </div>
    );
  }

  // 2. Step 1: SDK Credentials Setup Screen
  if (!isInitialized) {
    return (
      <div className="portal-container">
        <div className="portal-header">
          <h1 className="portal-logo">CometChat Setup</h1>
          <p className="portal-subtitle">Connect your React app to CometChat</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleConnect}>
          <div className="form-group">
            <label className="form-label" htmlFor="appId">App ID</label>
            <input
              type="text"
              id="appId"
              className="form-input"
              placeholder="e.g. 245633b49fcd1b98"
              value={appId}
              onChange={(e) => setAppId(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="region">Region</label>
            <input
              type="text"
              id="region"
              className="form-input"
              placeholder="e.g. us, eu, in"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="authKey">Auth Key</label>
            <input
              type="password"
              id="authKey"
              className="form-input"
              placeholder="e.g. 9b7ac82..."
              value={authKey}
              onChange={(e) => setAuthKey(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn-primary" disabled={initializing}>
            Connect CometChat
          </button>
        </form>

        <div className="accordion">
          <div 
            className="accordion-header" 
            onClick={() => setAccordionOpen(!accordionOpen)}
          >
            <span>ℹ️ How to get your free credentials?</span>
            <span>{accordionOpen ? '▲' : '▼'}</span>
          </div>
          {accordionOpen && (
            <div className="accordion-content">
              <ol>
                <li>Sign up for a free developer account at <a href="https://dashboard.cometchat.com" target="_blank" rel="noopener noreferrer">CometChat Dashboard</a>.</li>
                <li>Create a new app. Select the **Web** platform and choose a server region (e.g. <code>us</code>).</li>
                <li>Go to the **API Keys** section in your CometChat app dashboard.</li>
                <li>Copy the **App ID**, **Region**, and the default **Auth Key** (usually with *Auth Only* role).</li>
                <li>Go to **Users** in the sidebar and click **Add User** to create user UIDs (e.g., <code>cometchat-uid-1</code>, <code>cometchat-uid-2</code>, or <code>user1</code>).</li>
                <li>Paste the keys above and log in to begin chatting!</li>
              </ol>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 3. Step 2: User Login Screen
  if (!currentUser) {
    return (
      <div className="portal-container">
        <div className="portal-header">
          <h1 className="portal-logo">CometChat Login</h1>
          <p className="portal-subtitle">Log in to test direct messaging</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {info && <div className="alert alert-success">{info}</div>}

        <div className="form-label" style={{ marginBottom: '12px' }}>Quick Select Test User:</div>
        <div className="quick-login-grid">
          {testUsers.map((u) => (
            <div 
              key={u.uid} 
              className={`user-bubble ${uid === u.uid ? 'active' : ''}`}
              onClick={() => handleQuickLogin(u.uid)}
            >
              <div className="user-avatar-placeholder">
                {u.name.split(' ').pop().substring(0, 2).toUpperCase()}
              </div>
              <div className="user-name">{u.name}</div>
              <div className="user-uid">UID: {u.uid}</div>
            </div>
          ))}
        </div>

        <form onSubmit={handleLogin} style={{ borderTop: '1px solid var(--card-border)', paddingTop: '20px' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="uid">Or login with a custom User ID (UID):</label>
            <input
              type="text"
              id="uid"
              className="form-input"
              placeholder="Enter custom user UID..."
              value={uid}
              onChange={(e) => setUid(e.target.value)}
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loggingIn}>
            {loggingIn ? 'Logging in...' : 'Login User'}
          </button>
        </form>

        <button 
          onClick={handleDisconnect} 
          className="btn-secondary"
        >
          Disconnect & Change Keys
        </button>
      </div>
    );
  }

  // 4. Step 3: Fully Functional Chat Room (LoggedIn)
  return (
    <div className="chat-app-wrapper">
      <div className="chat-app-header">
        <div className="chat-user-info">
          <div 
            className="user-avatar-placeholder" 
            style={{ width: '40px', height: '40px', fontSize: '15px' }}
          >
            {currentUser.getName().substring(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="user-name" style={{ fontSize: '15px' }}>{currentUser.getName()}</div>
            <div className="user-uid" style={{ fontSize: '11px' }}>UID: {currentUser.getUid()}</div>
          </div>
        </div>
        
        <div className="chat-header-actions">
          <button onClick={handleLogout} className="btn-header btn-header-logout">
            Log Out
          </button>
          <button onClick={handleDisconnect} className="btn-header btn-header-disconnect">
            Disconnect
          </button>
        </div>
      </div>

      <div className="chat-main-container">
        {/* Sidebar: Conversation List */}
        <div className="cometchat chat-sidebar">
          <CometChatConversations onItemClick={handleConversationClick} />
        </div>

        {/* Chat area */}
        <div className="cometchat chat-area">
          {selectedUser || selectedGroup ? (
            <>
              <CometChatMessageHeader user={selectedUser} group={selectedGroup} />
              <CometChatMessageList user={selectedUser} group={selectedGroup} />
              <CometChatMessageComposer user={selectedUser} group={selectedGroup} />
            </>
          ) : (
            <div className="chat-placeholder">
              <div className="chat-placeholder-icon">💬</div>
              <h3>No Conversation Selected</h3>
              <p>Choose a user or group from the list on the left to start chatting in real-time.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
