// 英中翻译助手 - Background Service Worker

// 插件安装时初始化设置
chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    // 首次安装，设置默认值
    await chrome.storage.sync.set({
      isEnabled: true,
      translateOnLoad: true
    });

    // 打开欢迎页面
    chrome.tabs.create({
      url: 'https://github.com'
    });
  }
});

// 监听图标点击事件
chrome.action.onClicked.addListener((tab) => {
  // 打开弹出页面
  chrome.action.openPopup();
});

// 监听消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'toggleTranslation') {
    chrome.storage.sync.get(['isEnabled'], (result) => {
      const newValue = !result.isEnabled;
      chrome.storage.sync.set({ isEnabled: newValue }, () => {
        sendResponse({ isEnabled: newValue });
      });
    });
    return true; // 保持消息通道开放
  }

  if (request.action === 'getStatus') {
    chrome.storage.sync.get(['isEnabled'], (result) => {
      sendResponse({ isEnabled: result.isEnabled !== false });
    });
    return true;
  }
});
