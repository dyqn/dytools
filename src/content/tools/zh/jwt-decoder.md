---
title: JWT 解析器 - 在线解析 JWT Token 与查看过期时间 | 多元工具箱
description: 免费在线 JWT 解析器，粘贴 Token 即时查看 Header、Payload 与标准声明，自动判断是否过期，Base64URL 解码全在浏览器本地完成。
keywords:
  - JWT解析
  - JWT解码
  - token解析
  - Base64URL
  - JWT过期时间
h1: JWT 解析器
intro: JWT 解析器把 Token 拆成三段并做 Base64URL 解码，格式化展示 Header 与 Payload，提取 iss、sub、exp 等标准声明，同时给出过期状态与剩余有效期，整个过程不联网。
steps:
  - 粘贴完整的 JWT Token，或点击「填入示例」体验。
  - 右侧即时显示格式化后的 Header 与 Payload。
  - 下方列出标准声明，顶部徽章显示剩余有效期或已过期。
faq:
  - q: 这个工具会验证签名吗？
    a: 不会。它只做 Base64URL 解码与 JSON 展示，签名部分原样显示。要验证签名请使用服务端或专门的密钥工具。
  - q: exp 显示的数字是什么？
    a: exp、iat、nbf 都是 Unix 时间戳（秒），工具会同时换算出本地时间和剩余天数。
  - q: Token 会被上传吗？
    a: 不会，解析全程在浏览器内完成。但仍建议不要在这里粘贴包含敏感信息的生产环境凭据。
  - q: 为什么提示解析失败？
    a: 通常是 Token 不完整、被换行截断，或某一段不是合法的 Base64URL 编码，请检查复制是否完整。
related:
  - base64
  - timestamp-converter
  - json-formatter
updated: 2026-12-27
---

## 使用场景

调试登录态时，经常需要确认 Token 里的用户标识、签发方、过期时间是否符合预期。直接把 Token 贴进来，就能看到解码后的 JSON 和直观的有效期提示，不必手动跑一遍 base64 命令。

重要提醒：JWT 的 Payload 只是编码而非加密，任何拿到 Token 的人都能读出内容，所以不要在 Payload 里存放密码等敏感信息。
