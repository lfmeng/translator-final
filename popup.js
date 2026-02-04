// 英中翻译助手 - Popup Script

document.addEventListener('DOMContentLoaded', async () => {
  const modeToggle = document.getElementById('modeToggle');
  const modeInfo = document.getElementById('modeInfo');
  const modeDescription = document.getElementById('modeDescription');
  const currentModeSpan = document.getElementById('currentMode');
  const refreshBtn = document.getElementById('refreshBtn');
  const clearCacheBtn = document.getElementById('clearCacheBtn');
  const translatePageBtn = document.getElementById('translatePageBtn');

  // 从存储中读取当前模式
  chrome.storage.local.get(['translationMode'], async (result) => {
    const mode = result.translationMode || 'selection'; // 默认为选中翻译模式
    await updateModeUI(mode);
  });

  // 切换模式
  modeToggle.addEventListener('change', async (e) => {
    const newMode = e.target.checked ? 'auto' : 'selection';
    console.log('切换翻译模式:', newMode);

    // 保存新模式
    await chrome.storage.local.set({ translationMode: newMode });

    // 更新UI
    await updateModeUI(newMode);

    // 通知当前标签页
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      chrome.tabs.sendMessage(tab.id, {
        action: 'switchMode',
        mode: newMode
      }).catch(err => console.log('无法连接到content script:', err));
    }
  });

  // 更新模式UI
  async function updateModeUI(mode) {
    if (mode === 'auto') {
      modeToggle.checked = true;
      modeInfo.textContent = '✨ 全局自动翻译模式';
      modeInfo.style.color = '#764ba2';
      modeDescription.textContent = '页面加载时自动翻译所有英文文本';
      currentModeSpan.textContent = '全局自动翻译';
      translatePageBtn.style.display = 'inline-block';
    } else {
      modeToggle.checked = false;
      modeInfo.textContent = '✅ 选中翻译模式';
      modeInfo.style.color = '#28a745';
      modeDescription.textContent = '鼠标选中文本 → 点击"翻译"按钮 → 查看翻译';
      currentModeSpan.textContent = '选中翻译';
      translatePageBtn.style.display = 'none';
    }
  }

  // 翻译当前页面按钮
  translatePageBtn.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      chrome.tabs.sendMessage(tab.id, { action: 'translatePage' }).catch(err => {
        console.error('无法翻译页面:', err);
        alert('无法翻译页面，请刷新后重试');
      });
    }
  });

  // 刷新页面
  refreshBtn.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      chrome.tabs.reload(tab.id);
    }
  });

  // 清除缓存
  clearCacheBtn.addEventListener('click', async () => {
    await chrome.storage.local.clear();

    const originalText = clearCacheBtn.textContent;
    clearCacheBtn.textContent = '✓ 已清除';
    clearCacheBtn.disabled = true;

    setTimeout(() => {
      clearCacheBtn.textContent = originalText;
      clearCacheBtn.disabled = false;
    }, 1500);
  });
});
