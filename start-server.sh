#!/bin/bash

# 英中翻译助手 - 本地测试服务器启动脚本

echo "🌐 正在启动本地测试服务器..."
echo ""
echo "=================================="
echo "  英中翻译助手 - 本地测试"
echo "=================================="
echo ""

# 检查Python是否安装
if command -v python3 &> /dev/null; then
    echo "✅ 使用 Python 3 启动服务器"
    echo "📂 当前目录: $(pwd)"
    echo ""
    echo "🌐 服务器地址："
    echo "   http://localhost:8000/test-extension.html"
    echo "   http://localhost:8000/bug-fix-test.html"
    echo "   http://localhost:8000/multiline-test.html"
    echo ""
    echo "⚠️  提示："
    echo "   1. 请先在 Chrome 中加载扩展"
    echo "   2. 在浏览器中打开上述地址"
    echo "   3. 按 Ctrl+C 停止服务器"
    echo ""
    echo "=================================="
    echo ""

    python3 -m http.server 8000

elif command -v python &> /dev/null; then
    echo "✅ 使用 Python 2 启动服务器"
    echo "📂 当前目录: $(pwd)"
    echo ""
    echo "🌐 服务器地址："
    echo "   http://localhost:8000/test-extension.html"
    echo "   http://localhost:8000/bug-fix-test.html"
    echo "   http://localhost:8000/multiline-test.html"
    echo ""
    echo "⚠️  提示："
    echo "   1. 请先在 Chrome 中加载扩展"
    echo "   2. 在浏览器中打开上述地址"
    echo "   3. 按 Ctrl+C 停止服务器"
    echo ""
    echo "=================================="
    echo ""

    python -m SimpleHTTPServer 8000

else
    echo "❌ 错误：未找到 Python"
    echo ""
    echo "请先安装 Python，或使用其他方式启动本地服务器："
    echo ""
    echo "方法1：使用 Python 3"
    echo "  python3 -m http.server 8000"
    echo ""
    echo "方法2：使用 Python 2"
    echo "  python -m SimpleHTTPServer 8000"
    echo ""
    echo "方法3：使用 Node.js http-server"
    echo "  npx http-server -p 8000"
    echo ""
    echo "方法4：使用 VS Code Live Server 扩展"
    exit 1
fi
