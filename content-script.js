// 英中翻译助手 - Content Script (固定可拖拽按钮 + 页面插入翻译)

console.log('🌐 翻译助手已加载');

// 全局变量
var translateButton = null;
var isDragging = false;
var dragOffsetX = 0;
var dragOffsetY = 0;
var currentPageUrl = window.location.href;
var currentMode = 'selection'; // 'selection' 或 'auto'

// 初始化固定翻译按钮
function initFixedButton() {
  // 从存储中读取按钮位置
  chrome.storage.local.get(['buttonPosition'], function(result) {
    var position = result.buttonPosition || { left: 20, top: 200 };

    // 创建固定按钮
    translateButton = document.createElement('div');
    translateButton.className = 'en-cn-fixed-btn';
    translateButton.id = 'en-cn-translate-fixed-btn';
    translateButton.innerHTML = '翻译';
    translateButton.title = '选中文本后点击翻译';

    // 设置位置
    translateButton.style.left = position.left + 'px';
    translateButton.style.top = position.top + 'px';

    // 添加到页面
    document.body.appendChild(translateButton);

    // 拖拽功能
    setupDrag(translateButton);

    // 点击翻译功能
    translateButton.addEventListener('click', function(e) {
      if (!isDragging) {
        translateSelection();
      }
    });

    console.log('✅ 固定翻译按钮已创建');
  });
}

// 设置拖拽功能
function setupDrag(element) {
  element.addEventListener('mousedown', function(e) {
    if (e.target === element) {
      isDragging = false;
      var rect = element.getBoundingClientRect();
      dragOffsetX = e.clientX - rect.left;
      dragOffsetY = e.clientY - rect.top;

      function onMouseMove(e) {
        isDragging = true;
        var newX = e.clientX - dragOffsetX;
        var newY = e.clientY - dragOffsetY;

        // 限制在窗口内
        var maxX = window.innerWidth - element.offsetWidth;
        var maxY = window.innerHeight - element.offsetHeight;

        newX = Math.max(0, Math.min(newX, maxX));
        newY = Math.max(0, Math.min(newY, maxY));

        element.style.left = newX + 'px';
        element.style.top = newY + 'px';
      }

      function onMouseUp() {
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);

        // 保存位置
        setTimeout(function() {
          if (isDragging) {
            var position = {
              left: parseInt(element.style.left),
              top: parseInt(element.style.top)
            };
            chrome.storage.local.set({ buttonPosition: position });
            console.log('💾 按钮位置已保存:', position);
          }
        }, 100);
      }

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    }
  });
}

// 翻译选中的文本
function translateSelection() {
  var selection = window.getSelection();
  var text = selection.toString().trim();

  if (!text || text.length < 2) {
    alert('请先选择要翻译的英文文本');
    return;
  }

  console.log('📝 选中文本长度:', text.length);
  console.log('📝 选中文本（前200字符）:', text.substring(0, 200));
  console.log('📝 选中文本行数:', text.split('\n').length);

  // 检测是否为英文
  if (!isEnglish(text)) {
    alert('请选择英文文本进行翻译');
    return;
  }

  // 获取选区范围信息
  var range = selection.getRangeAt(0);
  console.log('📍 选区开始容器:', range.startContainer);
  console.log('📍 选区结束容器:', range.endContainer);
  console.log('📍 选区开始偏移:', range.startOffset);
  console.log('📍 选区结束偏移:', range.endOffset);

  // 翻译文本
  console.log('🌍 开始翻译...');
  translateText(text, function(translated) {
    if (translated && translated !== text) {
      console.log('✅ 翻译成功，准备插入...');
      // 在选中文本后插入翻译
      insertTranslationAtSelection(range, translated);
      // 清除选择
      selection.removeAllRanges();
    } else {
      console.warn('⚠️ 翻译结果为空或与原文相同');
    }
  });
}

// 在选择位置插入翻译
function insertTranslationAtSelection(range, translated) {
  try {
    console.log('📍 ========== 开始处理翻译插入 ==========');
    console.log('📍 翻译结果长度:', translated.length);
    console.log('📍 翻译结果（前100字符）:', translated.substring(0, 100));

    // 获取选区内的所有文本节点
    var textNodes = [];
    var walker = document.createTreeWalker(
      range.commonAncestorContainer,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: function(node) {
          // 检查节点是否在选区内
          if (range.intersectsNode(node)) {
            var parentTag = node.parentElement && node.parentElement.tagName;
            // 跳过脚本、样式标签
            if (parentTag === 'SCRIPT' || parentTag === 'STYLE' || parentTag === 'NOSCRIPT') {
              return NodeFilter.FILTER_REJECT;
            }
            return NodeFilter.FILTER_ACCEPT;
          }
          return NodeFilter.FILTER_REJECT;
        }
      }
    );

    var node;
    while (node = walker.nextNode()) {
      var text = node.textContent.trim();
      if (text.length > 0) {
        textNodes.push(node);
      }
    }

    console.log('📊 选区内找到', textNodes.length, '个文本节点');

    if (textNodes.length === 0) {
      console.warn('⚠️ 未找到选区内的文本节点，使用备用方案');
      // 备用方案：在选区末尾插入
      insertTranslationAtEnd(range, translated);
      return;
    }

    if (textNodes.length === 1) {
      // 单个文本节点，直接在后面插入翻译
      console.log('✅ 单行文本，直接插入翻译');
      insertAfterNode(textNodes[0], translated);
    } else {
      // 多个文本节点，需要判断如何处理
      console.log('✅ 多行文本，逐行插入翻译');

      // 方案：将翻译结果按换行符分割，对应每个文本节点
      var translatedLines = translated.split('\n').filter(function(line) {
        return line.trim().length > 0;
      });

      console.log('📝 翻译结果分为', translatedLines.length, '行');
      console.log('📝 原文有', textNodes.length, '个节点');

      // 如果翻译行数和原文节点数接近，一一对应插入
      if (Math.abs(translatedLines.length - textNodes.length) <= 1) {
        var count = Math.min(translatedLines.length, textNodes.length);
        for (var i = 0; i < count; i++) {
          (function(index, textNode) {
            setTimeout(function() {
              console.log('📝 插入第', index + 1, '/', count, '行翻译');
              insertAfterNode(textNode, translatedLines[index]);
            }, index * 200);
          })(i, textNodes[i]);
        }
      } else {
        // 行数不匹配，将所有翻译作为一个整体插入到最后一个节点后
        console.log('⚠️ 翻译行数与原文节点数不匹配，整体插入');
        insertAfterNode(textNodes[textNodes.length - 1], translated);
      }
    }

    console.log('📍 =======================================');

  } catch (error) {
    console.error('❌ 插入翻译失败:', error);
    console.error('错误堆栈:', error.stack);
    // 出错时使用备用方案
    insertTranslationAtEnd(range, translated);
  }
}

// 在节点后插入翻译
function insertAfterNode(textNode, translated) {
  try {
    // 创建翻译元素
    var translationSpan = document.createElement('span');
    translationSpan.className = 'en-cn-translation';
    translationSpan.textContent = translated;
    translationSpan.title = '英中翻译';

    // 在文本节点后插入
    if (textNode.nextSibling) {
      textNode.parentNode.insertBefore(translationSpan, textNode.nextSibling);
    } else {
      textNode.parentNode.appendChild(translationSpan);
    }

    console.log('✅ 翻译已插入节点后:', textNode.textContent.substring(0, 30));
  } catch (error) {
    console.error('❌ 插入失败:', error);
  }
}

// 备用方案：在选区末尾插入翻译
function insertTranslationAtEnd(range, translated) {
  try {
    console.log('🔄 使用备用方案：在选区末尾插入');

    var translationDiv = document.createElement('div');
    translationDiv.className = 'en-cn-translation';
    translationDiv.textContent = translated;

    // 找到选区结束的块级元素
    var endNode = range.endContainer;
    if (endNode.nodeType === Node.TEXT_NODE) {
      endNode = endNode.parentNode;
    }

    // 在块级元素后插入
    if (endNode.nextSibling) {
      endNode.parentNode.insertBefore(translationDiv, endNode.nextSibling);
    } else {
      endNode.parentNode.appendChild(translationDiv);
    }

    console.log('✅ 备用方案插入成功');
  } catch (error) {
    console.error('❌ 备用方案也失败:', error);
    alert('翻译失败，请稍后重试\n错误: ' + error.message);
  }
}

// 检测是否为英文
function isEnglish(text) {
  if (!text || text.trim().length === 0) return false;
  var trimmed = text.trim();
  var englishChars = trimmed.match(/[a-zA-Z]/g);
  if (!englishChars) return false;
  var ratio = englishChars.length / trimmed.length;
  return ratio > 0.5 && trimmed.length > 2;
}

// 翻译API调用
function translateText(text, callback) {
  console.log('📤 发送翻译请求，原文长度:', text.length);
  console.log('📤 原文内容（前100字符）:', text.substring(0, 100));

  var url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-CN&dt=t&q=' + encodeURIComponent(text);

  fetch(url)
    .then(function(response) {
      return response.json();
    })
    .then(function(data) {
      console.log('📥 翻译API返回数据:', data);

      if (data && data[0] && data[0][0]) {
        // 合并所有翻译片段
        var translated = data[0].map(function(item) {
          return item[0];
        }).join('');

        console.log('✨ 翻译结果（拼接后）:', translated);
        console.log('✨ 翻译结果长度:', translated.length);
        callback(translated);
      } else {
        console.error('❌ 翻译API返回数据格式异常:', data);
        alert('翻译失败，API返回数据异常');
      }
    })
    .catch(function(error) {
      console.error('❌ 翻译失败:', error);
      alert('翻译失败，请稍后重试');
    });
}

// 全局翻译页面的所有英文文本
function translateWholePage() {
  console.log('🌍 ========== 开始全局翻译页面 ==========');

  // 获取页面上的所有文本节点
  var walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: function(node) {
        // 跳过脚本、样式等标签
        var parentTag = node.parentElement && node.parentElement.tagName;
        if (parentTag === 'SCRIPT' ||
            parentTag === 'STYLE' ||
            parentTag === 'NOSCRIPT') {
          return NodeFilter.FILTER_REJECT;
        }

        // 只处理包含英文的文本节点
        var text = node.textContent.trim();
        if (text.length < 2) return NodeFilter.FILTER_REJECT;

        if (isEnglish(text)) {
          console.log('✅ 找到英文文本:', text.substring(0, 50));
          return NodeFilter.FILTER_ACCEPT;
        }

        return NodeFilter.FILTER_REJECT;
      }
    }
  );

  var textNodes = [];
  var node;
  while (node = walker.nextNode()) {
    textNodes.push(node);
  }

  console.log('📊 找到', textNodes.length, '个英文文本节点');

  if (textNodes.length === 0) {
    console.warn('⚠️ 未找到需要翻译的英文文本');
    alert('未找到需要翻译的英文文本');
    return;
  }

  // 逐个翻译
  var translatedCount = 0;
  var maxTranslations = Math.min(textNodes.length, 20); // 限制最多翻译20个，避免API限制

  console.log('📝 准备翻译前', maxTranslations, '个文本节点');

  for (var i = 0; i < maxTranslations; i++) {
    (function(index, textNode) {
      var text = textNode.textContent.trim();

      if (text.length < 2 || !isEnglish(text)) {
        console.log('⏭️ 跳过:', text.substring(0, 30));
        return;
      }

      setTimeout(function() {
        console.log('📤 [', index + 1, '/', maxTranslations, '] 翻译:', text.substring(0, 50));

        translateText(text, function(translated) {
          if (translated && translated !== text) {
            // 创建翻译元素
            var translationSpan = document.createElement('span');
            translationSpan.className = 'en-cn-translation';
            translationSpan.textContent = translated;
            translationSpan.title = '英中翻译';

            // 在文本节点后插入翻译
            if (textNode.nextSibling) {
              textNode.parentNode.insertBefore(translationSpan, textNode.nextSibling);
            } else {
              textNode.parentNode.appendChild(translationSpan);
            }

            translatedCount++;
            console.log('✅ [', translatedCount, '/', maxTranslations, '] 翻译完成');
          } else {
            console.warn('⚠️ 翻译失败或结果为空');
          }
        });
      }, index * 500); // 每个翻译间隔500ms，避免API限制
    })(i, textNodes[i]);
  }

  console.log('✨ 全局翻译任务已启动，共', maxTranslations, '个翻译任务');
  console.log('🌍 =======================================');
}

// 监听来自 popup 的消息
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
  console.log('📬 ========== 收到消息 ==========');
  console.log('📬 消息内容:', request);
  console.log('📬 发送者:', sender);

  if (request.action === 'switchMode') {
    currentMode = request.mode;
    console.log('🔄 切换到模式:', currentMode);

    if (currentMode === 'auto') {
      // 切换到全局翻译模式，立即翻译整个页面
      console.log('✨ 启动全局翻译');
      translateWholePage();
      sendResponse({ success: true, mode: 'auto' });
    } else {
      // 切换回选中翻译模式
      console.log('✅ 切换到选中翻译模式');
      sendResponse({ success: true, mode: 'selection' });
    }
  }

  if (request.action === 'translatePage') {
    console.log('📄 手动触发页面翻译');
    translateWholePage();
    sendResponse({ success: true });
  }

  console.log('📬 ================================');
  return true; // 保持消息通道开放
});

// 等待页面加载完成
function initTranslator() {
  console.log('🚀 开始初始化，当前页面:', currentPageUrl.substring(0, 50));

  // 读取当前模式
  chrome.storage.local.get(['translationMode'], function(result) {
    currentMode = result.translationMode || 'selection';
    console.log('📋 当前翻译模式:', currentMode);

    // 初始化固定翻译按钮（始终显示）
    initFixedButton();

    // 如果是自动翻译模式，启动全局翻译
    if (currentMode === 'auto') {
      console.log('✨ 检测到自动翻译模式，延迟2秒后开始翻译...');
      setTimeout(function() {
        translateWholePage();
      }, 2000);
    }
  });
}

// 启动
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTranslator);
} else {
  initTranslator();
}

// 为了方便调试，在控制台提供全局访问
window.testTranslatePage = function() {
  console.log('🧪 手动测试：全局翻译');
  translateWholePage();
};

window.testTranslateMode = function(mode) {
  console.log('🧪 手动测试：切换模式到', mode);
  if (mode === 'auto') {
    translateWholePage();
  }
};

console.log('💡 调试命令：');
console.log('  - testTranslatePage()     // 测试全局翻译');
console.log('  - testTranslateMode("auto") // 切换到自动模式并翻译');
